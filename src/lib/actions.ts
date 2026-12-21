"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, inArray, isNull, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  categories,
  eventSchedules,
  events,
  locations,
  passwordResetTokens,
  registrations,
  uploadedImages,
  users,
} from "@/db/schema";
import { createSession, destroySession, requireRole, requireStaff, requireUser } from "./auth";
import { fmtDateTime, normalizeTicketCode, nowWita, parseLocalInput, safeNextPath, slugify } from "./format";
import { isMidtransConfigured } from "./midtrans";
import { cancelPendingPayment, expireOverduePayments, getLatestPayment, startPayment } from "./payments";
import { isSmtpConfigured, sendPasswordResetEmail } from "./mail";
import { regenciesOf } from "./wilayah";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Data tidak valid";
const refresh = () => revalidatePath("/", "layout");
const rand = (n: number) => randomBytes(n).toString("hex").toUpperCase();
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB (aman untuk batas payload Vercel 4.5 MB)
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const extractInternalImageId = (url: string | null | undefined): number | null => {
  if (!url) return null;
  const m = /^\/api\/images\/(\d+)$/.exec(url);
  return m ? Number(m[1]) : null;
};

/* ───────── Akun ───────── */

const registerSchema = z.object({
  name: z.string().min(3, "Nama minimal 3 karakter"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  phone: z.string().optional(),
  role: z.enum(["visitor", "organizer"]),
});

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    name: str(fd, "name"),
    email: str(fd, "email").toLowerCase(),
    password: str(fd, "password"),
    phone: str(fd, "phone") || undefined,
    role: str(fd, "role") || "visitor",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email)).limit(1);
  if (exists) return { error: "Email sudah terdaftar" };
  const [u] = await db
    .insert(users)
    .values({ name: d.name, email: d.email, phone: d.phone, role: d.role, passwordHash: await bcrypt.hash(d.password, 10) })
    .returning({ id: users.id });
  await createSession(u.id);
  redirect(d.role === "organizer" ? "/dashboard" : "/events");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const next = safeNextPath(str(fd, "next"));
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!u || !(await bcrypt.compare(password, u.passwordHash))) return { error: "Email atau password salah" };
  await createSession(u.id);
  if (next) redirect(next);
  redirect(u.role === "visitor" ? "/events" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/* ───────── Lupa & Reset Password (SMTP) ───────── */

export async function requestPasswordResetAction(_: FormState, fd: FormData): Promise<FormState> {
  const emailParsed = z.string().email("Email tidak valid").safeParse(str(fd, "email").toLowerCase());
  if (!emailParsed.success) return { error: firstError(emailParsed.error) };

  if (!isSmtpConfigured()) {
    return {
      error: "Layanan email (SMTP) belum dikonfigurasi di .env.local. Isi SMTP_HOST, SMTP_USER, dan SMTP_PASS terlebih dahulu.",
    };
  }

  const email = emailParsed.data;
  const [u] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const genericOk = "Jika email terdaftar, tautan reset password telah dikirim ke kotak masuk email Anda.";
  if (!u) return { ok: genericOk };

  // Hapus token lama milik user ini agar hanya tautan terbaru yang aktif
  await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, u.id));

  const rawToken = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 menit
  const [inserted] = await db
    .insert(passwordResetTokens)
    .values({ userId: u.id, tokenHash: sha256(rawToken), expiresAt })
    .returning({ id: passwordResetTokens.id });

  const baseUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

  try {
    await sendPasswordResetEmail({ to: u.email, name: u.name, resetUrl });
  } catch (err) {
    console.error("Gagal mengirim email reset password:", err);
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, inserted.id));
    return { error: "Gagal mengirim email reset password. Periksa konfigurasi SMTP Anda." };
  }

  return { ok: genericOk };
}

const resetPasswordSchema = z
  .object({
    token: z.string().min(16, "Tautan reset password tidak valid"),
    password: z.string().min(6, "Password baru minimal 6 karakter"),
    confirmPassword: z.string().min(6, "Konfirmasi password minimal 6 karakter"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: str(fd, "token"),
    password: str(fd, "password"),
    confirmPassword: str(fd, "confirmPassword"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const tokenHash = sha256(parsed.data.token);
  const [row] = await db
    .select({ id: passwordResetTokens.id, userId: passwordResetTokens.userId })
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!row) {
    return { error: "Tautan reset password tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await db.update(users).set({ passwordHash }).where(eq(users.id, row.userId));
  await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));

  redirect("/login?reset=1");
}

/* ───────── Pendaftaran event (wisatawan) ───────── */

export async function registerEventAction(eventId: number, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const tickets = Math.floor(Number(fd.get("tickets") ?? 1));
  const note = str(fd, "note") || null;
  if (!Number.isFinite(tickets) || tickets < 1 || tickets > 10) return { error: "Jumlah tiket harus 1–10" };

  const [ev] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!ev || ev.status !== "published") return { error: "Event tidak tersedia" };
  if (ev.endAt < nowWita()) return { error: "Event ini sudah berakhir" };

  await expireOverduePayments(); // kembalikan kuota yang tidak jadi dibayar
  const status = ev.price === 0 ? "confirmed" : "pending";
  const code = `EVT-${rand(3)}`;

  // Cek kapasitas + insert dalam satu statement SQL (menghindari kelebihan peserta).
  const res = (await db.execute(sql`
    insert into registrations (event_id, user_id, tickets, unit_price, note, status, code)
    select ${eventId}, ${user.id}, ${tickets}, ${ev.price}, ${note}, ${status}::reg_status, ${code}
    where coalesce((select sum(tickets) from registrations where event_id = ${eventId} and status <> 'cancelled'), 0) + ${tickets} <= ${ev.capacity}
    on conflict (event_id, user_id) do update
      set tickets = excluded.tickets, unit_price = excluded.unit_price, note = excluded.note, status = excluded.status, code = excluded.code, checked_in_at = null, checked_in_by = null, created_at = now()
      where registrations.status = 'cancelled'
    returning id
  `)) as unknown as { rows: { id: number }[] };

  if (res.rows.length === 0) {
    const [mine] = await db
      .select({ s: registrations.status })
      .from(registrations)
      .where(and(eq(registrations.eventId, eventId), eq(registrations.userId, user.id)))
      .limit(1);
    if (mine && mine.s !== "cancelled") return { error: "Kamu sudah terdaftar di event ini" };
    return { error: "Kuota tidak mencukupi untuk jumlah tiket tersebut" };
  }
  if (ev.price > 0 && isMidtransConfigured()) {
    const reg = { id: res.rows[0].id, code, tickets, unitPrice: ev.price, eventId, eventTitle: ev.title };
    const payment = await startPayment(reg, user);
    if ("error" in payment) {
      // Jangan menahan kuota untuk pendaftaran yang tidak punya halaman bayar.
      await db
        .update(registrations)
        .set({ status: "cancelled" })
        .where(and(eq(registrations.id, reg.id), eq(registrations.code, code), eq(registrations.status, "pending")));
      refresh();
      return payment;
    }
    refresh();
    redirect(payment.url);
  }

  refresh();
  return {
    ok:
      ev.price === 0
        ? "Pendaftaran berhasil! Status: Terdaftar. E-Tiket & barcode sudah tersedia."
        : "Pendaftaran berhasil. Menunggu konfirmasi penyelenggara.",
  };
}

/** Melanjutkan pembayaran yang belum selesai, atau membuat tagihan baru jika belum ada. */
export async function payRegistrationAction(regId: number): Promise<FormState> {
  const user = await requireUser();
  if (!isMidtransConfigured()) return { error: "Pembayaran online belum tersedia. Hubungi penyelenggara." };
  await expireOverduePayments();
  const [r] = await db
    .select({
      id: registrations.id,
      code: registrations.code,
      tickets: registrations.tickets,
      status: registrations.status,
      unitPrice: sql<number>`coalesce(${registrations.unitPrice}, ${events.price})`,
      eventId: events.id,
      eventTitle: events.title,
      eventStatus: events.status,
      endAt: events.endAt,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .where(and(eq(registrations.id, regId), eq(registrations.userId, user.id)))
    .limit(1);
  if (!r) return { error: "Pendaftaran tidak ditemukan" };
  if (r.status === "cancelled") return { error: "Pendaftaran sudah dibatalkan atau batas waktu bayarnya habis. Silakan daftar ulang." };
  if (r.status !== "pending" || r.unitPrice === 0) return { error: "Pendaftaran ini tidak perlu dibayar" };
  if (r.eventStatus !== "published" || r.endAt < nowWita()) return { error: "Event tidak tersedia atau sudah berakhir" };

  const last = await getLatestPayment(r.id, r.code);
  if (last?.status === "paid") return { error: "Pembayaran sudah diterima. Tunggu konfirmasi penyelenggara." };
  if (last?.status === "pending" && last.expiresAt <= new Date()) {
    return { error: "Batas waktu pembayaran sudah habis. Silakan daftar ulang beberapa menit lagi." };
  }
  if (last?.status === "pending" && last.redirectUrl) redirect(last.redirectUrl);

  const payment = await startPayment(r, user);
  if ("error" in payment) return payment;
  refresh();
  redirect(payment.url);
}

export async function cancelMyRegistrationAction(regId: number) {
  const user = await requireUser();
  const cancelled = await db
    .update(registrations)
    .set({ status: "cancelled" })
    .where(and(eq(registrations.id, regId), eq(registrations.userId, user.id), ne(registrations.status, "checked_in")))
    .returning({ id: registrations.id });
  if (cancelled.length > 0) await cancelPendingPayment(regId);
  refresh();
}

/* ───────── Event (penyelenggara / admin) ───────── */

async function assertCanManage(eventId: number) {
  const user = await requireStaff();
  const [ev] = await db
    .select({ organizerId: events.organizerId, imageUrl: events.imageUrl })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!ev) redirect("/dashboard/events");
  if (user.role !== "admin" && ev.organizerId !== user.id) redirect("/dashboard/events");
  return { user, existingImageUrl: ev.imageUrl };
}

const MAX_PRICE = 1_000_000_000; // kolom price bertipe integer (batas 2.147.483.647)

const eventSchema = z
  .object({
    title: z.string().min(5, "Judul minimal 5 karakter"),
    description: z.string().min(20, "Deskripsi minimal 20 karakter"),
    categoryId: z.coerce.number().int().positive("Pilih kategori"),
    locationId: z.coerce.number().int().positive("Pilih lokasi"),
    organizerName: z.string().optional(),
    organizerContact: z.string().optional(),
    startAt: z.string().min(16, "Isi waktu mulai"),
    endAt: z.string().min(16, "Isi waktu selesai"),
    price: z.coerce.number().int().min(0, "Harga tidak boleh negatif").max(MAX_PRICE, "Harga maksimal Rp 1.000.000.000"),
    capacity: z.coerce.number().int().min(1, "Kapasitas minimal 1"),
    status: z.enum(["draft", "published", "cancelled"]),
  })
  .refine((d) => parseLocalInput(d.endAt) >= parseLocalInput(d.startAt), {
    message: "Waktu selesai harus setelah waktu mulai",
    path: ["endAt"],
  });

export async function saveEventAction(eventId: number | null, _: FormState, fd: FormData): Promise<FormState> {
  let user;
  let existingImageUrl: string | null = null;
  if (eventId) {
    const managed = await assertCanManage(eventId);
    user = managed.user;
    existingImageUrl = managed.existingImageUrl;
  } else {
    user = await requireStaff();
  }

  const parsed = eventSchema.safeParse(
    Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v).trim()])),
  );
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;

  // Cek kapasitas terlebih dahulu jika mengedit event
  if (eventId) {
    const [{ booked }] = await db
      .select({ booked: sql<number>`coalesce(sum(${registrations.tickets}), 0)::int` })
      .from(registrations)
      .where(and(eq(registrations.eventId, eventId), sql`${registrations.status} <> 'cancelled'`));
    if (d.capacity < booked) return { error: `Kapasitas tidak boleh di bawah jumlah peserta saat ini (${booked})` };
  }

  // Validasi dan simpan gambar poster ke PostgreSQL jika ada upload baru
  const imageFile = fd.get("imageFile");
  const removeImage = str(fd, "removeImage") === "1";
  let nextImageUrl: string | null = existingImageUrl;
  let oldImageIdToDelete: number | null = null;

  if (imageFile instanceof File && imageFile.size > 0) {
    if (!ALLOWED_IMAGE_TYPES.has(imageFile.type)) {
      return { error: "Format gambar harus JPG, PNG, atau WebP" };
    }
    if (imageFile.size > MAX_IMAGE_BYTES) {
      return { error: "Ukuran gambar maksimal 3 MB" };
    }
    const buf = Buffer.from(await imageFile.arrayBuffer());
    const [img] = await db
      .insert(uploadedImages)
      .values({ mimeType: imageFile.type, data: buf.toString("base64") })
      .returning({ id: uploadedImages.id });
    nextImageUrl = `/api/images/${img.id}`;
    oldImageIdToDelete = extractInternalImageId(existingImageUrl);
  } else if (removeImage) {
    nextImageUrl = null;
    oldImageIdToDelete = extractInternalImageId(existingImageUrl);
  }

  const values = {
    title: d.title,
    description: d.description,
    imageUrl: nextImageUrl,
    categoryId: d.categoryId,
    locationId: d.locationId,
    organizerName: d.organizerName || user.name,
    organizerContact: d.organizerContact || user.email,
    startAt: parseLocalInput(d.startAt),
    endAt: parseLocalInput(d.endAt),
    price: d.price,
    capacity: d.capacity,
    status: d.status,
  };

  if (eventId) {
    await db.update(events).set(values).where(eq(events.id, eventId));
    if (oldImageIdToDelete) {
      await db.delete(uploadedImages).where(eq(uploadedImages.id, oldImageIdToDelete));
    }
    refresh();
    return { ok: "Event berhasil diperbarui" };
  }

  const slug = `${slugify(d.title) || "event"}-${rand(2).toLowerCase()}`;
  const [created] = await db.insert(events).values({ ...values, slug, organizerId: user.id }).returning({ id: events.id });
  refresh();
  redirect(`/dashboard/events/${created.id}/schedule`);
}

export async function deleteEventAction(eventId: number) {
  const { existingImageUrl } = await assertCanManage(eventId);
  const oldImageId = extractInternalImageId(existingImageUrl);
  await db.delete(events).where(eq(events.id, eventId));
  if (oldImageId) {
    await db.delete(uploadedImages).where(eq(uploadedImages.id, oldImageId));
  }
  refresh();
  redirect("/dashboard/events");
}

export async function toggleFeaturedAction(eventId: number) {
  await requireRole("admin");
  await db.update(events).set({ featured: sql`not ${events.featured}` }).where(eq(events.id, eventId));
  refresh();
}

export async function setEventStatusAction(eventId: number, status: "draft" | "published" | "cancelled") {
  await assertCanManage(eventId);
  await db.update(events).set({ status }).where(eq(events.id, eventId));
  refresh();
}

/* ───────── Jadwal / rundown ───────── */

const scheduleSchema = z.object({
  title: z.string().min(3, "Judul sesi minimal 3 karakter"),
  startAt: z.string().min(16, "Isi waktu mulai"),
  endAt: z.string().optional(),
  note: z.string().optional(),
});

export async function addScheduleAction(eventId: number, _: FormState, fd: FormData): Promise<FormState> {
  await assertCanManage(eventId);
  const parsed = scheduleSchema.safeParse({
    title: str(fd, "title"),
    startAt: str(fd, "startAt"),
    endAt: str(fd, "endAt") || undefined,
    note: str(fd, "note") || undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  if (d.endAt && parseLocalInput(d.endAt) < parseLocalInput(d.startAt)) return { error: "Waktu selesai harus setelah waktu mulai" };
  await db.insert(eventSchedules).values({
    eventId,
    title: d.title,
    startAt: parseLocalInput(d.startAt),
    endAt: d.endAt ? parseLocalInput(d.endAt) : null,
    note: d.note ?? null,
  });
  refresh();
  return { ok: "Sesi ditambahkan" };
}

export async function deleteScheduleAction(eventId: number, scheduleId: number) {
  await assertCanManage(eventId);
  await db.delete(eventSchedules).where(and(eq(eventSchedules.id, scheduleId), eq(eventSchedules.eventId, eventId)));
  refresh();
}

/* ───────── Peserta & Check-in ───────── */

export async function setRegistrationStatusAction(
  eventId: number,
  regId: number,
  status: "pending" | "confirmed" | "checked_in" | "cancelled",
) {
  const { user } = await assertCanManage(eventId);
  // Dikirim lewat tipe kolom supaya jamnya tidak bergeser mengikuti zona waktu server.
  const checkedInAt = sql.param(status === "checked_in" ? nowWita() : null, registrations.checkedInAt);
  const checkedInBy = status === "checked_in" ? user.id : null;
  // Hanya perpindahan status yang wajar, sehingga tab lama tidak bisa membatalkan tiket yang sudah check-in.
  const from = {
    pending: sql`('cancelled')`,
    confirmed: sql`('pending', 'checked_in')`,
    checked_in: sql`('confirmed')`,
    cancelled: sql`('pending', 'confirmed')`,
  }[status];
  if (!from) return;
  // Memulihkan pendaftaran yang dibatalkan harus tetap memeriksa kuota (dalam satu statement SQL).
  const res = (await db.execute(sql`
    update registrations r set status = ${status}::reg_status, checked_in_at = ${checkedInAt}, checked_in_by = ${checkedInBy}
    where r.id = ${regId} and r.event_id = ${eventId} and r.status in ${from}
      and (
        r.status <> 'cancelled'
        or coalesce((select sum(o.tickets) from registrations o where o.event_id = r.event_id and o.status <> 'cancelled' and o.id <> r.id), 0) + r.tickets
           <= (select capacity from events where id = r.event_id)
      )
    returning r.id
  `)) as unknown as { rows: { id: number }[] };
  // Sudah diputuskan pengelola (mis. bayar tunai), jadi tagihan online yang tersisa ditutup.
  if (res.rows.length > 0 && (status === "confirmed" || status === "cancelled")) await cancelPendingPayment(regId);
  refresh();
  if (res.rows.length === 0) {
    const [now] = await db.select({ status: registrations.status }).from(registrations).where(eq(registrations.id, regId)).limit(1);
    if (now?.status === "checked_in" && status === "cancelled") redirect(`/dashboard/events/${eventId}/participants?error=hadir`);
    if (now?.status === "cancelled" && status === "pending") redirect(`/dashboard/events/${eventId}/participants?error=kuota`);
  }
}

/* ───────── Scan tiket (penyelenggara / admin) ───────── */

export type ScanResult = { status: "ok" | "used" | "invalid"; title: string; detail: string };

export async function checkInTicketAction(eventId: number, input: string): Promise<ScanResult> {
  const { user } = await assertCanManage(eventId);
  const invalid = (title: string, detail: string): ScanResult => ({ status: "invalid", title, detail });
  const code = normalizeTicketCode(String(input));
  if (!code) return invalid("Tiket tidak dikenal", "Kode ini bukan tiket EventWisata.");

  // Syarat dicek di dalam UPDATE, sehingga dua petugas yang men-scan bersamaan tidak bisa sama-sama berhasil.
  const updated = await db
    .update(registrations)
    .set({ status: "checked_in", checkedInAt: nowWita(), checkedInBy: user.id })
    .where(
      and(
        eq(registrations.code, code),
        eq(registrations.eventId, eventId),
        eq(registrations.status, "confirmed"),
        inArray(registrations.eventId, db.select({ id: events.id }).from(events).where(ne(events.status, "cancelled"))),
      ),
    )
    .returning({ id: registrations.id });

  const [t] = await db
    .select({
      checkedInAt: registrations.checkedInAt,
      tickets: registrations.tickets,
      regStatus: registrations.status,
      eventId: registrations.eventId,
      eventStatus: events.status,
      name: users.name,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .innerJoin(users, eq(registrations.userId, users.id))
    .where(eq(registrations.code, code))
    .limit(1);

  if (!t) return invalid("Tiket tidak dikenal", "Kode tidak terdaftar atau sudah diganti.");
  if (t.eventId !== eventId) return invalid("Tiket event lain", "Tiket ini bukan untuk event yang sedang di-scan.");
  const who = `${t.name} · ${t.tickets} tiket`;
  const used = t.regStatus === "checked_in";
  if (used) refresh(); // termasuk bila di-scan perangkat lain, agar jumlah hadir ikut diperbarui
  if (updated.length > 0) return { status: "ok", title: "Tiket sah", detail: who };
  if (used) return { status: "used", title: "Tiket sudah dipakai", detail: t.checkedInAt ? `${who} · masuk ${fmtDateTime(t.checkedInAt)}` : who };
  if (t.eventStatus === "cancelled") return invalid("Event dibatalkan", who);
  if (t.regStatus === "cancelled") return invalid("Pendaftaran dibatalkan", who);
  if (t.regStatus === "pending") return invalid("Belum dikonfirmasi", who);
  return invalid("Gagal memproses tiket", "Silakan scan sekali lagi.");
}

/** Form check-in di halaman Peserta (alat scanner USB atau ketik kode). Aturannya sama dengan scan kamera. */
export async function checkInByCodeAction(eventId: number, _: FormState, fd: FormData): Promise<FormState> {
  const r = await checkInTicketAction(eventId, str(fd, "code"));
  return r.status === "ok" ? { ok: `Check-in berhasil: ${r.detail}` } : { error: `${r.title}: ${r.detail}` };
}

/* ───────── Admin: kategori, lokasi, pengguna ───────── */

export async function addCategoryAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const name = str(fd, "name");
  if (name.length < 3) return { error: "Nama kategori minimal 3 karakter" };
  const slug = slugify(name);
  const [dupe] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1);
  if (dupe) return { error: "Kategori sudah ada" };
  await db.insert(categories).values({ name, slug });
  refresh();
  return { ok: "Kategori ditambahkan" };
}

export async function deleteCategoryAction(id: number) {
  await requireRole("admin");
  await db.delete(categories).where(eq(categories.id, id));
  refresh();
}

/** Koordinat opsional: string kosong → null */
const coord = (max: number, message: string) =>
  z.string().transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v);
    if (Number.isFinite(n) && Math.abs(n) <= max) return n;
    ctx.addIssue({ code: "custom", message });
    return z.NEVER;
  });

const locationSchema = z
  .object({
    name: z.string().min(3, "Nama lokasi minimal 3 karakter"),
    address: z.string(),
    province: z.string().min(1, "Pilih provinsi"),
    city: z.string().min(1, "Pilih kabupaten/kota"),
    latitude: coord(90, "Latitude harus angka antara -90 dan 90"),
    longitude: coord(180, "Longitude harus angka antara -180 dan 180"),
    mapUrl: z.string().regex(/^https?:\/\//, "Link peta harus diawali http(s)://").or(z.literal("")),
  })
  .refine((d) => regenciesOf(d.province).includes(d.city), { message: "Kabupaten/kota tidak sesuai dengan provinsi" })
  .refine((d) => (d.latitude === null) === (d.longitude === null), { message: "Isi latitude dan longitude, atau kosongkan keduanya" });

export async function saveLocationAction(id: number | null, _: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const parsed = locationSchema.safeParse({
    name: str(fd, "name"),
    address: str(fd, "address"),
    province: str(fd, "province"),
    city: str(fd, "city"),
    latitude: str(fd, "latitude"),
    longitude: str(fd, "longitude"),
    mapUrl: str(fd, "mapUrl"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const values = { ...parsed.data, address: parsed.data.address || null, mapUrl: parsed.data.mapUrl || null };
  if (id) {
    await db.update(locations).set(values).where(eq(locations.id, id));
    refresh();
    redirect("/dashboard/locations");
  }
  await db.insert(locations).values(values);
  refresh();
  return { ok: "Lokasi ditambahkan" };
}

export async function deleteLocationAction(id: number) {
  await requireRole("admin");
  await db.delete(locations).where(eq(locations.id, id));
  refresh();
}

export async function setUserRoleAction(userId: number, role: "admin" | "organizer" | "visitor") {
  const me = await requireRole("admin");
  if (me.id === userId) return; // tidak boleh mengubah role sendiri
  await db.update(users).set({ role }).where(eq(users.id, userId));
  refresh();
}

export async function deleteUserAction(userId: number) {
  const me = await requireRole("admin");
  if (me.id === userId) return;
  await db.delete(users).where(eq(users.id, userId));
  refresh();
}

export async function createUserAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const parsed = registerSchema.extend({ role: z.enum(["admin", "organizer", "visitor"]) }).safeParse({
    name: str(fd, "name"),
    email: str(fd, "email").toLowerCase(),
    password: str(fd, "password"),
    role: str(fd, "role"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email)).limit(1);
  if (exists) return { error: "Email sudah terdaftar" };
  await db.insert(users).values({ name: d.name, email: d.email, role: d.role, passwordHash: await bcrypt.hash(d.password, 10) });
  refresh();
  return { ok: "Akun dibuat" };
}
