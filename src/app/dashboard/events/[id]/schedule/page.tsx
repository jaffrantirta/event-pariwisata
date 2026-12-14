import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getEventById, listSchedules } from "@/lib/queries";
import { addScheduleAction, deleteScheduleAction } from "@/lib/actions";
import { fmtDate, fmtTime, toLocalInput } from "@/lib/format";
import { ActionForm, Field } from "@/components/ActionForm";
import { EventTabs } from "@/components/EventTabs";
import { ConfirmButton } from "@/components/ConfirmButton";

export default async function SchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const event = await getEventById(id);
  if (!event) notFound();
  if (user.role !== "admin" && event.organizerId !== user.id) redirect("/dashboard/events");
  const items = await listSchedules(id);
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">{event.title}</h1>
      <EventTabs id={id} active="schedule" />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <h2 className="border-b border-slate-100 px-4 py-3 font-semibold">Rundown acara</h2>
          {items.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Belum ada sesi. Tambahkan rundown agar pengunjung tahu urutan acara.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((s) => (
                <li key={s.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                  <div className="flex-1">
                    <p className="font-medium">{s.title}</p>
                    <p className="text-slate-500">{fmtDate(s.startAt)} · {fmtTime(s.startAt)}{s.endAt ? `–${fmtTime(s.endAt)}` : ""} WITA</p>
                    {s.note && <p className="text-slate-500">{s.note}</p>}
                  </div>
                  <form action={deleteScheduleAction.bind(null, id, s.id)}><ConfirmButton message="Hapus sesi ini?">Hapus</ConfirmButton></form>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Tambah sesi</h2>
          <ActionForm action={addScheduleAction.bind(null, id)} submitLabel="Tambah" resetOnSuccess>
            <Field label="Judul sesi"><input name="title" className="input" required /></Field>
            <Field label="Mulai (WITA)"><input type="datetime-local" name="startAt" defaultValue={toLocalInput(event.startAt)} className="input" required /></Field>
            <Field label="Selesai (opsional)"><input type="datetime-local" name="endAt" className="input" /></Field>
            <Field label="Catatan (opsional)"><input name="note" className="input" /></Field>
          </ActionForm>
        </div>
      </div>
    </div>
  );
}
