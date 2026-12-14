import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { listMyRegistrations } from "@/lib/queries";
import { cancelMyRegistrationAction } from "@/lib/actions";
import { fmtDateTime, rupiah, statusLabel } from "@/lib/format";
import { ConfirmButton } from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Pendaftaran Saya" };
export const dynamic = "force-dynamic";

const badge = { pending: "bg-amber-100 text-amber-800", confirmed: "bg-emerald-100 text-emerald-800", cancelled: "bg-slate-100 text-slate-500" } as const;

export default async function MyRegistrations() {
  const user = await requireRole("visitor");
  const rows = await listMyRegistrations(user.id);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold">Pendaftaran Saya</h1>
      {rows.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-slate-500">
          Kamu belum mendaftar ke event apa pun. <Link href="/events" className="font-medium text-brand-700 underline">Jelajahi event</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/events/${r.eventSlug}`} className="font-semibold hover:text-brand-700">{r.eventTitle}</Link>
                <p className="text-sm text-slate-600">{fmtDateTime(r.startAt)} · {r.locationName ?? "-"}</p>
                <p className="text-sm text-slate-500">
                  Kode <span className="font-mono">{r.code}</span> · {r.tickets} tiket · {rupiah(r.price * r.tickets)}
                </p>
                {r.status === "pending" && r.price > 0 && <p className="mt-1 text-xs text-amber-700">Menunggu konfirmasi/pembayaran dari penyelenggara.</p>}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${badge[r.status]}`}>{statusLabel[r.status as keyof typeof statusLabel] ?? "Dibatalkan"}</span>
              {r.status !== "cancelled" && (
                <form action={cancelMyRegistrationAction.bind(null, r.id)}>
                  <ConfirmButton message="Batalkan pendaftaran ini?">Batalkan</ConfirmButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
