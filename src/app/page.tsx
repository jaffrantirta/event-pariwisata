import Link from "next/link";
import { EventCard } from "@/components/EventCard";
import { listCategories, listFeaturedEvents, listPublicEvents } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [featured, upcoming, cats] = await Promise.all([
    listFeaturedEvents(),
    listPublicEvents({ upcomingOnly: true }, 6),
    listCategories(),
  ]);
  return (
    <>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-teal-500 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">Temukan event pariwisata terbaik di sekitarmu</h1>
          <p className="mt-4 max-w-xl text-teal-50">Festival budaya, konser musik, pameran, dan upacara adat — cari, lihat jadwal, lalu daftar langsung secara online.</p>
          <form action="/events" className="mt-8 flex max-w-xl gap-2">
            <input name="q" placeholder="Cari event, lokasi, atau kata kunci…" className="input !border-transparent text-slate-900" />
            <button className="btn !bg-amber-400 !text-amber-950 hover:!bg-amber-300">Cari</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {cats.map((c) => (
              <Link key={c.id} href={`/events?category=${c.id}`} className="rounded-full bg-white/15 px-3 py-1 text-sm hover:bg-white/25">
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <h2 className="mb-4 text-xl font-bold">★ Event Unggulan</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((e) => <EventCard key={e.id} e={e} />)}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-bold">Event Mendatang</h2>
          <Link href="/events" className="text-sm font-medium text-brand-700 hover:underline">Lihat semua →</Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="card p-8 text-center text-slate-500">Belum ada event mendatang.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => <EventCard key={e.id} e={e} />)}
          </div>
        )}
      </section>
    </>
  );
}
