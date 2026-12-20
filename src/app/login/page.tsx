import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/ActionForm";
import { getCurrentUser } from "@/lib/auth";
import { loginAction } from "@/lib/actions";

export const metadata: Metadata = { title: "Masuk" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  if (await getCurrentUser()) redirect("/");
  const { next, reset } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Masuk</h1>
        <p className="mt-1 text-sm text-slate-500">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-brand-700 hover:underline">
            Daftar
          </Link>
        </p>
        {reset === "1" && (
          <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            Password berhasil diubah. Silakan masuk dengan password baru Anda.
          </p>
        )}
        <ActionForm action={loginAction} submitLabel="Masuk" className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />
          <Field label="Email">
            <input type="email" name="email" className="input" required autoComplete="email" />
          </Field>
          <div>
            <Field label="Password">
              <input type="password" name="password" className="input" required autoComplete="current-password" />
            </Field>
            <div className="mt-1.5 text-right">
              <Link href="/forgot-password" className="text-xs font-medium text-brand-700 hover:underline">
                Lupa password?
              </Link>
            </div>
          </div>
        </ActionForm>
        <details className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <summary className="cursor-pointer font-medium">Akun demo (password: password123)</summary>
          <ul className="mt-2 space-y-1 font-mono">
            <li>admin@demo.id — Administrator</li>
            <li>penyelenggara@demo.id — Penyelenggara</li>
            <li>wisatawan@demo.id — Wisatawan</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
