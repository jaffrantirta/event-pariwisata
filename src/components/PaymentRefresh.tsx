"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Sepulang dari Midtrans, muat ulang data beberapa kali sampai webhook diterima (maks. 1 menit). */
export function PaymentRefresh() {
  const router = useRouter();
  useEffect(() => {
    let left = 15;
    const timer = setInterval(() => {
      router.refresh();
      if (--left <= 0) clearInterval(timer);
    }, 4000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
