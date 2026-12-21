import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getMidtransStatus, isValidSignature } from "@/lib/midtrans";
import { applyMidtransStatus } from "@/lib/payments";

const notificationSchema = z.object({
  order_id: z.string(),
  status_code: z.string(),
  gross_amount: z.string(),
  signature_key: z.string(),
});

/** Webhook Midtrans: satu-satunya jalan sebuah pembayaran menjadi lunas. */
export async function POST(request: Request) {
  const parsed = notificationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const n = parsed.data;
  if (!isValidSignature(n)) {
    console.warn("Webhook Midtrans ditolak: tanda tangan tidak cocok. Periksa MIDTRANS_SIGNATURE_KEY.");
    return Response.json({ error: "Tanda tangan tidak valid" }, { status: 403 });
  }

  const [payment] = await db.select({ amount: payments.amount }).from(payments).where(eq(payments.orderId, n.order_id)).limit(1);
  // Mis. tombol uji notifikasi di dashboard Midtrans. Dijawab 200 supaya tidak dikirim ulang.
  if (!payment) return Response.json({ ok: true, ignored: "Order tidak dikenal" });
  if (Number(n.gross_amount) !== payment.amount) return Response.json({ error: "Jumlah tidak sesuai" }, { status: 400 });

  // Webhook bisa tiba terlambat atau tidak berurutan, jadi yang dipakai adalah status terbaru dari Midtrans.
  try {
    const status = await getMidtransStatus(n.order_id);
    if (status.order_id !== n.order_id || Number(status.gross_amount) !== payment.amount) {
      return Response.json({ error: "Jumlah tidak sesuai" }, { status: 400 });
    }
    await applyMidtransStatus(status);
  } catch (err) {
    console.error(`Gagal memproses webhook Midtrans ${n.order_id}:`, err);
    return Response.json({ error: "Gagal memproses, kirim ulang nanti" }, { status: 503 });
  }
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
