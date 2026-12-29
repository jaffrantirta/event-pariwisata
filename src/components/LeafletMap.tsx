"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

type Point = { lat: number; lng: number };
type Props = {
  point: Point | null;
  /** Jika diisi, peta menjadi pemilih titik: klik peta atau geser pin. */
  onPick?: (p: Point) => void;
  className?: string;
  label: string;
};

const INDONESIA: Leaflet.LatLngTuple = [-2.5, 118];
const PIN = `<svg viewBox="0 0 24 36" width="28" height="42" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z" fill="#0f766e" stroke="#fff"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>`;

export function LeafletMap({ point, onPick, className = "h-64", label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const marker = useRef<Leaflet.Marker | null>(null);
  const pick = useRef(onPick);
  const [ready, setReady] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const editable = !!onPick;
  const lat = point?.lat;
  const lng = point?.lng;

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  // Leaflet membaca `window` saat diimpor, jadi hanya dimuat di browser.
  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | undefined;
    import("leaflet").then((mod) => {
      if (cancelled || !box.current) return;
      const L = mod.default;
      map = L.map(box.current, { scrollWheelZoom: editable }).setView(INDONESIA, 4);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      if (editable) {
        map.on("click", (e) => {
          const p = e.latlng.wrap();
          pick.current?.({ lat: p.lat, lng: p.lng });
        });
      }
      setReady({ L, map });
    });
    return () => {
      cancelled = true;
      marker.current = null;
      map?.remove();
    };
  }, [editable]);

  useEffect(() => {
    if (!ready) return;
    const { L, map } = ready;
    if (lat === undefined || lng === undefined) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (marker.current) {
      marker.current.setLatLng([lat, lng]);
      // Hasil pencarian/lokasi saya bisa jauh dari tampilan: dekatkan bila masih zoom jauh.
      if (editable && map.getZoom() <= 10) map.setView([lat, lng], 15);
      else if (!map.getBounds().contains([lat, lng])) map.panTo([lat, lng]);
      return;
    }
    const m = L.marker([lat, lng], {
      draggable: editable,
      icon: L.divIcon({ html: PIN, className: "", iconSize: [28, 42], iconAnchor: [14, 42] }),
      title: label,
    }).addTo(map);
    m.on("dragend", () => {
      const p = m.getLatLng().wrap();
      pick.current?.({ lat: p.lat, lng: p.lng });
    });
    marker.current = m;
    // Saat memilih titik, pertahankan zoom yang sudah diatur pengguna.
    if (!editable || map.getZoom() <= 10) map.setView([lat, lng], 15);
  }, [ready, lat, lng, editable, label]);

  // `isolate` menahan z-index Leaflet agar tidak menimpa navbar.
  return <div ref={box} role="region" aria-label={label} className={`isolate w-full overflow-hidden rounded-lg bg-slate-100 ${className}`} />;
}
