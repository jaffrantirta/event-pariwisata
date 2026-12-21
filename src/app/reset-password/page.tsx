import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, Field } from "@/components/ActionForm";
import { resetPasswordAction } from "@/lib/actions";
import { isValidPasswordResetToken } from "@/lib/queries";

export const metadata: Metadata = { title: "Reset Password" };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const valid = await isValidPasswordResetToken(token);

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Reset Password</h1>
        {!valid ? (
          <div className="mt-4 space-y-4">
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-3 text-sm text-red-700">
              Tautan reset password tidak valid, sudah digunakan, atau telah kedaluwarsa.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/forgot-password" className="btn">
                Minta tautan baru
              </Link>
              <Link href="/login" className="btn-outline">
                Kembali ke Masuk
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-500">Buat password baru untuk akun EventWisata Anda.</p>
            <ActionForm action={resetPasswordAction} submitLabel="Simpan Password Baru" className="mt-6 space-y-4">
              <input type="hidden" name="token" value={token} />
              <Field label="Password baru" hint="Minimal 6 karakter">
                <input
                  type="password"
                  name="password"
                  className="input"
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Konfirmasi password baru">
                <input
                  type="password"
                  name="confirmPassword"
                  className="input"
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
              </Field>
            </ActionForm>
          </>
        )}
      </div>
    </div>
  );
}
