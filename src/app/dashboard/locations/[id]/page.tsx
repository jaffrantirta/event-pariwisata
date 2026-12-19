import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getLocationById } from "@/lib/queries";
import { LocationForm } from "@/components/LocationForm";

export const metadata: Metadata = { title: "Ubah Lokasi" };

export default async function EditLocationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const id = Number((await params).id);
  const location = Number.isInteger(id) ? await getLocationById(id) : null;
  if (!location) notFound();
  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold">Ubah Lokasi</h1>
      <div className="card p-5">
        <LocationForm location={location} extra={<Link href="/dashboard/locations" className="btn-outline">Batal</Link>} />
      </div>
    </div>
  );
}
