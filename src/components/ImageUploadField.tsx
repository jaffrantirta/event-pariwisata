"use client";

import { useEffect, useRef, useState } from "react";

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function ImageUploadField({ currentImageUrl }: { currentImageUrl?: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activePreview = previewUrl ?? (removed ? null : currentImageUrl ?? null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      setError("Format gambar harus JPG, PNG, atau WebP.");
      e.target.value = "";
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Ukuran gambar maksimal 3 MB.");
      e.target.value = "";
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setFileName(file.name);
    setRemoved(false);
  }

  function handleClearSelection() {
    if (inputRef.current) inputRef.current.value = "";
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFileName(null);
    setError(null);
  }

  function handleRemoveCurrent() {
    handleClearSelection();
    setRemoved(true);
  }

  return (
    <div className="block">
      <span className="label">Gambar poster event (opsional)</span>
      {removed && !previewUrl && <input type="hidden" name="removeImage" value="1" />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-gradient-to-br from-brand-600/10 to-teal-400/10 sm:w-52">
          {activePreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={activePreview} alt="Pratinjau poster event" className="h-full w-full object-cover" />
          ) : (
            <span className="px-3 text-center text-xs text-slate-500">Belum ada gambar</span>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <input
            ref={inputRef}
            name="imageFile"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
            className="block w-full text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
          />
          <p className="text-xs text-slate-500">
            Format JPG, PNG, atau WebP. Maksimal 3 MB. Gambar disimpan di database.
          </p>
          {fileName && (
            <p className="text-xs font-medium text-brand-700">Dipilih: {fileName}</p>
          )}
          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">{error}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {previewUrl && (
              <button type="button" onClick={handleClearSelection} className="btn-outline !px-3 !py-1.5 text-xs">
                Batalkan pilihan
              </button>
            )}
            {activePreview && !previewUrl && (
              <button type="button" onClick={handleRemoveCurrent} className="btn-danger">
                Hapus gambar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
