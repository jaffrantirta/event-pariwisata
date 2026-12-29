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

type Point = { lat: number; lng: number };
type Place = { place_id: number; display_name: string; lat: string; lon: string };

// Pencarian lewat Nominatim (OpenStreetMap). Dicari saat Enter/tombol, bukan tiap ketikan:
// kebijakan Nominatim melarang autocomplete dan membatasi 1 permintaan/detik.
function PlaceSearch({ onPick }: { onPick: (p: Point) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [status, setStatus] = useState("");

  async function search() {
    if (q.trim().length < 3) return;
    setStatus("Mencari…");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&limit=5&accept-language=id&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      const data: Place[] = await res.json();
      setResults(data);
      setStatus(data.length ? "" : "Tempat tidak ditemukan. Coba kata lain atau klik peta.");
    } catch {
      setResults(null);
      setStatus("Pencarian gagal. Coba lagi atau klik peta.");
    }
  }

  function choose(p: Place) {
    onPick({ lat: Number(p.lat), lng: Number(p.lon) });
    setResults(null);
    setQ(p.display_name.split(",")[0]);
  }

  function myLocation() {
    if (!navigator.geolocation) return setStatus("Browser tidak mendukung lokasi.");
    setStatus("Mengambil lokasi…");
    navigator.geolocation.getCurrentPosition(
      (pos) => { onPick({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setStatus(""); },
      () => setStatus("Izin lokasi ditolak atau tidak tersedia."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  // Bukan <form>: komponen ini berada di dalam form lokasi, jadi Enter ditangani manual.
  return (
    <div className="relative mb-2">
      <div className="flex gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
          className="input flex-1"
          placeholder="Cari tempat, mis. Pantai Kuta"
          aria-label="Cari lokasi"
        />
        <button type="button" onClick={search} className="btn-outline shrink-0">Cari</button>
        <button type="button" onClick={myLocation} className="btn-outline shrink-0" title="Gunakan lokasi saya">📍</button>
      </div>
      {status && <p className="mt-1 text-xs text-slate-500" role="status">{status}</p>}
      {results && results.length > 0 && (
        <ul className="absolute z-[1000] mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" onClick={() => choose(r)} className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50">{r.display_name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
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
  const pick = (p: Point) => { setLat(p.lat.toFixed(6)); setLng(p.lng.toFixed(6)); };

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
        <PlaceSearch onPick={pick} />
        <LeafletMap label="Pilih titik lokasi" point={toPoint(lat, lng)} onPick={pick} />
        <p className="mt-1 text-xs text-slate-500">Cari nama tempat, atau klik peta untuk menaruh pin. Pin bisa digeser.</p>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-xs text-slate-500">{lat && lng ? `Koordinat: ${lat}, ${lng}` : "Isi koordinat manual"}</summary>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Field label="Latitude"><input name="latitude" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} className="input" placeholder="-8.506900" /></Field>
            <Field label="Longitude"><input name="longitude" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} className="input" placeholder="115.262500" /></Field>
          </div>
        </details>
      </div>
      <Field label="Link peta (opsional)" hint="Kosongkan untuk memakai titik di peta"><input name="mapUrl" type="url" defaultValue={location?.mapUrl ?? ""} className="input" placeholder="https://maps.google.com/…" /></Field>
    </>
  );
}
