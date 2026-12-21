import Link from "next/link";
import { getCurrentUser, roleLabel } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";

export async function Navbar() {
  const user = await getCurrentUser();
  const staff = user && user.role !== "visitor";
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-brand-700">
          🌴 EventWisata
        </Link>
        <nav className="ml-4 hidden items-center gap-4 text-sm text-slate-600 sm:flex">
          <Link href="/events" className="hover:text-brand-700">Jelajahi Event</Link>
          {user?.role === "visitor" && <Link href="/my-registrations" className="hover:text-brand-700">Pendaftaran Saya</Link>}
          {staff && <Link href="/dashboard" className="hover:text-brand-700">Dashboard</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm">
          {user ? (
            <>
              <span className="hidden text-right leading-tight sm:block">
                <span className="block font-medium">{user.name}</span>
                <span className="block text-xs text-slate-500">{roleLabel[user.role]}</span>
              </span>
              <form action={logoutAction}>
                <button className="btn-outline">Keluar</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-outline">Masuk</Link>
              <Link href="/register" className="btn">Daftar</Link>
            </>
          )}
        </div>
      </div>
      {/* nav mobile */}
      <nav className="flex gap-4 border-t border-slate-100 px-4 py-2 text-sm text-slate-600 sm:hidden">
        <Link href="/events">Event</Link>
        {user?.role === "visitor" && <Link href="/my-registrations">Pendaftaran Saya</Link>}
        {staff && <Link href="/dashboard">Dashboard</Link>}
      </nav>
    </header>
  );
}
