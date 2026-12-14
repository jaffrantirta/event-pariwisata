import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { listCategories } from "@/lib/queries";
import { addCategoryAction, deleteCategoryAction } from "@/lib/actions";
import { ActionForm, Field } from "@/components/ActionForm";
import { ConfirmButton } from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Kategori Event" };

export default async function CategoriesPage() {
  await requireRole("admin");
  const cats = await listCategories();
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <h1 className="mb-4 text-2xl font-bold">Kategori Event</h1>
        <ul className="card divide-y divide-slate-100">
          {cats.length === 0 && <li className="p-8 text-center text-sm text-slate-500">Belum ada kategori.</li>}
          {cats.map((c) => (
            <li key={c.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="font-medium">{c.name}</span>
              <form action={deleteCategoryAction.bind(null, c.id)}><ConfirmButton message={`Hapus kategori "${c.name}"? Event terkait menjadi tanpa kategori.`}>Hapus</ConfirmButton></form>
            </li>
          ))}
        </ul>
      </div>
      <div className="card h-fit p-4 lg:col-span-2 lg:mt-12">
        <h2 className="mb-3 font-semibold">Tambah kategori</h2>
        <ActionForm action={addCategoryAction} submitLabel="Tambah" resetOnSuccess>
          <Field label="Nama kategori"><input name="name" className="input" required /></Field>
        </ActionForm>
      </div>
    </div>
  );
}
