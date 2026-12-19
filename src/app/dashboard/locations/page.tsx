import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listLocations } from "@/lib/queries";
import { deleteLocationAction } from "@/lib/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { LocationForm } from "@/components/LocationForm";
import { mapLink } from "@/lib/format";

export const metadata: Metadata = { title: "Lokasi Event" };

export default async function LocationsPage() {
  await requireRole("admin");
  const locs = await listLocations();
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <h1 className="mb-4 text-2xl font-bold">Lokasi Event</h1>
        <ul className="card divide-y divide-slate-100">
          {locs.length === 0 && <li className="p-8 text-center text-sm text-slate-500">Belum ada lokasi.</li>}
          {locs.map((l) => {
            const href = mapLink(l.mapUrl, l.latitude, l.longitude);
            return (
            <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{l.name}</p>
                <p className="text-slate-500">{[l.address, l.city, l.province].filter(Boolean).join(", ")}</p>
                {href && <a href={href} target="_blank" rel="noreferrer" className="text-xs text-brand-700 hover:underline">Peta ↗</a>}
                {l.latitude === null && <p className="text-xs text-amber-700">Belum ada titik peta</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link href={`/dashboard/locations/${l.id}`} className="btn-outline px-3 py-1.5 text-xs">Ubah</Link>
                <form action={deleteLocationAction.bind(null, l.id)}><ConfirmButton message={`Hapus lokasi "${l.name}"?`}>Hapus</ConfirmButton></form>
              </div>
            </li>
            );
          })}
        </ul>
      </div>
      <div className="card h-fit p-4 lg:col-span-2 lg:mt-12">
        <h2 className="mb-3 font-semibold">Tambah lokasi</h2>
        <LocationForm />
      </div>
    </div>
  );
}
