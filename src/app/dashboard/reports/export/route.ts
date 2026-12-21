import { getCurrentUser } from "@/lib/auth";
import { getEventReport } from "@/lib/queries";
import { expireOverduePayments } from "@/lib/payments";
import { csvResponse, toCsv } from "@/lib/csv";
import { fmtDateTime, statusLabel } from "@/lib/format";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role === "visitor") return new Response("Unauthorized", { status: 401 });
  await expireOverduePayments();
  const rows = await getEventReport(user);
  const csv = toCsv([
    [
      "Event",
      "Kategori",
      "Lokasi",
      "Mulai",
      "Status",
      "Kapasitas",
      "Tiket Terdaftar",
      "Tiket Check-in",
      "Tiket Menunggu",
      "Tiket Dibatalkan",
      "Harga",
      "Pendapatan",
    ],
    ...rows.map((r) => [
      r.title,
      r.categoryName,
      r.locationName,
      fmtDateTime(r.startAt),
      statusLabel[r.status],
      r.capacity,
      r.confirmed,
      r.checkedIn,
      r.pending,
      r.cancelled,
      r.price,
      r.revenue,
    ]),
  ]);
  return csvResponse(csv, "laporan-event.csv");
}
