import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { listLocations } from "@/lib/queries";
import { addLocationAction, deleteLocationAction } from "@/lib/actions";
import { ActionForm, Field } from "@/components/ActionForm";
import { ConfirmButton } from "@/components/ConfirmButton";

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
          {locs.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{l.name}</p>
                <p className="text-slate-500">{[l.address, l.city].filter(Boolean).join(", ")}</p>
                {l.mapUrl && <a href={l.mapUrl} target="_blank" rel="noreferrer" className="text-xs text-brand-700 hover:underline">Peta ↗</a>}
              </div>
              <form action={deleteLocationAction.bind(null, l.id)}><ConfirmButton message={`Hapus lokasi "${l.name}"?`}>Hapus</ConfirmButton></form>
            </li>
          ))}
        </ul>
      </div>
      <div className="card h-fit p-4 lg:col-span-2 lg:mt-12">
        <h2 className="mb-3 font-semibold">Tambah lokasi</h2>
        <ActionForm action={addLocationAction} submitLabel="Tambah" resetOnSuccess>
          <Field label="Nama tempat"><input name="name" className="input" required /></Field>
          <Field label="Alamat"><input name="address" className="input" /></Field>
          <Field label="Kota / kabupaten"><input name="city" className="input" required /></Field>
          <Field label="Link peta (opsional)"><input name="mapUrl" type="url" className="input" placeholder="https://maps.google.com/…" /></Field>
        </ActionForm>
      </div>
    </div>
  );
}
