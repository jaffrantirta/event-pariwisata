import type { Metadata } from "next";
import { requireRole, roleLabel } from "@/lib/auth";
import { listUsers } from "@/lib/queries";
import { createUserAction, deleteUserAction, setUserRoleAction } from "@/lib/actions";
import { fmtDateShort } from "@/lib/format";
import { ActionForm, Field } from "@/components/ActionForm";
import { ConfirmButton } from "@/components/ConfirmButton";

export const metadata: Metadata = { title: "Pengguna" };
const roles = ["admin", "organizer", "visitor"] as const;

export default async function UsersPage() {
  const me = await requireRole("admin");
  const users = await listUsers();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Manajemen Akun & Hak Akses</h1>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50"><tr><th className="th">Nama</th><th className="th">Email</th><th className="th">Bergabung</th><th className="th">Peran</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="td font-medium">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-slate-400">(kamu)</span>}</td>
                <td className="td text-slate-600">{u.email}</td>
                <td className="td whitespace-nowrap text-slate-600">{fmtDateShort(u.createdAt)}</td>
                <td className="td">
                  {u.id === me.id ? roleLabel[u.role] : (
                    <div className="flex flex-wrap gap-1">
                      {roles.map((r) => (
                        <form key={r} action={setUserRoleAction.bind(null, u.id, r)}>
                          <button disabled={u.role === r} className={`rounded-full border px-2.5 py-0.5 text-xs ${u.role === r ? "border-brand-600 bg-brand-50 font-semibold text-brand-700" : "border-slate-300 text-slate-600 hover:bg-slate-50"}`}>{roleLabel[r]}</button>
                        </form>
                      ))}
                    </div>
                  )}
                </td>
                <td className="td text-right">
                  {u.id !== me.id && <form action={deleteUserAction.bind(null, u.id)}><ConfirmButton message={`Hapus akun ${u.name}? Event dan pendaftarannya ikut terhapus.`}>Hapus</ConfirmButton></form>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card max-w-xl p-4">
        <h2 className="mb-3 font-semibold">Buat akun baru</h2>
        <ActionForm action={createUserAction} submitLabel="Buat akun" resetOnSuccess>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama"><input name="name" className="input" required /></Field>
            <Field label="Email"><input type="email" name="email" className="input" required /></Field>
            <Field label="Password"><input type="password" name="password" className="input" required minLength={6} /></Field>
            <Field label="Peran"><select name="role" className="input" defaultValue="organizer">{roles.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}</select></Field>
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
