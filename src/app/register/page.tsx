import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/ActionForm";
import { getCurrentUser } from "@/lib/auth";
import { registerAction } from "@/lib/actions";

export const metadata: Metadata = { title: "Daftar Akun" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Buat Akun</h1>
        <p className="mt-1 text-sm text-slate-500">Sudah punya akun? <Link href="/login" className="font-medium text-brand-700 hover:underline">Masuk</Link></p>
        <ActionForm action={registerAction} submitLabel="Daftar" className="mt-6 space-y-4">
          <Field label="Nama lengkap"><input name="name" className="input" required /></Field>
          <Field label="Email"><input type="email" name="email" className="input" required autoComplete="email" /></Field>
          <Field label="No. HP (opsional)"><input name="phone" className="input" inputMode="tel" /></Field>
          <Field label="Password" hint="Minimal 6 karakter"><input type="password" name="password" className="input" required autoComplete="new-password" /></Field>
          <Field label="Daftar sebagai">
            <select name="role" className="input" defaultValue="visitor">
              <option value="visitor">Wisatawan / pengunjung</option>
              <option value="organizer">Penyelenggara event</option>
            </select>
          </Field>
        </ActionForm>
      </div>
    </div>
  );
}
