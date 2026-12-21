import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getRegistrationTicketById } from "@/lib/queries";
import { PrintTicketButton } from "@/components/PrintTicketButton";
import { TicketCard } from "@/components/TicketCard";

export const metadata: Metadata = { title: "E-Tiket Event" };
export const dynamic = "force-dynamic";

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const ticket = await getRegistrationTicketById(id);
  if (!ticket) notFound();

  const isOwner = user.id === ticket.userId;
  const isStaffAllowed = user.role === "admin" || user.id === ticket.organizerId;
  if (!isOwner && !isStaffAllowed) notFound();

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

      <TicketCard
        full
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
        }}
      />

      <p className="mt-4 text-center text-xs text-slate-500">
        Simpan atau cetak halaman ini sebagai bukti pendaftaran resmi EventWisata.
      </p>
    </div>
  );
}
