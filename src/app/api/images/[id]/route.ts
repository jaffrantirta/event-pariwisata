import { eq } from "drizzle-orm";
import { db } from "@/db";
import { uploadedImages } from "@/db/schema";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response("Not found", { status: 404 });
  }

  const [row] = await db
    .select({ mimeType: uploadedImages.mimeType, data: uploadedImages.data })
    .from(uploadedImages)
    .where(eq(uploadedImages.id, id))
    .limit(1);

  if (!row) {
    return new Response("Not found", { status: 404 });
  }

  const bytes = Buffer.from(row.data, "base64");
  const headers = new Headers({
    "Content-Type": row.mimeType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  if (row.mimeType === "image/svg+xml") {
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
  }

  return new Response(bytes, { status: 200, headers });
}
