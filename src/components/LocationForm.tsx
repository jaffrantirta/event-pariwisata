"use client";

import { useState } from "react";
import { saveLocationAction } from "@/lib/actions";
import { regenciesOf, wilayah } from "@/lib/wilayah";
import type { Location } from "@/db/schema";
import { ActionForm, Field } from "./ActionForm";
import { LeafletMap } from "./LeafletMap";

export function LocationForm({ location, extra }: { location?: Location; extra?: React.ReactNode }) {
  return (
    <ActionForm action={saveLocationAction.bind(null, location?.id ?? null)} submitLabel={location ? "Simpan Perubahan" : "Tambah"} resetOnSuccess extra={extra}>
      <LocationFields location={location} />
    </ActionForm>
  );
}

function toPoint(lat: string, lng: string) {
  if (!lat.trim() || !lng.trim()) return null;
  const p = { lat: Number(lat), lng: Number(lng) };
  return Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 ? p : null;
}

// Dipisah supaya state-nya ikut kosong saat ActionForm mereset isian.
function LocationFields({ location }: { location?: Location }) {
  const [province, setProvince] = useState(location?.province ?? "");
  const [lat, setLat] = useState(location?.latitude?.toString() ?? "");
  const [lng, setLng] = useState(location?.longitude?.toString() ?? "");
  const regencies = regenciesOf(province);
  const savedCity = location && province === location.province ? location.city : "";

  return (
    <>
      <Field label="Nama tempat"><input name="name" defaultValue={location?.name} className="input" required minLength={3} /></Field>
      <Field label="Alamat"><input name="address" defaultValue={location?.address ?? ""} className="input" /></Field>
      <Field label="Provinsi" hint={location && !location.province ? `Data lama: ${location.city}. Pilih ulang dari daftar.` : undefined}>
        <select name="province" defaultValue={location?.province ?? ""} onChange={(e) => setProvince(e.target.value)} className="input" required>
          <option value="">Pilih provinsi</option>
          {wilayah.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Kabupaten / kota">
        <select key={province} name="city" defaultValue={savedCity} disabled={!province} className="input disabled:bg-slate-100 disabled:text-slate-400" required>
          <option value="">{province ? "Pilih kabupaten/kota" : "Pilih provinsi dulu"}</option>
          {regencies.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </Field>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="label">Titik di peta (opsional)</span>
          {(lat || lng) && (
            <button type="button" className="text-xs text-slate-500 hover:text-red-600" onClick={() => { setLat(""); setLng(""); }}>Hapus titik</button>
          )}
        </div>
        <LeafletMap
          label="Pilih titik lokasi"
          point={toPoint(lat, lng)}
          onPick={(p) => { setLat(p.lat.toFixed(6)); setLng(p.lng.toFixed(6)); }}
        />
        <p className="mt-1 text-xs text-slate-500">Perbesar peta lalu klik untuk menaruh pin. Pin bisa digeser.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Latitude"><input name="latitude" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} className="input" placeholder="-8.506900" /></Field>
        <Field label="Longitude"><input name="longitude" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} className="input" placeholder="115.262500" /></Field>
      </div>
      <Field label="Link peta (opsional)" hint="Kosongkan untuk memakai titik di peta"><input name="mapUrl" type="url" defaultValue={location?.mapUrl ?? ""} className="input" placeholder="https://maps.google.com/…" /></Field>
    </>
  );
}
