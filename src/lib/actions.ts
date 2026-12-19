"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  categories,
  eventSchedules,
  events,
  locations,
  registrations,
  users,
} from "@/db/schema";
import { createSession, destroySession, requireRole, requireStaff, requireUser } from "./auth";
import { nowWita, parseLocalInput, slugify } from "./format";
import { regenciesOf } from "./wilayah";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Data tidak valid";
const refresh = () => revalidatePath("/", "layout");
const rand = (n: number) => randomBytes(n).toString("hex").toUpperCase();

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
  const next = str(fd, "next");
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!u || !(await bcrypt.compare(password, u.passwordHash))) return { error: "Email atau password salah" };
  await createSession(u.id);
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(u.role === "visitor" ? "/events" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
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

  const status = ev.price === 0 ? "confirmed" : "pending";
  const code = `EVT-${rand(3)}`;

  // Cek kapasitas + insert dalam satu statement SQL (menghindari kelebihan peserta).
  const res = (await db.execute(sql`
    insert into registrations (event_id, user_id, tickets, note, status, code)
    select ${eventId}, ${user.id}, ${tickets}, ${note}, ${status}::reg_status, ${code}
    where coalesce((select sum(tickets) from registrations where event_id = ${eventId} and status <> 'cancelled'), 0) + ${tickets} <= ${ev.capacity}
    on conflict (event_id, user_id) do update
      set tickets = excluded.tickets, note = excluded.note, status = excluded.status, code = excluded.code, created_at = now()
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
  refresh();
  return { ok: ev.price === 0 ? "Pendaftaran berhasil dan sudah terkonfirmasi." : "Pendaftaran berhasil. Menunggu konfirmasi penyelenggara." };
}

export async function cancelMyRegistrationAction(regId: number) {
  const user = await requireUser();
  await db
    .update(registrations)
    .set({ status: "cancelled" })
    .where(and(eq(registrations.id, regId), eq(registrations.userId, user.id)));
  refresh();
}

/* ───────── Event (penyelenggara / admin) ───────── */

async function assertCanManage(eventId: number) {
  const user = await requireStaff();
  const [ev] = await db.select({ organizerId: events.organizerId }).from(events).where(eq(events.id, eventId)).limit(1);
  if (!ev) redirect("/dashboard/events");
  if (user.role !== "admin" && ev.organizerId !== user.id) redirect("/dashboard/events");
  return user;
}

const eventSchema = z
  .object({
    title: z.string().min(5, "Judul minimal 5 karakter"),
    description: z.string().min(20, "Deskripsi minimal 20 karakter"),
    imageUrl: z.string().url("URL gambar tidak valid").or(z.literal("")),
    categoryId: z.coerce.number().int().positive("Pilih kategori"),
    locationId: z.coerce.number().int().positive("Pilih lokasi"),
    organizerName: z.string().optional(),
    organizerContact: z.string().optional(),
    startAt: z.string().min(16, "Isi waktu mulai"),
    endAt: z.string().min(16, "Isi waktu selesai"),
    price: z.coerce.number().int().min(0, "Harga tidak boleh negatif"),
    capacity: z.coerce.number().int().min(1, "Kapasitas minimal 1"),
    status: z.enum(["draft", "published", "cancelled"]),
  })
  .refine((d) => parseLocalInput(d.endAt) >= parseLocalInput(d.startAt), {
    message: "Waktu selesai harus setelah waktu mulai",
    path: ["endAt"],
  });

export async function saveEventAction(eventId: number | null, _: FormState, fd: FormData): Promise<FormState> {
  const user = eventId ? await assertCanManage(eventId) : await requireStaff();
  const parsed = eventSchema.safeParse(Object.fromEntries([...fd.entries()].map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  const values = {
    title: d.title,
    description: d.description,
    imageUrl: d.imageUrl || null,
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
    // kapasitas tidak boleh di bawah jumlah peserta yang sudah ada
    const [{ booked }] = await db
      .select({ booked: sql<number>`coalesce(sum(${registrations.tickets}), 0)::int` })
      .from(registrations)
      .where(and(eq(registrations.eventId, eventId), sql`${registrations.status} <> 'cancelled'`));
    if (d.capacity < booked) return { error: `Kapasitas tidak boleh di bawah jumlah peserta saat ini (${booked})` };
    await db.update(events).set(values).where(eq(events.id, eventId));
    refresh();
    return { ok: "Event berhasil diperbarui" };
  }
  const slug = `${slugify(d.title) || "event"}-${rand(2).toLowerCase()}`;
  const [created] = await db.insert(events).values({ ...values, slug, organizerId: user.id }).returning({ id: events.id });
  refresh();
  redirect(`/dashboard/events/${created.id}/schedule`);
}

export async function deleteEventAction(eventId: number) {
  await assertCanManage(eventId);
  await db.delete(events).where(eq(events.id, eventId));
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

/* ───────── Peserta ───────── */

export async function setRegistrationStatusAction(eventId: number, regId: number, status: "pending" | "confirmed" | "cancelled") {
  await assertCanManage(eventId);
  // Memulihkan pendaftaran yang dibatalkan harus tetap memeriksa kuota (dalam satu statement SQL).
  const res = (await db.execute(sql`
    update registrations r set status = ${status}::reg_status
    where r.id = ${regId} and r.event_id = ${eventId}
      and (
        r.status <> 'cancelled' or ${status} = 'cancelled'
        or coalesce((select sum(o.tickets) from registrations o where o.event_id = r.event_id and o.status <> 'cancelled' and o.id <> r.id), 0) + r.tickets
           <= (select capacity from events where id = r.event_id)
      )
    returning r.id
  `)) as unknown as { rows: { id: number }[] };
  refresh();
  if (res.rows.length === 0) redirect(`/dashboard/events/${eventId}/participants?error=kuota`);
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
