"use client";

import { useActionState, useLayoutEffect, useRef } from "react";
import type { FormState } from "@/lib/actions";

type Props = {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel: string;
  className?: string;
  resetOnSuccess?: boolean;
  /** tombol tambahan di samping tombol submit */
  extra?: React.ReactNode;
};

export function ActionForm({ action, children, submitLabel, className, resetOnSuccess, extra }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const lastValues = useRef<FormData | null>(null);
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    lastValues.current = fd;
    return action(prev, fd);
  }, undefined);
  useLayoutEffect(() => {
    const form = ref.current;
    if (!form) return;
    if (state?.ok && resetOnSuccess) form.reset();
    // React mengosongkan form setelah action selesai; kembalikan isian jika ditolak server.
    if (state?.error && lastValues.current) {
      for (const [name, value] of lastValues.current.entries()) {
        const el = form.elements.namedItem(name);
        if (typeof value !== "string" || !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) continue;
        if (el instanceof HTMLInputElement && (el.type === "password" || el.type === "hidden")) continue;
        el.value = value;
      }
    }
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className ?? "space-y-4"}>
      {children}
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.ok}</p>}
      <div className="flex items-center gap-2">
        <button className="btn" disabled={pending}>{pending ? "Memproses…" : submitLabel}</button>
        {extra}
      </div>
    </form>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
