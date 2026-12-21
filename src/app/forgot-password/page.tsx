import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/ActionForm";
import { getCurrentUser } from "@/lib/auth";
import { requestPasswordResetAction } from "@/lib/actions";

export const metadata: Metadata = { title: "Lupa Password" };
export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Lupa Password</h1>
        <p className="mt-1 text-sm text-slate-500">
          Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mereset password.
        </p>
        <ActionForm
          action={requestPasswordResetAction}
          submitLabel="Kirim Tautan Reset"
          className="mt-6 space-y-4"
          resetOnSuccess
        >
          <Field label="Email">
            <input type="email" name="email" className="input" required autoComplete="email" placeholder="nama@email.com" />
          </Field>
        </ActionForm>
        <p className="mt-5 text-center text-sm text-slate-500">
          <Link href="/login" className="font-medium text-brand-700 hover:underline">
            ← Kembali ke halaman Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
