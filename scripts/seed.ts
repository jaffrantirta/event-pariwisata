import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { Pool } from "pg";
import { sql } from "drizzle-orm";
import * as s from "../src/db/schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi");
const db: ReturnType<typeof drizzle> = (/neon\.tech/.test(url)
  ? drizzleNeon(neon(url))
  : drizzle(new Pool({ connectionString: url }))) as never;

const d = (iso: string) => new Date(`${iso}:00Z`); // jam dinding WITA
const day = (offset: number, hm: string) => {
  const t = new Date(Date.now() + 8 * 3600e3 + offset * 86400e3);
  return d(`${t.toISOString().slice(0, 10)}T${hm}`);
};

function makePosterSvg(opts: {
  title: string;
  subtitle: string;
  badge: string;
  from: string;
  to: string;
  accent: string;
}) {
  const esc = (v: string) =>
    v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${opts.from}" />
      <stop offset="100%" stop-color="${opts.to}" />
    </linearGradient>
    <radialGradient id="glow" cx="0.82" cy="0.2" r="0.65">
      <stop offset="0%" stop-color="${opts.accent}" stop-opacity="0.45" />
      <stop offset="100%" stop-color="${opts.accent}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg)" />
  <rect width="800" height="450" fill="url(#glow)" />
  <circle cx="710" cy="90" r="140" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" />
  <circle cx="710" cy="90" r="95" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" />
  <path d="M0 370 Q 180 300 360 350 T 800 320 L 800 450 L 0 450 Z" fill="rgba(0,0,0,0.22)" />
  <path d="M0 400 Q 240 340 480 385 T 800 365 L 800 450 L 0 450 Z" fill="rgba(0,0,0,0.18)" />
  <rect x="48" y="48" width="210" height="36" rx="18" fill="rgba(255,255,255,0.18)" />
  <text x="153" y="72" text-anchor="middle" fill="#ffffff" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16" font-weight="600" letter-spacing="1">${esc(opts.badge.toUpperCase())}</text>
  <text x="48" y="245" fill="#ffffff" font-family="ui-sans-serif, system-ui, sans-serif" font-size="44" font-weight="800">${esc(opts.title)}</text>
  <text x="48" y="292" fill="rgba(255,255,255,0.9)" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="500">${esc(opts.subtitle)}</text>
  <rect x="48" y="320" width="90" height="5" rx="2.5" fill="${opts.accent}" />
  <text x="48" y="410" fill="rgba(255,255,255,0.75)" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16" font-weight="600">EventWisata · Bali</text>
</svg>`;
  return Buffer.from(svg, "utf8").toString("base64");
}

async function main() {
  const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(s.users)) as { n: number }[];
  if (n > 0 && !process.argv.includes("--force")) {
    console.log("Database sudah berisi data. Jalankan dengan --force untuk menimpa.");
    return;
  }
  await db.execute(
    sql`truncate password_reset_tokens, uploaded_images, registrations, event_schedules, events, locations, categories, users restart identity cascade`,
  );

  const pw = await bcrypt.hash("password123", 10);
  const [admin, org1, org2, v1, v2] = await db
    .insert(s.users)
    .values([
      { name: "Admin Pariwisata", email: "admin@demo.id", passwordHash: pw, role: "admin" },
      { name: "Dinas Pariwisata Gianyar", email: "penyelenggara@demo.id", passwordHash: pw, role: "organizer", phone: "081234567890" },
      { name: "Sanggar Seni Ubud", email: "sanggar@demo.id", passwordHash: pw, role: "organizer" },
      { name: "Made Wisatawan", email: "wisatawan@demo.id", passwordHash: pw, role: "visitor", phone: "081111222333" },
      { name: "Sarah Visitor", email: "sarah@demo.id", passwordHash: pw, role: "visitor" },
    ])
    .returning();

  const cats = await db
    .insert(s.categories)
    .values([
      { name: "Festival Budaya", slug: "festival-budaya" },
      { name: "Konser Musik", slug: "konser-musik" },
      { name: "Pameran", slug: "pameran" },
      { name: "Upacara Adat", slug: "upacara-adat" },
      { name: "Kuliner", slug: "kuliner" },
    ])
    .returning();
  const [budaya, musik, pameran, adat, kuliner] = cats;

  const [ubud, sanur, gwk, kuta] = await db
    .insert(s.locations)
    .values([
      { name: "Puri Saren Agung Ubud", address: "Jl. Raya Ubud", province: "Bali", city: "Kabupaten Gianyar", latitude: -8.5069, longitude: 115.2625, mapUrl: "https://maps.google.com/?q=Puri+Saren+Ubud" },
      { name: "Pantai Sanur", address: "Jl. Danau Tamblingan", province: "Bali", city: "Kota Denpasar", latitude: -8.675, longitude: 115.264, mapUrl: "https://maps.google.com/?q=Pantai+Sanur" },
      { name: "Garuda Wisnu Kencana", address: "Ungasan", province: "Bali", city: "Kabupaten Badung", latitude: -8.8104, longitude: 115.1676, mapUrl: "https://maps.google.com/?q=GWK+Bali" },
      { name: "Beachwalk Kuta", address: "Jl. Pantai Kuta", province: "Bali", city: "Kabupaten Badung", latitude: -8.7167, longitude: 115.169, mapUrl: "https://maps.google.com/?q=Beachwalk+Kuta" },
    ])
    .returning();

  const imgs = await db
    .insert(s.uploadedImages)
    .values([
      {
        mimeType: "image/svg+xml",
        data: makePosterSvg({ title: "Festival Tari Barong", subtitle: "Puri Saren Agung Ubud · Gianyar", badge: "Festival Budaya", from: "#7c2d12", to: "#ea580c", accent: "#fcd34d" }),
      },
      {
        mimeType: "image/svg+xml",
        data: makePosterSvg({ title: "Sanur Sunset Jazz", subtitle: "Pantai Sanur · Denpasar", badge: "Konser Musik", from: "#1e3a8a", to: "#0f766e", accent: "#fb923c" }),
      },
      {
        mimeType: "image/svg+xml",
        data: makePosterSvg({ title: "Lukisan Kamasan", subtitle: "Garuda Wisnu Kencana · Badung", badge: "Pameran Seni", from: "#312e81", to: "#7e22ce", accent: "#fde047" }),
      },
      {
        mimeType: "image/svg+xml",
        data: makePosterSvg({ title: "Bali Street Food", subtitle: "Beachwalk Kuta · Badung", badge: "Kuliner", from: "#065f46", to: "#0d9488", accent: "#fbbf24" }),
      },
      {
        mimeType: "image/svg+xml",
        data: makePosterSvg({ title: "Upacara Melasti", subtitle: "Pantai Sanur · Denpasar", badge: "Upacara Adat", from: "#134e4a", to: "#0369a1", accent: "#facc15" }),
      },
      {
        mimeType: "image/svg+xml",
        data: makePosterSvg({ title: "Workshop Gamelan", subtitle: "Puri Saren Agung Ubud · Gianyar", badge: "Workshop", from: "#4c1d95", to: "#be123c", accent: "#fde68a" }),
      },
    ])
    .returning({ id: s.uploadedImages.id });

  const evs = await db
    .insert(s.events)
    .values([
      {
        slug: "festival-tari-barong-ubud-a1", title: "Festival Tari Barong Ubud", organizerId: org1.id,
        imageUrl: `/api/images/${imgs[0].id}`,
        description: "Pertunjukan tari Barong dan Kecak kolaborasi sepuluh sanggar se-Gianyar di halaman puri. Cocok untuk wisatawan yang ingin mengenal seni pertunjukan Bali secara langsung.",
        categoryId: budaya.id, locationId: ubud.id, startAt: day(7, "18:00"), endAt: day(7, "21:00"),
        price: 75000, capacity: 200, status: "published", featured: true, organizerName: "Dinas Pariwisata Gianyar", organizerContact: "penyelenggara@demo.id",
      },
      {
        slug: "sanur-sunset-jazz-b2", title: "Sanur Sunset Jazz", organizerId: org2.id,
        imageUrl: `/api/images/${imgs[1].id}`,
        description: "Konser jazz di tepi pantai Sanur saat matahari terbenam bersama musisi lokal dan tamu dari Jakarta. Bawa tikar dan nikmati suasananya.",
        categoryId: musik.id, locationId: sanur.id, startAt: day(14, "16:30"), endAt: day(14, "21:00"),
        price: 150000, capacity: 120, status: "published", featured: true, organizerName: "Sanggar Seni Ubud", organizerContact: "sanggar@demo.id",
      },
      {
        slug: "pameran-lukisan-tradisional-c3", title: "Pameran Lukisan Tradisional Kamasan", organizerId: org1.id,
        imageUrl: `/api/images/${imgs[2].id}`,
        description: "Pameran lukisan wayang gaya Kamasan karya perupa muda dan maestro dari Klungkung. Masuk gratis, tersedia workshop singkat.",
        categoryId: pameran.id, locationId: gwk.id, startAt: day(3, "10:00"), endAt: day(10, "17:00"),
        price: 0, capacity: 300, status: "published", featured: false, organizerName: "Dinas Pariwisata Gianyar", organizerContact: "penyelenggara@demo.id",
      },
      {
        slug: "bali-street-food-night-d4", title: "Bali Street Food Night", organizerId: org2.id,
        imageUrl: `/api/images/${imgs[3].id}`,
        description: "Pasar malam kuliner dengan lebih dari 40 tenant: babi guling, lawar, sate lilit, hingga jajanan pasar tradisional.",
        categoryId: kuliner.id, locationId: kuta.id, startAt: day(21, "17:00"), endAt: day(21, "23:00"),
        price: 25000, capacity: 500, status: "published", featured: true, organizerName: "Sanggar Seni Ubud", organizerContact: "sanggar@demo.id",
      },
      {
        slug: "upacara-melasti-sanur-e5", title: "Upacara Melasti & Pawai Ogoh-ogoh", organizerId: org1.id,
        imageUrl: `/api/images/${imgs[4].id}`,
        description: "Wisatawan dapat menyaksikan prosesi Melasti dan pawai ogoh-ogoh menjelang Nyepi. Kuota terbatas untuk area penonton khusus tamu.",
        categoryId: adat.id, locationId: sanur.id, startAt: day(35, "08:00"), endAt: day(35, "13:00"),
        price: 0, capacity: 5, status: "published", featured: false, organizerName: "Dinas Pariwisata Gianyar", organizerContact: "penyelenggara@demo.id",
      },
      {
        slug: "workshop-gamelan-draf-f6", title: "Workshop Gamelan untuk Pemula (Draf)", organizerId: org2.id,
        imageUrl: `/api/images/${imgs[5].id}`,
        description: "Kelas dasar memainkan gamelan Bali bersama pelatih sanggar. Masih dalam tahap persiapan.",
        categoryId: budaya.id, locationId: ubud.id, startAt: day(40, "09:00"), endAt: day(40, "12:00"),
        price: 100000, capacity: 30, status: "draft", featured: false, organizerName: "Sanggar Seni Ubud", organizerContact: "sanggar@demo.id",
      },
    ])
    .returning();

  await db.insert(s.eventSchedules).values([
    { eventId: evs[0].id, startAt: day(7, "18:00"), endAt: day(7, "18:30"), title: "Pembukaan & sambutan", note: "Tamu undangan menempati area depan" },
    { eventId: evs[0].id, startAt: day(7, "18:30"), endAt: day(7, "19:30"), title: "Tari Barong", note: "Sanggar Dewi Sri" },
    { eventId: evs[0].id, startAt: day(7, "19:30"), endAt: day(7, "21:00"), title: "Tari Kecak kolosal", note: null },
    { eventId: evs[1].id, startAt: day(14, "16:30"), endAt: day(14, "17:30"), title: "Band pembuka", note: null },
    { eventId: evs[1].id, startAt: day(14, "17:30"), endAt: day(14, "21:00"), title: "Penampil utama", note: "Sunset sekitar pukul 18:00" },
  ]);

  await db.insert(s.registrations).values([
    { eventId: evs[0].id, userId: v1.id, tickets: 2, unitPrice: 75000, status: "checked_in", code: "EVT-A1B2C3", checkedInAt: day(0, "18:05") },
    { eventId: evs[0].id, userId: v2.id, tickets: 1, unitPrice: 75000, status: "pending", code: "EVT-D4E5F6" },
    { eventId: evs[2].id, userId: v1.id, tickets: 1, unitPrice: 0, status: "confirmed", code: "EVT-0A1B2C" },
    { eventId: evs[4].id, userId: v2.id, tickets: 4, unitPrice: 0, status: "confirmed", code: "EVT-9Z8Y7X" },
  ]);

  console.log("Seed selesai. 6 poster contoh tersimpan di tabel uploaded_images.");
  console.log("Akun demo (password: password123):");
  console.log("  admin@demo.id | penyelenggara@demo.id | sanggar@demo.id | wisatawan@demo.id | sarah@demo.id");
  void admin;
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
