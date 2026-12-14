import type { EventRow } from "@/lib/queries";
import { saveEventAction } from "@/lib/actions";
import { toLocalInput } from "@/lib/format";
import { ActionForm, Field } from "./ActionForm";

type Opt = { id: number; name: string };

export function EventForm({ event, categories, locations }: { event?: EventRow; categories: Opt[]; locations: Opt[] }) {
  return (
    <ActionForm action={saveEventAction.bind(null, event?.id ?? null)} submitLabel={event ? "Simpan Perubahan" : "Buat Event"} className="card space-y-4 p-5">
      <Field label="Judul event"><input name="title" defaultValue={event?.title} className="input" required minLength={5} /></Field>
      <Field label="Deskripsi"><textarea name="description" defaultValue={event?.description} rows={5} className="input" required minLength={20} /></Field>
      <Field label="URL gambar poster (opsional)" hint="Tempel link gambar, mis. dari Unsplash atau Cloudinary">
        <input name="imageUrl" type="url" defaultValue={event?.imageUrl ?? ""} className="input" placeholder="https://…" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kategori">
          <select name="categoryId" defaultValue={event?.categoryId ?? ""} className="input" required>
            <option value="" disabled>Pilih kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Lokasi">
          <select name="locationId" defaultValue={event?.locationId ?? ""} className="input" required>
            <option value="" disabled>Pilih lokasi</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Field>
        <Field label="Mulai (WITA)"><input type="datetime-local" name="startAt" defaultValue={event ? toLocalInput(event.startAt) : ""} className="input" required /></Field>
        <Field label="Selesai (WITA)"><input type="datetime-local" name="endAt" defaultValue={event ? toLocalInput(event.endAt) : ""} className="input" required /></Field>
        <Field label="Harga tiket (Rp)" hint="Isi 0 jika gratis"><input type="number" name="price" min={0} step={1000} defaultValue={event?.price ?? 0} className="input" required /></Field>
        <Field label="Kapasitas peserta"><input type="number" name="capacity" min={1} defaultValue={event?.capacity ?? 100} className="input" required /></Field>
        <Field label="Nama penyelenggara"><input name="organizerName" defaultValue={event?.organizerName ?? ""} className="input" /></Field>
        <Field label="Kontak penyelenggara"><input name="organizerContact" defaultValue={event?.organizerContact ?? ""} className="input" /></Field>
      </div>
      <Field label="Status" hint="Hanya event berstatus Terbit yang tampil untuk publik">
        <select name="status" defaultValue={event?.status ?? "draft"} className="input sm:w-60">
          <option value="draft">Draf</option>
          <option value="published">Terbit</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </Field>
    </ActionForm>
  );
}
