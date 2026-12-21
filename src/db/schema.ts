import {
  pgTable,
  pgEnum,
  serial,
  text,
  integer,
  bigint,
  boolean,
  doublePrecision,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const roleEnum = pgEnum("role", ["admin", "organizer", "visitor"]);
export const eventStatusEnum = pgEnum("event_status", ["draft", "published", "cancelled"]);
export const regStatusEnum = pgEnum("reg_status", ["pending", "confirmed", "checked_in", "cancelled"]);

export const paymentStatusEnum = pgEnum("payment_status", ["pending", "paid", "failed", "expired", "cancelled", "refunded"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: text("phone"),
  role: roleEnum("role").notNull().default("visitor"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  province: text("province"), // kosong untuk data lama sebelum ada dropdown wilayah
  city: text("city").notNull(), // nama kabupaten/kota
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  mapUrl: text("map_url"),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url"),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  locationId: integer("location_id").references(() => locations.id, { onDelete: "set null" }),
  organizerId: integer("organizer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  organizerName: text("organizer_name"),
  organizerContact: text("organizer_contact"),
  startAt: timestamp("start_at").notNull(),
  endAt: timestamp("end_at").notNull(),
  price: integer("price").notNull().default(0), // Rupiah, 0 = gratis
  capacity: integer("capacity").notNull().default(100),
  status: eventStatusEnum("status").notNull().default("draft"),
  featured: boolean("featured").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const eventSchedules = pgTable("event_schedules", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  startAt: timestamp("start_at").notNull(),
  endAt: timestamp("end_at"),
  title: text("title").notNull(),
  note: text("note"),
});

export const registrations = pgTable(
  "registrations",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tickets: integer("tickets").notNull().default(1),
    unitPrice: integer("unit_price"), // harga per tiket saat mendaftar; kosong untuk data lama (memakai harga event)
    note: text("note"),
    status: regStatusEnum("status").notNull().default("pending"),
    code: text("code").notNull().unique(), // isi QR & barcode e-tiket
    checkedInAt: timestamp("checked_in_at"), // jam dinding WITA, diisi saat status menjadi checked_in
    checkedInBy: integer("checked_in_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("reg_event_user").on(t.eventId, t.userId)],
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    registrationId: integer("registration_id").notNull().references(() => registrations.id, { onDelete: "cascade" }),
    registrationCode: text("registration_code").notNull(), // daftar ulang mengganti kode, jadi order lama tidak berlaku untuk tiket baru
    orderId: text("order_id").notNull().unique(),
    amount: bigint("amount", { mode: "number" }).notNull(), // Rupiah
    status: paymentStatusEnum("status").notNull().default("pending"),
    redirectUrl: text("redirect_url"), // halaman bayar Midtrans
    paymentType: text("payment_type"),
    transactionId: text("transaction_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payment_one_pending").on(t.registrationId).where(sql`${t.status} = 'pending'`)],
);

export const uploadedImages = pgTable("uploaded_images", {
  id: serial("id").primaryKey(),
  mimeType: text("mime_type").notNull(),
  data: text("data").notNull(), // base64 encoded bytes
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const eventsRelations = relations(events, ({ one, many }) => ({
  category: one(categories, { fields: [events.categoryId], references: [categories.id] }),
  location: one(locations, { fields: [events.locationId], references: [locations.id] }),
  organizer: one(users, { fields: [events.organizerId], references: [users.id] }),
  schedules: many(eventSchedules),
  registrations: many(registrations),
}));
export const schedulesRelations = relations(eventSchedules, ({ one }) => ({
  event: one(events, { fields: [eventSchedules.eventId], references: [events.id] }),
}));
export const registrationsRelations = relations(registrations, ({ one }) => ({
  event: one(events, { fields: [registrations.eventId], references: [events.id] }),
  user: one(users, { fields: [registrations.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Role = User["role"];
