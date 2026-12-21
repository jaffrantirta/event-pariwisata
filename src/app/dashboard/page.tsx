import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getDashboardStats, listManagedEvents } from "@/lib/queries";
import { fmtDateShort, nowWita, rupiahTotal } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export default async function DashboardHome() {
  const user = await requireStaff();
  const [s, events] = await Promise.all([getDashboardStats(user), listManagedEvents(user)]);
  const upcoming = events.filter((e) => e.endAt >= nowWita() && e.status === "published").reverse().slice(0, 5);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard {user.role === "admin" ? "Administrator" : "Penyelenggara"}</h1>
        <Link href="/dashboard/events/new" className="btn">+ Buat Event</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total event" value={s.events.total} sub={`${s.events.published} terbit · ${s.events.draft} draf`} />
        <Stat label="Event mendatang" value={s.events.upcoming} />
        <Stat label="Peserta (tiket aktif)" value={s.regs.tickets} sub={`${s.regs.registrations} pendaftaran · ${s.regs.checkedIn} check-in`} />
        <Stat label="Tiket sudah check-in" value={s.regs.checkedIn} />
        <Stat label="Menunggu konfirmasi" value={s.regs.pending} />
        <Stat label="Pendapatan aktif" value={rupiahTotal(s.regs.revenue)} />
        {s.userCount !== null && <Stat label="Pengguna terdaftar" value={s.userCount} />}
      </div>
      <section className="card">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold">Event mendatang</h2>
        {upcoming.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">Belum ada event terbit yang akan datang.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {upcoming.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <Link href={`/dashboard/events/${e.id}`} className="font-medium hover:text-brand-700">{e.title}</Link>
                  <p className="text-slate-500">{fmtDateShort(e.startAt)} · {e.locationName}</p>
                </div>
                <span className="text-slate-600">{e.booked}/{e.capacity}</span>
                <Link href={`/dashboard/events/${e.id}/participants`} className="btn-outline !px-3 !py-1.5 text-xs">Peserta</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
