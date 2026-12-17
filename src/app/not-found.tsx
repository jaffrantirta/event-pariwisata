import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <h1 className="mt-3 text-xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-slate-500">Alamat yang kamu buka tidak ada, atau event tersebut sudah dihapus.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href="/" className="btn">Ke beranda</Link>
        <Link href="/events" className="btn-outline">Jelajahi event</Link>
      </div>
    </div>
  );
}
