import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { cancelMidtransPayment, createSnapPayment, type MidtransStatus } from "./midtrans";

/** Batas waktu membayar. Selama itu tiket tetap memakai kuota. */
const PAYMENT_EXPIRY_MINUTES = 60;

// Driver Neon HTTP tidak mendukung transaksi interaktif, jadi perubahan payments + registrations
// ditulis dalam satu statement SQL supaya tidak pernah berubah sebagian.

type PayableRegistration = {
  id: number;
  code: string;
  tickets: number;
  unitPrice: number;
  eventId: number;
  eventTitle: string;
};

/** Membuat order baru dan mengembalikan alamat halaman bayar Midtrans, atau pesan kesalahan. */
export async function startPayment(
  reg: PayableRegistration,
  customer: { name: string; email: string },
): Promise<{ url: string } | { error: string }> {
  const now = new Date();
  const orderId = `${reg.code}-${randomBytes(5).toString("hex").toUpperCase()}`;
  // Index unik parsial menjamin hanya ada satu pembayaran aktif per pendaftaran (mis. tombol diklik dua kali).
  const inserted = await db
    .insert(payments)
    .values({
      registrationId: reg.id,
      registrationCode: reg.code,
      orderId,
      amount: reg.unitPrice * reg.tickets,
      expiresAt: new Date(now.getTime() + PAYMENT_EXPIRY_MINUTES * 60_000),
    })
    .onConflictDoNothing()
    .returning({ id: payments.id });
  if (inserted.length === 0) return { error: "Pembayaran sedang disiapkan. Coba lagi beberapa saat." };

  const baseUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  try {
    const url = await createSnapPayment({
      orderId,
      unitPrice: reg.unitPrice,
      tickets: reg.tickets,
      eventId: reg.eventId,
      eventTitle: reg.eventTitle,
      customer,
      finishUrl: `${baseUrl}/my-registrations/${reg.id}`,
      startAt: now,
      expiryMinutes: PAYMENT_EXPIRY_MINUTES,
    });
    await db.update(payments).set({ redirectUrl: url }).where(eq(payments.id, inserted[0].id));
    return { url };
  } catch (err) {
    console.error(`Gagal membuat pembayaran ${orderId}:`, err);
    await db.update(payments).set({ status: "failed" }).where(eq(payments.id, inserted[0].id));
    return { error: "Halaman pembayaran gagal dibuat. Silakan coba lagi." };
  }
}

/** Pembayaran terakhir untuk kode tiket yang sedang berlaku */
export async function getLatestPayment(registrationId: number, code: string) {
  const [p] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.registrationId, registrationId), eq(payments.registrationCode, code)))
    .orderBy(desc(payments.id))
    .limit(1);
  return p ?? null;
}

/** Dipanggil setelah pendaftaran dibatalkan atau dikonfirmasi manual, supaya tagihannya tidak dibayar lagi. */
export async function cancelPendingPayment(registrationId: number) {
  const rows = await db
    .update(payments)
    .set({ status: "cancelled" })
    .where(and(eq(payments.registrationId, registrationId), eq(payments.status, "pending")))
    .returning({ orderId: payments.orderId });
  await Promise.all(rows.map((r) => cancelMidtransPayment(r.orderId)));
}

/**
 * Membatalkan pendaftaran yang lewat batas bayar. Midtrans tidak mengirim webhook bila pembeli
 * belum memilih metode bayar, jadi kuotanya dikembalikan dari sini. Jeda 10 menit memberi waktu
 * webhook pembayaran di menit terakhir untuk tiba.
 */
export async function expireOverduePayments() {
  await db.execute(sql`
    with p as (
      update payments set status = 'expired'
      where status = 'pending' and expires_at < now() - interval '10 minutes'
      returning registration_id, registration_code
    )
    update registrations r set status = 'cancelled'
    from p
    where r.id = p.registration_id and r.code = p.registration_code and r.status = 'pending'
  `);
}

/** Menerapkan status dari Midtrans. Aman dipanggil berulang untuk status yang sama. */
export async function applyMidtransStatus(s: MidtransStatus) {
  const t = s.transaction_status;
  const paymentType = s.payment_type ?? null;
  const transactionId = s.transaction_id ?? null;

  if (t === "settlement" || (t === "capture" && (s.fraud_status ?? "accept") === "accept")) {
    // Pembayaran yang sempat gagal atau kedaluwarsa bisa menyusul lunas. Pendaftarannya dihidupkan lagi
    // jika kuota masih ada. Jika tidak, atau jika sengaja dibatalkan, uangnya tampil sebagai "Perlu refund".
    await db.execute(sql`
      with old as (
        select id, registration_id, registration_code, status from payments
        where order_id = ${s.order_id} and status not in ('paid', 'refunded')
        for update
      ), p as (
        update payments set status = 'paid', paid_at = now(), payment_type = ${paymentType}, transaction_id = ${transactionId}
        from old where payments.id = old.id
      )
      update registrations r set status = 'confirmed'
      from old
      where r.id = old.registration_id and r.code = old.registration_code
        and (
          r.status = 'pending'
          or (
            r.status = 'cancelled' and old.status in ('failed', 'expired')
            and coalesce((select sum(o.tickets) from registrations o where o.event_id = r.event_id and o.status <> 'cancelled' and o.id <> r.id), 0) + r.tickets
                <= (select capacity from events where id = r.event_id)
          )
        )
    `);
    return;
  }

  const next = new Map([
    ["deny", "failed"],
    ["failure", "failed"],
    ["cancel", "cancelled"],
    ["expire", "expired"],
    ["refund", "refunded"],
    ["chargeback", "refunded"],
  ]).get(t);
  if (!next) return; // pending, capture yang masih ditinjau (challenge), atau pengembalian sebagian

  await db.execute(sql`
    with old as (
      select id, registration_id, registration_code, status from payments
      where order_id = ${s.order_id} and status in ('pending', 'paid')
      for update
    ), p as (
      update payments set status = ${next}::payment_status, payment_type = ${paymentType}, transaction_id = ${transactionId}
      from old where payments.id = old.id
    )
    update registrations r set status = 'cancelled'
    from old
    where r.id = old.registration_id and r.code = old.registration_code
      and (r.status = 'pending' or (r.status = 'confirmed' and old.status = 'paid'))
  `);
}
