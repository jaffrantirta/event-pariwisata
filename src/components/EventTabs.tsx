import Link from "next/link";

export function EventTabs({ id, active }: { id: number; active: "edit" | "schedule" | "participants" }) {
  const tabs = [
    { key: "edit", href: `/dashboard/events/${id}`, label: "Detail" },
    { key: "schedule", href: `/dashboard/events/${id}/schedule`, label: "Jadwal" },
    { key: "participants", href: `/dashboard/events/${id}/participants`, label: "Peserta" },
  ] as const;
  return (
    <div className="mb-5 flex gap-1 border-b border-slate-200">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${active === t.key ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
