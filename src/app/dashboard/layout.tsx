import Link from "next/link";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const items = [
    { href: "/dashboard", label: "Ringkasan" },
    { href: "/dashboard/events", label: "Event" },
    { href: "/dashboard/scan", label: "Scan Tiket" },
    { href: "/dashboard/reports", label: "Laporan" },
    ...(user.role === "admin"
      ? [
          { href: "/dashboard/categories", label: "Kategori" },
          { href: "/dashboard/locations", label: "Lokasi" },
          { href: "/dashboard/users", label: "Pengguna" },
        ]
      : []),
  ];
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row">
      <aside className="md:w-48 md:shrink-0">
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white hover:text-brand-700">
              {i.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
