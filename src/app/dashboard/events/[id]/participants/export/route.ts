import { getCurrentUser } from "@/lib/auth";
import { getEventById, listParticipants } from "@/lib/queries";
import { csvResponse, toCsv } from "@/lib/csv";
import { fmtDateTime, slugify, statusLabel } from "@/lib/format";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role === "visitor") return new Response("Unauthorized", { status: 401 });
  const id = Number((await params).id);
  const event = Number.isInteger(id) ? await getEventById(id) : null;
  if (!event) return new Response("Not found", { status: 404 });
  if (user.role !== "admin" && event.organizerId !== user.id) return new Response("Forbidden", { status: 403 });
  const rows = await listParticipants(id);
  const csv = toCsv([
    ["Kode", "Nama", "Email", "No. HP", "Jumlah Tiket", "Status", "Catatan", "Waktu Daftar", "Waktu Check-in"],
    ...rows.map((r) => [
      r.code,
      r.name,
      r.email,
      r.phone,
      r.tickets,
      statusLabel[r.status],
      r.note,
      fmtDateTime(r.createdAt),
      r.checkedInAt ? fmtDateTime(r.checkedInAt) : "",
    ]),
  ]);
  return csvResponse(csv, `peserta-${slugify(event.title)}.csv`);
}
