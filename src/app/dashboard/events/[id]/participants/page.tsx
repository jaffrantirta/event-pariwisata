import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getEventById, listParticipants } from "@/lib/queries";
import { expireOverduePayments } from "@/lib/payments";
import { checkInByCodeAction, setRegistrationStatusAction } from "@/lib/actions";
import { fmtDateTime, paymentStatusLabel, regStatusBadge, rupiah, statusLabel } from "@/lib/format";
import { ActionForm } from "@/components/ActionForm";
import { EventTabs } from "@/components/EventTabs";

const FILTERS = [
  { key: "all", label: "Semua" },
  { key: "confirmed", label: "Terdaftar" },
  { key: "checked_in", label: "Check-in" },
  { key: "pending", label: "Menunggu" },
  { key: "cancelled", label: "Dibatalkan" },
] as const;

export default async function ParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; status?: string }>;
}) {
  const user = await requireStaff();
  const id = Number((await params).id);
  const { error, status: statusFilter = "all" } = await searchParams;
  if (!Number.isInteger(id)) notFound();
  await expireOverduePayments();
  const event = await getEventById(id);
  if (!event) notFound();
  if (user.role !== "admin" && event.organizerId !== user.id) redirect("/dashboard/events");

  const rows = await listParticipants(id);
  const sum = (s: string) => rows.filter((r) => r.status === s).reduce((a, r) => a + r.tickets, 0);
  const activeFilter = FILTERS.some((f) => f.key === statusFilter) ? statusFilter : "all";
  const filteredRows = activeFilter === "all" ? rows : rows.filter((r) => r.status === activeFilter);

  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">{event.title}</h1>
      <EventTabs id={id} active="participants" />
      {error === "kuota" && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Tidak bisa dipulihkan: kuota event sudah penuh untuk jumlah tiket pendaftaran ini.
        </p>
      )}
      {error === "hadir" && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Tidak bisa dibatalkan: peserta ini sudah check-in. Batalkan check-in-nya lebih dulu.
        </p>
      )}

      {/* Panel Check-in cepat menggunakan scanner barcode atau ketik kode tiket */}
      <section className="card mb-4 p-4">
        <h2 className="text-sm font-semibold text-slate-800">Check-in Cepat (Scan / Input Barcode Tiket)</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Arahkan barcode scanner ke E-Tiket wisatawan atau ketik kode tiket secara manual untuk mengubah status dari Terdaftar menjadi Check-in.{" "}
          <Link href={`/dashboard/events/${id}/scan`} className="font-medium text-brand-700 underline">Scan dengan kamera</Link>
        </p>
        <ActionForm
          action={checkInByCodeAction.bind(null, id)}
          submitLabel="Check-in"
          resetOnSuccess
          className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start"
        >
          <input
            name="code"
            className="input font-mono uppercase sm:w-80"
            placeholder="Scan barcode atau ketik kode, mis. EVT-A1B2C3"
            autoComplete="off"
            required
          />
        </ActionForm>
      </section>

      <div className="mb-3 flex flex-wrap items-center gap-2.5 text-sm">
        <span className="card px-3 py-2">Kuota: <b>{event.booked}/{event.capacity}</b></span>
        <span className="card px-3 py-2 text-sky-800">Terdaftar: <b>{sum("confirmed")}</b></span>
        <span className="card px-3 py-2 text-emerald-800">Check-in: <b>{sum("checked_in")}</b></span>
        <span className="card px-3 py-2 text-amber-800">Menunggu: <b>{sum("pending")}</b></span>
        <span className="card px-3 py-2 text-slate-600">Dibatalkan: <b>{sum("cancelled")}</b></span>
        <Link href={`/dashboard/events/${id}/participants/export`} className="btn-outline ml-auto" prefetch={false}>
          ⬇ Unduh CSV
        </Link>
      </div>

      {/* Filter tab status */}
      <div className="mb-3 flex flex-wrap gap-1.5 text-xs">
        {FILTERS.map((f) => {
          const active = activeFilter === f.key;
          return (
            <Link
              key={f.key}
              href={f.key === "all" ? `/dashboard/events/${id}/participants` : `/dashboard/events/${id}/participants?status=${f.key}`}
              className={`rounded-full px-3 py-1.5 font-medium transition ${
                active ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">Peserta</th>
              <th className="th">Kontak</th>
              <th className="th">Tiket</th>
              <th className="th">Kode</th>
              <th className="th">Daftar</th>
              <th className="th">Status</th>
              <th className="th">Check-in</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={8} className="td py-10 text-center text-slate-500">
                  {activeFilter === "all" ? "Belum ada peserta terdaftar." : "Tidak ada peserta dengan status ini."}
                </td>
              </tr>
            )}
            {filteredRows.map((r) => (
              <tr key={r.id}>
                <td className="td">
                  <p className="font-medium">{r.name}</p>
                  {r.note && <p className="text-xs text-slate-500">“{r.note}”</p>}
                </td>
                <td className="td text-slate-600">
                  {r.email}
                  <br />
                  {r.phone}
                </td>
                <td className="td">{r.tickets}</td>
                <td className="td font-mono text-xs">{r.code}</td>
                <td className="td whitespace-nowrap text-slate-600">{fmtDateTime(r.createdAt)}</td>
                <td className="td">
                  <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${regStatusBadge[r.status]}`}>
                    {statusLabel[r.status]}
                  </span>
                  {r.paymentStatus && (
                    <p className="mt-1 whitespace-nowrap text-xs text-slate-500">Midtrans: {paymentStatusLabel[r.paymentStatus]}</p>
                  )}
                  {r.refundDue > 0 && (
                    <p className="mt-1 text-xs font-medium text-red-700">Perlu refund {rupiah(r.refundDue)}</p>
                  )}
                </td>
                <td className="td whitespace-nowrap text-xs text-slate-600">
                  {r.checkedInAt ? fmtDateTime(r.checkedInAt) : "—"}
                </td>
                <td className="td">
                  <div className="flex justify-end gap-1.5">
                    {r.status === "pending" && (
                      <>
                        <form action={setRegistrationStatusAction.bind(null, id, r.id, "confirmed")}>
                          <button className="btn !px-3 !py-1.5 text-xs">Konfirmasi</button>
                        </form>
                        <form action={setRegistrationStatusAction.bind(null, id, r.id, "cancelled")}>
                          <button className="btn-danger">Batalkan</button>
                        </form>
                      </>
                    )}
                    {r.status === "confirmed" && (
                      <>
                        <form action={setRegistrationStatusAction.bind(null, id, r.id, "checked_in")}>
                          <button className="btn !px-3 !py-1.5 text-xs">Check-in</button>
                        </form>
                        <Link href={`/my-registrations/${r.id}`} className="btn-outline !px-3 !py-1.5 text-xs" target="_blank">
                          Tiket
                        </Link>
                        <form action={setRegistrationStatusAction.bind(null, id, r.id, "cancelled")}>
                          <button className="btn-danger">Batalkan</button>
                        </form>
                      </>
                    )}
                    {r.status === "checked_in" && (
                      <>
                        <Link href={`/my-registrations/${r.id}`} className="btn-outline !px-3 !py-1.5 text-xs" target="_blank">
                          Tiket
                        </Link>
                        <form action={setRegistrationStatusAction.bind(null, id, r.id, "confirmed")}>
                          <button className="btn-outline !px-3 !py-1.5 text-xs">Batal Check-in</button>
                        </form>
                      </>
                    )}
                    {r.status === "cancelled" && (
                      <form action={setRegistrationStatusAction.bind(null, id, r.id, "pending")}>
                        <button className="btn-outline !px-3 !py-1.5 text-xs">Pulihkan</button>
                      </form>
                    )}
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
