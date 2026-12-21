import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { listMyRegistrations } from "@/lib/queries";
import { cancelMyRegistrationAction } from "@/lib/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { TicketCard } from "@/components/TicketCard";

export const metadata: Metadata = { title: "Pendaftaran & E-Tiket Saya" };
export const dynamic = "force-dynamic";

export default async function MyRegistrations() {
  const user = await requireRole("visitor");
  const rows = await listMyRegistrations(user.id);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pendaftaran &amp; E-Tiket Saya</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tunjukkan QR Code atau barcode tiket Anda saat check-in di lokasi event.
          </p>
        </div>
        <Link href="/events" className="btn-outline">
          Jelajahi event lain
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-slate-500">
          Kamu belum mendaftar ke event apa pun.{" "}
          <Link href="/events" className="font-medium text-brand-700 underline">
            Jelajahi event
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {rows.map((r) => (
            <TicketCard
              key={r.id}
              ticket={{
                id: r.id,
                code: r.code,
                tickets: r.tickets,
                note: r.note,
                status: r.status,
                checkedInAt: r.checkedInAt,
                eventTitle: r.eventTitle,
                eventSlug: r.eventSlug,
                eventImageUrl: r.eventImageUrl,
                startAt: r.startAt,
                endAt: r.endAt,
                price: r.price,
                categoryName: r.categoryName,
                locationName: r.locationName,
                locationAddress: r.locationAddress,
                locationCity: r.locationCity,
                holderName: user.name,
              }}
              actions={
                <>
                  {r.status !== "cancelled" && (
                    <Link href={`/my-registrations/${r.id}`} className="btn !px-3.5 !py-1.5 text-xs">
                      Lihat / Cetak E-Tiket
                    </Link>
                  )}
                  <Link href={`/events/${r.eventSlug}`} className="btn-outline !px-3.5 !py-1.5 text-xs">
                    Detail Event
                  </Link>
                  {(r.status === "pending" || r.status === "confirmed") && (
                    <form action={cancelMyRegistrationAction.bind(null, r.id)} className="ml-auto">
                      <ConfirmButton message="Batalkan pendaftaran ini?">Batalkan</ConfirmButton>
                    </form>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
