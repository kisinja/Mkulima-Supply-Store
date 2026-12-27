"use client";

import { useRef, useState } from "react";
import { showToast } from "@/components/ui/Toaster";

type Kind = "logo" | "favicon" | "banner" | "about";

interface Props {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  kind: Kind;
  accept: string;
  /** Tailwind classes for the preview image, e.g. "h-16" or "h-24 w-full". */
  previewClass?: string;
}

export default function ImageField({
  label,
  hint,
  value,
  onChange,
  kind,
  accept,
  previewClass = "h-16",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/admin/settings/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      onChange(data.url as string);
      showToast("Image uploaded. Remember to save your changes.", "success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <p className="text-sm font-medium text-gray-800">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <div className="flex min-h-[4rem] min-w-[6rem] items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 p-2">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={label}
              className={`${previewClass} w-auto max-w-[16rem] object-contain`}
            />
          ) : (
            <span className="text-xs text-gray-400">No image</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-60"
          >
            {uploading ? "Uploading…" : value ? "Replace" : "Upload"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              disabled={uploading}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              Remove
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => void upload(e.target.files?.[0])}
        />
      </div>

      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
