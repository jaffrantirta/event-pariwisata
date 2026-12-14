import Link from "next/link";
import type { EventRow } from "@/lib/queries";
import { fmtDateShort, fmtTime, rupiah } from "@/lib/format";

export function EventCard({ e }: { e: EventRow }) {
  const left = e.capacity - e.booked;
  return (
    <Link href={`/events/${e.slug}`} className="card group flex flex-col overflow-hidden transition hover:shadow-md">
      <div className="relative h-40 bg-gradient-to-br from-brand-600 to-teal-400">
        {e.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.imageUrl} alt={e.title} className="h-full w-full object-cover" loading="lazy" />
        )}
        {e.categoryName && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-brand-700">{e.categoryName}</span>
        )}
        {e.featured && <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-semibold text-amber-950">★ Unggulan</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="line-clamp-2 font-semibold group-hover:text-brand-700">{e.title}</h3>
        <p className="text-sm text-slate-600">📅 {fmtDateShort(e.startAt)} · {fmtTime(e.startAt)} WITA</p>
        <p className="text-sm text-slate-600">📍 {e.locationName ?? "-"}{e.locationCity ? `, ${e.locationCity}` : ""}</p>
        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="font-semibold text-brand-700">{rupiah(e.price)}</span>
          <span className={left <= 0 ? "text-red-600" : "text-slate-500"}>{left <= 0 ? "Penuh" : `${left} kuota tersisa`}</span>
        </div>
      </div>
    </Link>
  );
}
