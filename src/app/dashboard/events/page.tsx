import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { listManagedEvents } from "@/lib/queries";
import { deleteEventAction, toggleFeaturedAction } from "@/lib/actions";
import { fmtDateShort, rupiah, statusLabel } from "@/lib/format";
import { ConfirmButton } from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Kelola Event" };

const badge = { draft: "bg-slate-100 text-slate-600", published: "bg-emerald-100 text-emerald-800", cancelled: "bg-red-100 text-red-700" } as const;

export default async function ManageEvents() {
  const user = await requireStaff();
  const events = await listManagedEvents(user);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kelola Event</h1>
        <Link href="/dashboard/events/new" className="btn">+ Buat Event</Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr><th className="th">Event</th><th className="th">Tanggal</th><th className="th">Harga</th><th className="th">Peserta</th><th className="th">Status</th><th className="th" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.length === 0 && <tr><td colSpan={6} className="td py-10 text-center text-slate-500">Belum ada event. Mulai dengan membuat event baru.</td></tr>}
            {events.map((e) => (
              <tr key={e.id}>
                <td className="td">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-brand-600 to-teal-400">
                      {e.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.imageUrl} alt={e.title} className="h-full w-full object-cover" loading="lazy" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/dashboard/events/${e.id}`} className="font-medium hover:text-brand-700">{e.title}</Link>
                      {e.featured && <span className="ml-1 text-amber-500" title="Unggulan">★</span>}
                      <p className="text-xs text-slate-500">{e.categoryName} · {e.locationName}</p>
                    </div>
                  </div>
                </td>
                <td className="td whitespace-nowrap">{fmtDateShort(e.startAt)}</td>
                <td className="td whitespace-nowrap">{rupiah(e.price)}</td>
                <td className="td whitespace-nowrap">{e.booked}/{e.capacity}</td>
                <td className="td"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[e.status]}`}>{statusLabel[e.status]}</span></td>
                <td className="td">
                  <div className="flex justify-end gap-1.5">
                    {user.role === "admin" && (
                      <form action={toggleFeaturedAction.bind(null, e.id)}><button className="btn-outline !px-3 !py-1.5 text-xs">{e.featured ? "Hapus unggulan" : "Jadikan unggulan"}</button></form>
                    )}
                    <Link href={`/dashboard/events/${e.id}/participants`} className="btn-outline !px-3 !py-1.5 text-xs">Peserta</Link>
                    <form action={deleteEventAction.bind(null, e.id)}><ConfirmButton message={`Hapus "${e.title}" beserta semua pendaftarannya?`}>Hapus</ConfirmButton></form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
