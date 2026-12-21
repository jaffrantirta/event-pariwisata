import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// Klien Midtrans Snap (halaman pembayaran milik Midtrans). Kunci hanya dibaca di server.
// Dokumentasi: https://docs.midtrans.com/docs/snap

const serverKey = () => process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
// Kunci khusus tanda tangan webhook (Signature Secret Key). Jika kosong, dipakai Server Key seperti aturan lama Midtrans.
const signatureKey = () => process.env.MIDTRANS_SIGNATURE_KEY?.trim() || serverKey();
const isProduction = () => process.env.MIDTRANS_IS_PRODUCTION === "true";
const snapUrl = () => (isProduction() ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com");
const apiUrl = () => (isProduction() ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com");

export const isMidtransConfigured = () => serverKey() !== "";

/** Pendaftaran berbayar yang masih harus dibayar lewat Midtrans */
export const isAwaitingPayment = (r: { status: string; price: number; paymentStatus: string | null }) =>
  isMidtransConfigured() && r.status === "pending" && r.price > 0 && r.paymentStatus !== "paid";

/** Status transaksi dari API status Midtrans */
export type MidtransStatus = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
};

const request = (url: string, init: RequestInit = {}) =>
  fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey()}:`).toString("base64")}`,
    },
  });

/** "yyyy-MM-dd HH:mm:ss +0000" */
const midtransTime = (d: Date) => `${d.toISOString().slice(0, 19).replace("T", " ")} +0000`;

export async function createSnapPayment(o: {
  orderId: string;
  unitPrice: number;
  tickets: number;
  eventId: number;
  eventTitle: string;
  customer: { name: string; email: string };
  finishUrl: string;
  startAt: Date;
  expiryMinutes: number;
}): Promise<string> {
  const res = await request(`${snapUrl()}/snap/v1/transactions`, {
    method: "POST",
    body: JSON.stringify({
      transaction_details: { order_id: o.orderId, gross_amount: o.unitPrice * o.tickets },
      item_details: [{ id: `event-${o.eventId}`, price: o.unitPrice, quantity: o.tickets, name: `Tiket ${o.eventTitle}`.slice(0, 50) }],
      customer_details: { first_name: o.customer.name.slice(0, 255), email: o.customer.email },
      callbacks: { finish: o.finishUrl },
      expiry: { start_time: midtransTime(o.startAt), duration: o.expiryMinutes, unit: "minute" },
      page_expiry: { duration: o.expiryMinutes, unit: "minute" },
    }),
  });
  const body = (await res.json().catch(() => null)) as { redirect_url?: string; error_messages?: string[] } | null;
  if (!res.ok || !body?.redirect_url) {
    throw new Error(`Midtrans menolak pembuatan transaksi (HTTP ${res.status}): ${body?.error_messages?.join("; ") ?? "tanpa keterangan"}`);
  }
  return body.redirect_url;
}

export async function getMidtransStatus(orderId: string): Promise<MidtransStatus> {
  const res = await request(`${apiUrl()}/v2/${encodeURIComponent(orderId)}/status`);
  const body = (await res.json().catch(() => null)) as MidtransStatus | null;
  if (!res.ok || !body?.transaction_status) {
    throw new Error(`Status Midtrans tidak tersedia (HTTP ${res.status}, kode ${body?.status_code ?? "-"})`);
  }
  return body;
}

/** Usaha terbaik: transaksi yang belum memilih metode bayar memang belum ada di Midtrans (404). */
export async function cancelMidtransPayment(orderId: string) {
  try {
    await request(`${apiUrl()}/v2/${encodeURIComponent(orderId)}/cancel`, { method: "POST" });
  } catch (err) {
    console.error(`Gagal membatalkan transaksi Midtrans ${orderId}:`, err);
  }
}

export function isValidSignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }) {
  if (!isMidtransConfigured()) return false;
  const expected = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + signatureKey()).digest();
  const actual = Buffer.from(n.signature_key, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
