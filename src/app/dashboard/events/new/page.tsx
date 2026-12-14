import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { listCategories, listLocations } from "@/lib/queries";
import { EventForm } from "@/components/EventForm";

export const metadata: Metadata = { title: "Buat Event" };

export default async function NewEvent() {
  await requireStaff();
  const [categories, locations] = await Promise.all([listCategories(), listLocations()]);
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Buat Event Baru</h1>
      {(categories.length === 0 || locations.length === 0) && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Kategori atau lokasi masih kosong. Minta administrator menambahkannya terlebih dahulu.</p>
      )}
      <EventForm categories={categories} locations={locations} />
    </div>
  );
}
