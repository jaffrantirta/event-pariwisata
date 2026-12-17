import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getEventById, listParticipants } from "@/lib/queries";
import { setRegistrationStatusAction } from "@/lib/actions";
import { fmtDateTime, statusLabel } from "@/lib/format";
import { EventTabs } from "@/components/EventTabs";

const badge = { pending: "bg-amber-100 text-amber-800", confirmed: "bg-emerald-100 text-emerald-800", cancelled: "bg-slate-100 text-slate-500" } as const;

export default async function ParticipantsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const user = await requireStaff();
  const id = Number((await params).id);
  const { error } = await searchParams;
  if (!Number.isInteger(id)) notFound();
  const event = await getEventById(id);
  if (!event) notFound();
  if (user.role !== "admin" && event.organizerId !== user.id) redirect("/dashboard/events");
  const rows = await listParticipants(id);
  const sum = (s: string) => rows.filter((r) => r.status === s).reduce((a, r) => a + r.tickets, 0);
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">{event.title}</h1>
      <EventTabs id={id} active="participants" />
      {error === "kuota" && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Tidak bisa dipulihkan: kuota event sudah penuh untuk jumlah tiket pendaftaran ini.</p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="card px-3 py-2">Kuota: <b>{event.booked}/{event.capacity}</b></span>
        <span className="card px-3 py-2">Terkonfirmasi: <b>{sum("confirmed")}</b></span>
        <span className="card px-3 py-2">Menunggu: <b>{sum("pending")}</b></span>
        <span className="card px-3 py-2">Dibatalkan: <b>{sum("cancelled")}</b></span>
        <Link href={`/dashboard/events/${id}/participants/export`} className="btn-outline ml-auto" prefetch={false}>⬇ Unduh CSV</Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr><th className="th">Peserta</th><th className="th">Kontak</th><th className="th">Tiket</th><th className="th">Kode</th><th className="th">Daftar</th><th className="th">Status</th><th className="th" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={7} className="td py-10 text-center text-slate-500">Belum ada peserta terdaftar.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="td"><p className="font-medium">{r.name}</p>{r.note && <p className="text-xs text-slate-500">“{r.note}”</p>}</td>
                <td className="td text-slate-600">{r.email}<br />{r.phone}</td>
                <td className="td">{r.tickets}</td>
                <td className="td font-mono text-xs">{r.code}</td>
                <td className="td whitespace-nowrap text-slate-600">{fmtDateTime(r.createdAt)}</td>
                <td className="td"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[r.status]}`}>{statusLabel[r.status]}</span></td>
                <td className="td">
                  <div className="flex justify-end gap-1.5">
                    {r.status === "pending" && <form action={setRegistrationStatusAction.bind(null, id, r.id, "confirmed")}><button className="btn !px-3 !py-1.5 text-xs">Konfirmasi</button></form>}
                    {r.status !== "cancelled" && <form action={setRegistrationStatusAction.bind(null, id, r.id, "cancelled")}><button className="btn-danger">Batalkan</button></form>}
                    {r.status === "cancelled" && <form action={setRegistrationStatusAction.bind(null, id, r.id, "pending")}><button className="btn-outline !px-3 !py-1.5 text-xs">Pulihkan</button></form>}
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
