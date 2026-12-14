import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getEventById, listCategories, listLocations } from "@/lib/queries";
import { deleteEventAction } from "@/lib/actions";
import { EventForm } from "@/components/EventForm";
import { EventTabs } from "@/components/EventTabs";
import { ConfirmButton } from "@/components/ConfirmButton";

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const event = await getEventById(id);
  if (!event) notFound();
  if (user.role !== "admin" && event.organizerId !== user.id) redirect("/dashboard/events");
  const [categories, locations] = await Promise.all([listCategories(), listLocations()]);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{event.title}</h1>
        <Link href={`/events/${event.slug}`} className="btn-outline" target="_blank">Lihat halaman publik ↗</Link>
      </div>
      <EventTabs id={id} active="edit" />
      <EventForm event={event} categories={categories} locations={locations} />
      <form action={deleteEventAction.bind(null, id)} className="mt-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4">
        <p className="text-sm text-red-800">Menghapus event juga menghapus jadwal dan seluruh pendaftarannya.</p>
        <ConfirmButton message="Hapus event ini secara permanen?">Hapus event</ConfirmButton>
      </form>
    </div>
  );
}
