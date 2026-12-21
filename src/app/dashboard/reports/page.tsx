import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getEventReport } from "@/lib/queries";
import { expireOverduePayments } from "@/lib/payments";
import { fmtDateShort, rupiahTotal, statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Laporan" };

export default async function ReportsPage() {
  const user = await requireStaff();
  await expireOverduePayments();
  const rows = await getEventReport(user);
  const tot = rows.reduce(
    (a, r) => ({
      confirmed: a.confirmed + r.confirmed,
      checkedIn: a.checkedIn + r.checkedIn,
      pending: a.pending + r.pending,
      cancelled: a.cancelled + r.cancelled,
      revenue: a.revenue + r.revenue,
    }),
    { confirmed: 0, checkedIn: 0, pending: 0, cancelled: 0, revenue: 0 },
  );
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Laporan Kegiatan</h1>
        <Link href="/dashboard/reports/export" className="btn-outline" prefetch={false}>⬇ Unduh CSV</Link>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Tiket terdaftar", tot.confirmed],
          ["Sudah check-in", tot.checkedIn],
          ["Menunggu konfirmasi", tot.pending],
          ["Tiket dibatalkan", tot.cancelled],
          ["Pendapatan", rupiahTotal(tot.revenue)],
        ].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="text-sm text-slate-500">{l}</p>
            <p className="text-xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">Event</th>
              <th className="th">Tanggal</th>
              <th className="th">Status</th>
              <th className="th">Terisi</th>
              <th className="th">Terdaftar</th>
              <th className="th">Check-in</th>
              <th className="th">Menunggu</th>
              <th className="th">Batal</th>
              <th className="th">Pendapatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="td py-10 text-center text-slate-500">Belum ada data.</td>
              </tr>
            )}
            {rows.map((r) => {
              const activeTickets = r.confirmed + r.checkedIn;
              const pct = Math.round(((activeTickets + r.pending) / r.capacity) * 100);
              return (
                <tr key={r.id}>
                  <td className="td">
                    <Link href={`/dashboard/events/${r.id}/participants`} className="font-medium hover:text-brand-700">
                      {r.title}
                    </Link>
                    <p className="text-xs text-slate-500">{r.categoryName} · {r.locationName}</p>
                  </td>
                  <td className="td whitespace-nowrap">{fmtDateShort(r.startAt)}</td>
                  <td className="td">{statusLabel[r.status]}</td>
                  <td className="td whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded bg-slate-100">
                        <div className="h-full bg-brand-600" style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                      {pct}%
                    </div>
                  </td>
                  <td className="td">{r.confirmed}</td>
                  <td className="td font-medium text-emerald-700">{r.checkedIn}</td>
                  <td className="td">{r.pending}</td>
                  <td className="td">{r.cancelled}</td>
                  <td className="td whitespace-nowrap">{rupiahTotal(r.revenue)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
