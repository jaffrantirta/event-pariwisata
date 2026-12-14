import Link from "next/link";
import type { Metadata } from "next";
import { EventCard } from "@/components/EventCard";
import { listCategories, listLocations, listPublicEvents } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jelajahi Event" };

type SP = { q?: string; category?: string; location?: string; from?: string; to?: string; past?: string };

export default async function EventsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [cats, locs, items] = await Promise.all([
    listCategories(),
    listLocations(),
    listPublicEvents({ ...sp, upcomingOnly: sp.past !== "1" }),
  ]);
  const filtered = Object.values({ ...sp, past: undefined }).some(Boolean);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">Jelajahi Event</h1>
      <form className="card mt-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input name="q" defaultValue={sp.q} placeholder="Nama / kata kunci" className="input lg:col-span-2" />
        <select name="category" defaultValue={sp.category ?? ""} className="input">
          <option value="">Semua kategori</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="location" defaultValue={sp.location ?? ""} className="input">
          <option value="">Semua lokasi</option>
          {locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <input type="date" name="from" defaultValue={sp.from} className="input" aria-label="Dari tanggal" />
        <input type="date" name="to" defaultValue={sp.to} className="input" aria-label="Sampai tanggal" />
        <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2 lg:col-span-4">
          <input type="checkbox" name="past" value="1" defaultChecked={sp.past === "1"} /> Tampilkan juga event yang sudah lewat
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <button className="btn flex-1">Terapkan</button>
          {filtered && <Link href="/events" className="btn-outline">Reset</Link>}
        </div>
      </form>

      <p className="mt-6 text-sm text-slate-500">{items.length} event ditemukan</p>
      {items.length === 0 ? (
        <p className="card mt-3 p-10 text-center text-slate-500">Tidak ada event yang cocok. Coba ubah filter pencarian.</p>
      ) : (
        <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((e) => <EventCard key={e.id} e={e} />)}
        </div>
      )}
    </div>
  );
}
