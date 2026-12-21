import "server-only";
import { createHash } from "node:crypto";
import { and, asc, desc, eq, gt, gte, ilike, isNull, lte, or, sql, count, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  categories,
  eventSchedules,
  events,
  locations,
  passwordResetTokens,
  payments,
  registrations,
  users,
  type Payment,
} from "@/db/schema";
import { nowWita } from "./format";

// Jumlah tiket terdaftar (tidak termasuk yang dibatalkan)
const bookedExpr = sql<number>`coalesce((select sum(${registrations.tickets}) from ${registrations} where ${registrations.eventId} = ${events.id} and ${registrations.status} <> 'cancelled'), 0)::int`;

// Harga saat mendaftar. Data lama yang belum menyimpannya memakai harga event.
const unitPriceExpr = sql<number>`coalesce(${registrations.unitPrice}, ${events.price})`;
// bigint karena total bisa melewati batas integer
const revenueExpr = sql<number>`coalesce(sum(${registrations.tickets}::bigint * ${unitPriceExpr}) filter (where ${registrations.status} in ('confirmed', 'checked_in')), 0)::bigint`.mapWith(Number);

// Pembayaran terakhir untuk kode tiket yang sedang berlaku
const paymentStatusExpr = sql<Payment["status"] | null>`(select ${payments.status} from ${payments} where ${payments.registrationId} = ${registrations.id} and ${payments.registrationCode} = ${registrations.code} order by ${payments.id} desc limit 1)`;
// Uang yang sudah masuk, tetapi tiketnya batal atau diganti pendaftaran baru
const refundDueExpr = sql<number>`(select coalesce(sum(${payments.amount}), 0) from ${payments} where ${payments.registrationId} = ${registrations.id} and ${payments.status} = 'paid' and (${registrations.status} = 'cancelled' or ${payments.registrationCode} <> ${registrations.code}))`.mapWith(Number);

const eventCols = {
  id: events.id,
  slug: events.slug,
  title: events.title,
  description: events.description,
  imageUrl: events.imageUrl,
  startAt: events.startAt,
  endAt: events.endAt,
  price: events.price,
  capacity: events.capacity,
  status: events.status,
  featured: events.featured,
  organizerId: events.organizerId,
  organizerName: events.organizerName,
  organizerContact: events.organizerContact,
  categoryId: events.categoryId,
  locationId: events.locationId,
  categoryName: categories.name,
  locationName: locations.name,
  locationAddress: locations.address,
  locationCity: locations.city,
  locationProvince: locations.province,
  locationMapUrl: locations.mapUrl,
  locationLat: locations.latitude,
  locationLng: locations.longitude,
  booked: bookedExpr,
};

const baseEventQuery = () =>
  db
    .select(eventCols)
    .from(events)
    .leftJoin(categories, eq(events.categoryId, categories.id))
    .leftJoin(locations, eq(events.locationId, locations.id));

export type EventRow = Awaited<ReturnType<typeof listPublicEvents>>[number];

export type EventFilters = {
  q?: string;
  category?: string;
  location?: string;
  city?: string;
  from?: string;
  to?: string;
  upcomingOnly?: boolean;
};

// Filter berasal dari alamat halaman, jadi nilai yang tidak valid diabaikan.
const toId = (v?: string) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n <= 2_147_483_647 ? n : null;
};
const toDate = (v: string | undefined, time: string) => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T${time}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

export async function listPublicEvents(f: EventFilters = {}, limit = 60) {
  const where: (SQL | undefined)[] = [eq(events.status, "published")];
  const categoryId = toId(f.category);
  const locationId = toId(f.location);
  const from = toDate(f.from, "00:00:00");
  const to = toDate(f.to, "23:59:59");
  if (f.q) {
    const like = `%${f.q}%`;
    where.push(or(ilike(events.title, like), ilike(events.description, like), ilike(locations.name, like)));
  }
  if (categoryId) where.push(eq(events.categoryId, categoryId));
  if (locationId) where.push(eq(events.locationId, locationId));
  if (f.city) where.push(eq(locations.city, f.city));
  if (from) where.push(gte(events.endAt, from));
  if (to) where.push(lte(events.startAt, to));
  if (f.upcomingOnly) where.push(gte(events.endAt, nowWita()));
  return baseEventQuery()
    .where(and(...where))
    .orderBy(asc(events.startAt))
    .limit(limit);
}

export async function listFeaturedEvents() {
  return baseEventQuery()
    .where(and(eq(events.status, "published"), eq(events.featured, true), gte(events.endAt, nowWita())))
    .orderBy(asc(events.startAt))
    .limit(3);
}

export async function getEventBySlug(slug: string) {
  const [e] = await baseEventQuery().where(eq(events.slug, slug)).limit(1);
  return e ?? null;
}

export async function getEventById(id: number) {
  const [e] = await baseEventQuery().where(eq(events.id, id)).limit(1);
  return e ?? null;
}

export async function listSchedules(eventId: number) {
  return db.select().from(eventSchedules).where(eq(eventSchedules.eventId, eventId)).orderBy(asc(eventSchedules.startAt));
}

/** Event untuk dashboard: admin lihat semua, penyelenggara hanya miliknya */
export async function listManagedEvents(user: { id: number; role: string }) {
  return baseEventQuery()
    .where(user.role === "admin" ? undefined : eq(events.organizerId, user.id))
    .orderBy(desc(events.startAt));
}

export async function listParticipants(eventId: number) {
  return db
    .select({
      id: registrations.id,
      code: registrations.code,
      tickets: registrations.tickets,
      note: registrations.note,
      status: registrations.status,
      checkedInAt: registrations.checkedInAt,
      createdAt: registrations.createdAt,
      paymentStatus: paymentStatusExpr,
      refundDue: refundDueExpr,
      name: users.name,
      email: users.email,
      phone: users.phone,
    })
    .from(registrations)
    .innerJoin(users, eq(registrations.userId, users.id))
    .where(eq(registrations.eventId, eventId))
    .orderBy(desc(registrations.createdAt));
}

export async function listMyRegistrations(userId: number) {
  return db
    .select({
      id: registrations.id,
      code: registrations.code,
      tickets: registrations.tickets,
      note: registrations.note,
      status: registrations.status,
      checkedInAt: registrations.checkedInAt,
      createdAt: registrations.createdAt,
      eventId: events.id,
      eventTitle: events.title,
      eventSlug: events.slug,
      eventImageUrl: events.imageUrl,
      startAt: events.startAt,
      endAt: events.endAt,
      price: unitPriceExpr,
      paymentStatus: paymentStatusExpr,
      categoryName: categories.name,
      locationName: locations.name,
      locationAddress: locations.address,
      locationCity: locations.city,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .leftJoin(categories, eq(events.categoryId, categories.id))
    .leftJoin(locations, eq(events.locationId, locations.id))
    .where(eq(registrations.userId, userId))
    .orderBy(desc(registrations.createdAt));
}

export async function getRegistrationTicketById(regId: number) {
  const [r] = await db
    .select({
      id: registrations.id,
      code: registrations.code,
      tickets: registrations.tickets,
      note: registrations.note,
      status: registrations.status,
      checkedInAt: registrations.checkedInAt,
      createdAt: registrations.createdAt,
      userId: registrations.userId,
      userName: users.name,
      userEmail: users.email,
      userPhone: users.phone,
      eventId: events.id,
      eventTitle: events.title,
      eventSlug: events.slug,
      eventImageUrl: events.imageUrl,
      organizerId: events.organizerId,
      startAt: events.startAt,
      endAt: events.endAt,
      price: unitPriceExpr,
      paymentStatus: paymentStatusExpr,
      categoryName: categories.name,
      locationName: locations.name,
      locationAddress: locations.address,
      locationCity: locations.city,
    })
    .from(registrations)
    .innerJoin(users, eq(registrations.userId, users.id))
    .innerJoin(events, eq(registrations.eventId, events.id))
    .leftJoin(categories, eq(events.categoryId, categories.id))
    .leftJoin(locations, eq(events.locationId, locations.id))
    .where(eq(registrations.id, regId))
    .limit(1);
  return r ?? null;
}

export async function getMyRegistration(eventId: number, userId: number) {
  const [r] = await db
    .select()
    .from(registrations)
    .where(and(eq(registrations.eventId, eventId), eq(registrations.userId, userId)))
    .limit(1);
  return r ?? null;
}

export async function isValidPasswordResetToken(rawToken: string): Promise<boolean> {
  if (!rawToken || rawToken.length < 16) return false;
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const [row] = await db
    .select({ id: passwordResetTokens.id })
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return Boolean(row);
}

/** Kehadiran satu event: tiket sudah check-in, seluruh tiket yang berlaku, dan check-in terakhir */
export async function getAttendance(eventId: number) {
  const [sum] = await db
    .select({
      total: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} in ('confirmed', 'checked_in')), 0)::int`,
      attended: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} = 'checked_in'), 0)::int`,
    })
    .from(registrations)
    .where(eq(registrations.eventId, eventId));
  const scanner = alias(users, "scanner");
  const recent = await db
    .select({
      id: registrations.id,
      code: registrations.code,
      tickets: registrations.tickets,
      checkedInAt: registrations.checkedInAt,
      name: users.name,
      by: scanner.name,
    })
    .from(registrations)
    .innerJoin(users, eq(registrations.userId, users.id))
    .leftJoin(scanner, eq(registrations.checkedInBy, scanner.id))
    .where(and(eq(registrations.eventId, eventId), eq(registrations.status, "checked_in")))
    .orderBy(sql`${registrations.checkedInAt} desc nulls last`)
    .limit(10);
  return { ...sum, recent };
}

export const listCategories = () => db.select().from(categories).orderBy(asc(categories.name));
export const listLocations = () => db.select().from(locations).orderBy(asc(locations.name));

export async function getLocationById(id: number) {
  const [l] = await db.select().from(locations).where(eq(locations.id, id)).limit(1);
  return l ?? null;
}

export async function listUsers() {
  return db.select({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt));
}

/** Ringkasan dashboard (dibatasi ke event milik penyelenggara jika bukan admin) */
export async function getDashboardStats(user: { id: number; role: string }) {
  const own = user.role === "admin" ? undefined : eq(events.organizerId, user.id);
  const [ev] = await db
    .select({
      total: count(),
      published: sql<number>`count(*) filter (where ${events.status} = 'published')::int`,
      draft: sql<number>`count(*) filter (where ${events.status} = 'draft')::int`,
      upcoming: sql<number>`count(*) filter (where ${events.status} = 'published' and ${events.endAt} >= ${nowWita()})::int`,
    })
    .from(events)
    .where(own);

  const [reg] = await db
    .select({
      registrations: sql<number>`count(*) filter (where ${registrations.status} <> 'cancelled')::int`,
      tickets: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} <> 'cancelled'), 0)::int`,
      checkedIn: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} = 'checked_in'), 0)::int`,
      pending: sql<number>`count(*) filter (where ${registrations.status} = 'pending')::int`,
      revenue: revenueExpr,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .where(own);

  let userCount: number | null = null;
  if (user.role === "admin") {
    const [u] = await db.select({ n: count() }).from(users);
    userCount = u.n;
  }
  return { events: ev, regs: reg, userCount };
}

/** Laporan per event: kapasitas vs peserta */
export async function getEventReport(user: { id: number; role: string }) {
  return db
    .select({
      id: events.id,
      title: events.title,
      status: events.status,
      startAt: events.startAt,
      capacity: events.capacity,
      price: events.price,
      categoryName: categories.name,
      locationName: locations.name,
      pending: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} = 'pending'), 0)::int`,
      confirmed: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} = 'confirmed'), 0)::int`,
      checkedIn: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} = 'checked_in'), 0)::int`,
      cancelled: sql<number>`coalesce(sum(${registrations.tickets}) filter (where ${registrations.status} = 'cancelled'), 0)::int`,
      revenue: revenueExpr,
    })
    .from(events)
    .leftJoin(registrations, eq(registrations.eventId, events.id))
    .leftJoin(categories, eq(events.categoryId, categories.id))
    .leftJoin(locations, eq(events.locationId, locations.id))
    .where(user.role === "admin" ? undefined : eq(events.organizerId, user.id))
    .groupBy(events.id, categories.name, locations.name)
    .orderBy(desc(events.startAt));
}
