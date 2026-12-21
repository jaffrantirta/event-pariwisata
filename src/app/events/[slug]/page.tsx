import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getEventBySlug, getMyRegistration, listSchedules } from "@/lib/queries";
import { fmtDate, fmtDateTime, fmtTime, mapLink, nowWita, rupiah, statusLabel } from "@/lib/format";
import { isMidtransConfigured } from "@/lib/midtrans";
import { expireOverduePayments } from "@/lib/payments";
import { registerEventAction } from "@/lib/actions";
import { ActionForm, Field } from "@/components/ActionForm";
import { LeafletMap } from "@/components/LeafletMap";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getEventBySlug((await params).slug);
  if (!e || e.status !== "published") return { title: "Event tidak ditemukan" };
  const baseUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const ogImage = e.imageUrl ? (e.imageUrl.startsWith("/") ? `${baseUrl}${e.imageUrl}` : e.imageUrl) : undefined;
  return {
    title: e.title,
    description: e.description.slice(0, 160),
    openGraph: { title: e.title, description: e.description.slice(0, 160), images: ogImage ? [ogImage] : undefined },
  };
}

export default async function EventDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  await expireOverduePayments();
  const e = await getEventBySlug(slug);
  if (!e) notFound();
  const canManage = !!user && (user.role === "admin" || user.id === e.organizerId);
  // draf/dibatalkan hanya terlihat oleh pengelolanya
  if (e.status !== "published" && !canManage) notFound();

  const [schedules, mine] = await Promise.all([listSchedules(e.id), user ? getMyRegistration(e.id, user.id) : null]);
  const left = Math.max(0, e.capacity - e.booked);
  const pct = Math.min(100, Math.round((e.booked / e.capacity) * 100));
  const over = e.endAt < nowWita();
  const mapHref = mapLink(e.locationMapUrl, e.locationLat, e.locationLng);
  const h = await headers();
  const url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/events/${e.slug}`;
  const shareText = encodeURIComponent(`${e.title} — ${fmtDate(e.startAt)} di ${e.locationName ?? ""}\n${url}`);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/events" className="text-sm text-slate-500 hover:text-brand-700">← Semua event</Link>
      {e.status !== "published" && (
        <p className="mt-3 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">Event ini berstatus <b>{statusLabel[e.status]}</b> dan hanya terlihat oleh pengelola.</p>
      )}
      <div className="mt-4 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="h-64 overflow-hidden rounded-xl bg-gradient-to-br from-brand-600 to-teal-400 sm:h-80">
            {e.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={e.imageUrl} alt={e.title} className="h-full w-full object-cover" />
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            {e.categoryName && <span className="rounded-full bg-brand-100 px-2.5 py-1 font-medium text-brand-700">{e.categoryName}</span>}
            {e.featured && <span className="rounded-full bg-amber-100 px-2.5 py-1 font-medium text-amber-800">★ Unggulan</span>}
          </div>
          <h1 className="mt-2 text-3xl font-bold">{e.title}</h1>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{e.description}</p>

          <h2 className="mt-8 text-lg font-semibold">Jadwal Acara</h2>
          {schedules.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Rundown belum tersedia. Acara dimulai {fmtDateTime(e.startAt)}.</p>
          ) : (
            <ol className="mt-3 space-y-3 border-l-2 border-brand-100 pl-4">
              {schedules.map((s) => (
                <li key={s.id} className="relative">
                  <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600" />
                  <p className="text-sm font-medium text-brand-700">{fmtDate(s.startAt)} · {fmtTime(s.startAt)}{s.endAt ? `–${fmtTime(s.endAt)}` : ""} WITA</p>
                  <p className="font-medium">{s.title}</p>
                  {s.note && <p className="text-sm text-slate-500">{s.note}</p>}
                </li>
              ))}
            </ol>
          )}

          <h2 className="mt-8 text-lg font-semibold">Lokasi</h2>
          <div className="card mt-2 p-4 text-sm">
            <p className="font-medium">{e.locationName ?? "-"}</p>
            <p className="text-slate-600">{[e.locationAddress, e.locationCity, e.locationProvince].filter(Boolean).join(", ")}</p>
            {e.locationLat !== null && e.locationLng !== null && (
              <LeafletMap point={{ lat: e.locationLat, lng: e.locationLng }} label={`Peta ${e.locationName ?? "lokasi event"}`} className="mt-3 h-72" />
            )}
            {mapHref && <a href={mapHref} target="_blank" rel="noreferrer" className="mt-2 inline-block font-medium text-brand-700 hover:underline">Buka di Google Maps ↗</a>}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-3 p-5">
            <p className="text-2xl font-bold text-brand-700">{rupiah(e.price)}</p>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-slate-500">Mulai</dt><dd className="font-medium">{fmtDateTime(e.startAt)}</dd></div>
              <div><dt className="text-slate-500">Selesai</dt><dd className="font-medium">{fmtDateTime(e.endAt)}</dd></div>
              <div><dt className="text-slate-500">Penyelenggara</dt><dd className="font-medium">{e.organizerName}</dd><dd className="text-slate-500">{e.organizerContact}</dd></div>
            </dl>
            <div>
              <div className="flex justify-between text-xs text-slate-500"><span>Kuota</span><span>{e.booked}/{e.capacity} terisi</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${pct >= 100 ? "bg-red-500" : "bg-brand-600"}`} style={{ width: `${pct}%` }} /></div>
            </div>

            {over ? (
              <p className="rounded-lg bg-slate-100 px-3 py-2 text-center text-sm text-slate-600">Event ini sudah berakhir</p>
            ) : e.status !== "published" ? null : !user ? (
              <Link href={`/login?next=/events/${e.slug}`} className="btn w-full">Masuk untuk mendaftar</Link>
            ) : user.role !== "visitor" ? (
              <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">Pendaftaran peserta khusus akun wisatawan.</p>
            ) : mine && mine.status !== "cancelled" ? (
              <div className="space-y-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                <p className="font-semibold">Kamu sudah terdaftar ({statusLabel[mine.status]})</p>
                <p>Kode: <span className="font-mono font-semibold">{mine.code}</span> · {mine.tickets} tiket</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link href={`/my-registrations/${mine.id}`} className="btn !px-3 !py-1.5 text-xs">
                    {mine.status === "pending" ? "Lihat Pendaftaran" : "Lihat E-Tiket & Barcode"}
                  </Link>
                  <Link href="/my-registrations" className="text-xs font-medium underline">
                    Pendaftaran saya
                  </Link>
                </div>
              </div>
            ) : left === 0 ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-sm font-medium text-red-700">Kuota penuh</p>
            ) : (
              <ActionForm action={registerEventAction.bind(null, e.id)} submitLabel={e.price > 0 && isMidtransConfigured() ? "Daftar & Bayar" : "Daftar Sekarang"} resetOnSuccess>
                <Field label="Jumlah tiket" hint={`Maks. ${Math.min(10, left)} tiket`}>
                  <input type="number" name="tickets" defaultValue={1} min={1} max={Math.min(10, left)} className="input" required />
                </Field>
                <Field label="Catatan (opsional)"><input name="note" className="input" placeholder="Mis. kebutuhan khusus" /></Field>
              </ActionForm>
            )}
          </div>

          <div className="card p-4 text-sm">
            <p className="mb-2 font-medium">Bagikan event</p>
            <div className="flex gap-2">
              <a className="btn-outline flex-1" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${shareText}`}>WhatsApp</a>
              <a className="btn-outline flex-1" target="_blank" rel="noreferrer" href={`https://twitter.com/intent/tweet?text=${shareText}`}>X</a>
            </div>
            <input readOnly value={url} className="input mt-2 text-xs" aria-label="Tautan event" />
          </div>

          {canManage && (
            <Link href={`/dashboard/events/${e.id}`} className="btn-outline w-full">Kelola event ini</Link>
          )}
        </aside>
      </div>
    </div>
  );
}
