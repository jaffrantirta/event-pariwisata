import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getAttendance, getEventById } from "@/lib/queries";
import { checkInTicketAction } from "@/lib/actions";
import { fmtDateTime } from "@/lib/format";
import { EventTabs } from "@/components/EventTabs";
import { TicketScanner } from "@/components/TicketScanner";

export const metadata: Metadata = { title: "Scan Tiket" };

export default async function EventScanPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const event = await getEventById(id);
  if (!event) notFound();
  if (user.role !== "admin" && event.organizerId !== user.id) redirect("/dashboard/events");
  const { attended, total, recent } = await getAttendance(id);
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">{event.title}</h1>
      <EventTabs id={id} active="scan" />
      <div className="grid gap-4 lg:grid-cols-2">
        <TicketScanner checkIn={checkInTicketAction.bind(null, id)} />
        <section className="card h-fit p-4">
          <p className="text-sm text-slate-500">Sudah check-in</p>
          <p className="text-2xl font-bold">{attended} <span className="text-base font-normal text-slate-500">dari {total} tiket terdaftar</span></p>
          <h2 className="mt-4 text-sm font-semibold">Check-in terakhir</h2>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Belum ada tiket yang di-scan.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {recent.map((t) => (
                <li key={t.id} className="py-2 text-sm">
                  <p className="font-medium">{t.name} <span className="font-normal text-slate-500">· {t.tickets} tiket · {t.code}</span></p>
                  <p className="text-xs text-slate-500">{t.checkedInAt && fmtDateTime(t.checkedInAt)} · oleh {t.by ?? "-"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
