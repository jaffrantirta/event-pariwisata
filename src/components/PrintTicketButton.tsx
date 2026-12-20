"use client";

export function PrintTicketButton({ className = "btn" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`${className} no-print`}>
      🖨 Cetak / Simpan PDF
    </button>
  );
}
