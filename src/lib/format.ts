// Semua waktu event disimpan sebagai "jam dinding" lokasi event (WITA) tanpa konversi zona.
const TZ = "UTC";

export const rupiah = (n: number) =>
  n === 0 ? "Gratis" : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

/** Untuk total pendapatan: 0 tetap ditulis "Rp 0", bukan "Gratis" */
export const rupiahTotal = (n: number) => (n === 0 ? "Rp\u00a00" : rupiah(n));

/** Alamat tujuan setelah login: hanya path di dalam aplikasi, selain itu null */
export const safeNextPath = (next: string) => {
  if (!next.startsWith("/")) return null;
  // Diurai seperti di browser, sehingga "//situs.com" dan "/\situs.com" ikut terdeteksi.
  const base = "http://internal.invalid";
  return URL.canParse(next, base) && new URL(next, base).origin === base ? next : null;
};

export const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: TZ }).format(d);

export const fmtDateShort = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }).format(d);

export const fmtTime = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ })
    .format(d)
    .replace(".", ":");

export const fmtDateTime = (d: Date) => `${fmtDate(d)}, ${fmtTime(d)} WITA`;

/** "2026-12-20T19:00" (input datetime-local) -> Date jam dinding */
export const parseLocalInput = (v: string) => new Date(`${v.slice(0, 16)}:00Z`);

/** Date jam dinding -> nilai untuk <input type="datetime-local"> */
export const toLocalInput = (d: Date) => d.toISOString().slice(0, 16);

/** "Sekarang" dalam jam dinding WITA (UTC+8) */
export const nowWita = () => new Date(Date.now() + 8 * 3600 * 1000);

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);

/** Kode hasil scan/ketikan -> bentuk baku EVT-XXXXXX, atau null bila bukan kode e-tiket */
export const normalizeTicketCode = (v: string) => {
  const m = v.toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^(?:EVT)?([0-9A-Z]{6})$/);
  return m ? `EVT-${m[1]}` : null;
};

export const statusLabel = {
  draft: "Draf",
  published: "Terbit",
  cancelled: "Dibatalkan",
  pending: "Menunggu Konfirmasi",
  confirmed: "Terdaftar",
  checked_in: "Check-in",
} as const;

export const paymentStatusLabel = {
  pending: "Menunggu pembayaran",
  paid: "Lunas",
  failed: "Gagal",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
  refunded: "Dana dikembalikan",
} as const;

export const regStatusBadge = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  checked_in: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-500",
} as const;

/** Link peta manual, atau Google Maps dari koordinat bila link kosong */
export const mapLink = (url: string | null, lat: number | null, lng: number | null) =>
  url ?? (lat !== null && lng !== null ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : null);
