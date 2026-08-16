"use client";

import { useState } from "react";
import { Download } from "lucide-react";

export function DownloadAllButton({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/storyboard/${token}/all`, { credentials: "include" });
      if (!res.ok) return;
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = "storyboard-tudo.zip";
      a.click();
      URL.revokeObjectURL(href);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={busy}
      className="inline-flex items-center gap-2 bg-[#d4b483] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#141210] hover:bg-[#e8c56b] disabled:cursor-wait disabled:opacity-70"
    >
      <Download size={14} />
      {busy ? "A preparar ZIP…" : "Baixar tudo"}
    </button>
  );
}
