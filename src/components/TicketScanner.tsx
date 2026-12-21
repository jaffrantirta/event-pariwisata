"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatOneDReader,
  RGBLuminanceSource,
} from "@zxing/library";
import jsQR from "jsqr";
import type { ScanResult } from "@/lib/actions";

const tone = {
  ok: "border-emerald-300 bg-emerald-50 text-emerald-900",
  used: "border-amber-300 bg-amber-50 text-amber-900",
  invalid: "border-red-300 bg-red-50 text-red-900",
} as const;
const icon = { ok: "✓", used: "!", invalid: "✕" } as const;

const SCAN_EVERY = 150; // ms
const SAME_CODE_GAP = 2500; // QR yang masih di depan kamera tidak diproses dua kali

/** Baca QR, lalu barcode garis (CODE 128). E-tiket memuat keduanya dengan isi yang sama. */
function createDecoder() {
  const bars = new MultiFormatOneDReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128]]]));
  return ({ data, width, height }: ImageData): string | null => {
    const qr = jsQR(data, width, height, { inversionAttempts: "dontInvert" })?.data;
    if (qr) return qr;
    const gray = new Uint8ClampedArray(width * height);
    for (let i = 0; i < gray.length; i++) gray[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) >> 2;
    try {
      return bars.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(gray, width, height)))).getText();
    } catch {
      return null; // tidak ada barcode di gambar ini
    }
  };
}

const cameraError = (e: unknown) => {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError") return "Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau ketik kode tiket di bawah.";
  if (name === "NotFoundError") return "Kamera tidak ditemukan. Ketik kode tiket di bawah.";
  return "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera, atau ketik kode tiket di bawah.";
};

export function TicketScanner({ checkIn }: { checkIn: (code: string) => Promise<ScanResult> }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const busyRef = useRef(false);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [camError, setCamError] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [manual, setManual] = useState("");

  async function submit(code: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setResult(null);
    try {
      const r = await checkIn(code);
      setResult(r);
      navigator.vibrate?.(r.status === "ok" ? 120 : [80, 60, 80]);
    } catch {
      setResult({ status: "invalid", title: "Gagal menghubungi server", detail: "Periksa koneksi internet, lalu scan lagi." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });

  useEffect(() => {
    if (!on) return;
    const video = videoRef.current!;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const decode = createDecoder();
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let last = { code: "", at: 0 };

    const tick = () => {
      if (stopped) return;
      if (!busyRef.current && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0) {
        const scale = Math.min(1, 1024 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = decode(img);
        if (code) {
          const isNew = code !== last.code || Date.now() - last.at > SAME_CODE_GAP;
          last = { code, at: Date.now() };
          if (isNew) {
            void submitRef.current(code).finally(() => {
              last.at = Date.now(); // jeda dihitung sejak hasil tampil, bukan sejak dikirim
            });
          }
        }
      }
      timer = setTimeout(tick, SCAN_EVERY);
    };

    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.srcObject = s;
        await video.play();
        tick();
      } catch (e) {
        if (stopped) return;
        setCamError(cameraError(e));
        setOn(false);
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
  }, [on]);

  function start() {
    // Browser hanya menyediakan kamera di HTTPS atau localhost.
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError("Kamera hanya bisa dipakai lewat alamat HTTPS. Ketik kode tiket di bawah.");
      return;
    }
    setCamError("");
    setOn(true);
  }

  return (
    <section className="card space-y-4 p-4">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-slate-900">
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        {on ? (
          <div className="pointer-events-none absolute inset-x-[8%] inset-y-[18%] rounded-xl border-4 border-white/80" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <button type="button" className="btn" onClick={start}>Nyalakan kamera</button>
          </div>
        )}
        {/* Di atas gambar kamera supaya hasil selalu terlihat di layar ponsel */}
        <div aria-live="assertive" className="absolute inset-x-2 bottom-2">
          {busy && <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">Memeriksa tiket…</p>}
          {result && (
            <div className={`flex items-center gap-3 rounded-lg border px-4 py-3 ${tone[result.status]}`}>
              <span aria-hidden className="text-3xl font-bold">{icon[result.status]}</span>
              <div>
                <p className="text-lg font-bold">{result.title}</p>
                <p className="text-sm">{result.detail}</p>
              </div>
            </div>
          )}
        </div>
      </div>
      {on && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Arahkan kamera ke QR atau barcode e-tiket.</p>
          <button type="button" className="btn-outline" onClick={() => setOn(false)}>Matikan kamera</button>
        </div>
      )}
      {camError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{camError}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!manual.trim()) return;
          void submit(manual).then(() => setManual(""));
        }}
      >
        <label htmlFor="ticket-code" className="label">Atau ketik kode tiket</label>
        <div className="flex gap-2">
          <input
            id="ticket-code"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="EVT-XXXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            className="input font-mono"
          />
          <button className="btn" disabled={busy}>Periksa</button>
        </div>
      </form>
    </section>
  );
}
