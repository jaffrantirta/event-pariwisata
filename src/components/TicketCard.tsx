import Link from "next/link";
import { makeCode128Svg, makeQrSvg } from "@/lib/barcode";
import { fmtDateTime, fmtTime, regStatusBadge, rupiah, statusLabel } from "@/lib/format";

export type TicketData = {
  id: number;
  code: string;
  tickets: number;
  note: string | null;
  status: "pending" | "confirmed" | "checked_in" | "cancelled";
  checkedInAt: Date | null;
  eventTitle: string;
  eventSlug: string;
  eventImageUrl: string | null;
  startAt: Date;
  endAt: Date;
  price: number;
  categoryName: string | null;
  locationName: string | null;
  locationAddress: string | null;
  locationCity: string | null;
  holderName: string;
  holderEmail?: string | null;
  /** true = peserta masih harus membayar lewat Midtrans */
  awaitingPayment?: boolean;
};

export function TicketCard({
  ticket,
  full = false,
  actions,
}: {
  ticket: TicketData;
  full?: boolean;
  actions?: React.ReactNode;
}) {
  const activeBarcode = ticket.status === "confirmed" || ticket.status === "checked_in";
  const qrSvg = activeBarcode ? makeQrSvg(ticket.code) : null;
  const barSvg = activeBarcode ? makeCode128Svg(ticket.code) : null;
  const locationText = [ticket.locationName, ticket.locationAddress, ticket.locationCity].filter(Boolean).join(" · ");

  return (
    <article
      className={`card overflow-hidden print:break-inside-avoid print:shadow-none ${
        ticket.status === "cancelled" ? "opacity-80" : ""
      }`}
    >
      <div className="flex flex-col md:flex-row">
        {/* Bagian utama informasi tiket */}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-semibold text-brand-700">
                  E-Tiket
                </span>
                {ticket.categoryName && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                    {ticket.categoryName}
                  </span>
                )}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${regStatusBadge[ticket.status]}`}>
                {ticket.awaitingPayment ? "Menunggu Pembayaran" : statusLabel[ticket.status]}
              </span>
            </div>

            <div className="mt-3 flex gap-4">
              <div
                className={`${
                  full ? "h-24 w-36" : "h-20 w-28"
                } shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-brand-600 to-teal-400`}
              >
                {ticket.eventImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ticket.eventImageUrl}
                    alt={ticket.eventTitle}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/events/${ticket.eventSlug}`}
                  className={`${full ? "text-xl" : "text-lg"} block font-bold leading-snug hover:text-brand-700`}
                >
                  {ticket.eventTitle}
                </Link>
                <p className="mt-1 text-sm text-slate-600">
                  📅 {fmtDateTime(ticket.startAt)} – {fmtTime(ticket.endAt)} WITA
                </p>
                <p className="text-sm text-slate-600">📍 {locationText || "-"}</p>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-slate-500">Pemegang Tiket</dt>
                <dd className="font-semibold">{ticket.holderName}</dd>
                {full && ticket.holderEmail && (
                  <dd className="truncate text-xs text-slate-500">{ticket.holderEmail}</dd>
                )}
              </div>
              <div>
                <dt className="text-xs text-slate-500">Kode Tiket</dt>
                <dd className="font-mono font-semibold text-brand-700">{ticket.code}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Jumlah Tiket</dt>
                <dd className="font-semibold">{ticket.tickets} tiket</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Total Biaya</dt>
                <dd className="font-semibold">{rupiah(ticket.price * ticket.tickets)}</dd>
              </div>
            </dl>

            {ticket.note && (
              <p className="mt-2 text-xs text-slate-500">Catatan: “{ticket.note}”</p>
            )}

            {ticket.status === "checked_in" && ticket.checkedInAt && (
              <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                ✓ Sudah Check-in pada {fmtDateTime(ticket.checkedInAt)}
              </p>
            )}

            {ticket.status === "pending" && ticket.price > 0 && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {ticket.awaitingPayment
                  ? "Selesaikan pembayaran sebelum batas waktunya. Pendaftaran yang tidak dibayar dibatalkan otomatis."
                  : "Menunggu konfirmasi dari penyelenggara. Barcode akan aktif setelah berstatus Terdaftar."}
              </p>
            )}
          </div>

          {actions && <div className="no-print mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">{actions}</div>}
        </div>

        {/* Bagian kanan stub barcode */}
        <div className="flex flex-col items-center justify-center border-t-2 border-dashed border-slate-200 bg-slate-50/70 p-5 md:w-72 md:shrink-0 md:border-l-2 md:border-t-0">
          {activeBarcode && qrSvg && barSvg ? (
            <>
              <div
                className="flex h-28 w-28 items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 [&_svg]:h-full [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
                aria-label={`QR Code tiket ${ticket.code}`}
              />
              <div
                className="mt-3 w-full max-w-[230px] rounded-lg border border-slate-200 bg-white p-2 [&_svg]:h-auto [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: barSvg }}
                aria-label={`Barcode Code 128 tiket ${ticket.code}`}
              />
              <p className="mt-2 text-center text-[11px] text-slate-500">
                {ticket.status === "checked_in"
                  ? "Tiket sudah digunakan untuk check-in"
                  : "Tunjukkan QR / barcode ini saat check-in di lokasi"}
              </p>
            </>
          ) : ticket.status === "pending" ? (
            <div className="text-center">
              <p className="font-mono text-sm font-semibold text-slate-700">{ticket.code}</p>
              <p className="mt-2 rounded-lg bg-amber-100/70 px-3 py-2 text-xs text-amber-800">
                {ticket.awaitingPayment
                  ? "E-Tiket & barcode akan aktif setelah pembayaran diterima."
                  : "E-Tiket & barcode akan aktif setelah pendaftaran dikonfirmasi oleh penyelenggara."}
              </p>
            </div>
          ) : (
            <div className="text-center">
              <p className="font-mono text-sm text-slate-400 line-through">{ticket.code}</p>
              <p className="mt-2 rounded-lg bg-slate-200/70 px-3 py-2 text-xs font-medium text-slate-600">
                Pendaftaran Dibatalkan
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
