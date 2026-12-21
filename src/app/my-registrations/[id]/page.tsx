import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getRegistrationTicketById } from "@/lib/queries";
import { payRegistrationAction } from "@/lib/actions";
import { isAwaitingPayment } from "@/lib/midtrans";
import { expireOverduePayments } from "@/lib/payments";
import { ActionForm } from "@/components/ActionForm";
import { PaymentRefresh } from "@/components/PaymentRefresh";
import { PrintTicketButton } from "@/components/PrintTicketButton";
import { TicketCard } from "@/components/TicketCard";

export const metadata: Metadata = { title: "E-Tiket Event" };
export const dynamic = "force-dynamic";

export default async function TicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ order_id?: string }>;
}) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  await expireOverduePayments();
  const ticket = await getRegistrationTicketById(id);
  if (!ticket) notFound();

  const isOwner = user.id === ticket.userId;
  const isStaffAllowed = user.role === "admin" || user.id === ticket.organizerId;
  if (!isOwner && !isStaffAllowed) notFound();

  const awaitingPayment = isAwaitingPayment(ticket);
  // Midtrans menambahkan order_id saat mengembalikan pembeli ke sini. Status lunas tetap hanya dari webhook.
  const backFromPayment = Boolean((await searchParams).order_id) && awaitingPayment;

  const backHref = isOwner ? "/my-registrations" : `/dashboard/events/${ticket.eventId}/participants`;
  const backLabel = isOwner ? "← Kembali ke Pendaftaran Saya" : "← Kembali ke Daftar Peserta";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="text-sm font-medium text-slate-600 hover:text-brand-700">
          {backLabel}
        </Link>
        <div className="flex gap-2">
          <Link href={`/events/${ticket.eventSlug}`} className="btn-outline">
            Lihat Event
          </Link>
          <PrintTicketButton />
        </div>
      </div>

      {backFromPayment && (
        <div role="status" className="no-print mb-4 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-800">
          Menunggu kabar pembayaran dari Midtrans. Jika sudah membayar, tiket aktif otomatis di halaman ini.
          <PaymentRefresh />
        </div>
      )}

      <TicketCard
        full
        actions={
          isOwner && awaitingPayment ? (
            <ActionForm action={payRegistrationAction.bind(null, ticket.id)} submitLabel="Bayar Sekarang" className="space-y-2">
              {null}
            </ActionForm>
          ) : undefined
        }
        ticket={{
          id: ticket.id,
          code: ticket.code,
          tickets: ticket.tickets,
          note: ticket.note,
          status: ticket.status,
          checkedInAt: ticket.checkedInAt,
          eventTitle: ticket.eventTitle,
          eventSlug: ticket.eventSlug,
          eventImageUrl: ticket.eventImageUrl,
          startAt: ticket.startAt,
          endAt: ticket.endAt,
          price: ticket.price,
          categoryName: ticket.categoryName,
          locationName: ticket.locationName,
          locationAddress: ticket.locationAddress,
          locationCity: ticket.locationCity,
          holderName: ticket.userName,
          holderEmail: ticket.userEmail,
          awaitingPayment,
        }}
      />

      <p className="mt-4 text-center text-xs text-slate-500">
        Simpan atau cetak halaman ini sebagai bukti pendaftaran resmi EventWisata.
      </p>
    </div>
  );
}
