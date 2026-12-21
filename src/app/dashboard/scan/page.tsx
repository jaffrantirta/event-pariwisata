import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { listManagedEvents } from "@/lib/queries";
import { fmtDateTime, nowWita } from "@/lib/format";

export const metadata: Metadata = { title: "Scan Tiket" };

export default async function ScanPickerPage() {
  const user = await requireStaff();
  const now = nowWita();
  const events = (await listManagedEvents(user))
    .filter((e) => e.status === "published" && e.endAt >= now)
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  return (
    <div>
      <h1 className="text-2xl font-bold">Scan Tiket</h1>
      <p className="mb-4 text-sm text-slate-600">Pilih event yang tiketnya akan di-scan.</p>
      {events.length === 0 ? (
        <p className="card p-8 text-center text-slate-500">Tidak ada event terbit yang sedang atau akan berlangsung.</p>
      ) : (
        <ul className="space-y-3">
          {events.map((e) => (
            <li key={e.id} className="card flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{e.title}</p>
                <p className="text-sm text-slate-600">{fmtDateTime(e.startAt)} · {e.locationName ?? "-"}</p>
              </div>
              <Link href={`/dashboard/events/${e.id}/scan`} className="btn">Mulai scan</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
