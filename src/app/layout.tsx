import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: { default: "EventWisata — Sistem Informasi Pengelolaan Event Pariwisata", template: "%s · EventWisata" },
  description: "Temukan, daftar, dan kelola event pariwisata: festival budaya, pameran, konser musik, dan upacara adat.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="no-print border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} EventWisata · Tugas SIM Pariwisata Kelompok 2
        </footer>
      </body>
    </html>
  );
}
