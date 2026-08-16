"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";

export function UploadTakes({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    list.forEach((file) => form.append("files", file));
    const res = await fetch(`/api/jobs/${jobId}/takes`, { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      setError("Não deu para subir. Tenta de novo.");
      return;
    }
    router.refresh();
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        send(e.dataTransfer.files);
      }}
      className={
        drag
          ? "flex cursor-pointer flex-col items-center gap-3 border border-[#e8c56b] bg-[#e8c56b]/10 px-6 py-10 text-center"
          : "flex cursor-pointer flex-col items-center gap-3 border border-dashed border-[#f3eee6]/20 px-6 py-10 text-center hover:border-[#d4b483]"
      }
    >
      <Upload size={22} className="text-[#d4b483]" />
      <span className="text-sm text-[#f3eee6]">
        {busy ? "Subindo contact sheets…" : "Solta os contact sheets aqui, na ordem do storyboard"}
      </span>
      <span className="text-xs text-[#9a9186]">JPG, PNG ou WebP · um arquivo = um take 2×2</span>
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        disabled={busy}
        onChange={(e) => {
          if (e.target.files) send(e.target.files);
          e.target.value = "";
        }}
      />
      {error ? <span className="text-sm text-red-300">{error}</span> : null}
    </label>
  );
}
