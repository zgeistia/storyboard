"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";

export function CopyLink({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const href = `/g/${token}`;

  async function copy() {
    const url = `${window.location.origin}${href}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 bg-[#d4b483] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#141210] hover:bg-[#e8c56b]"
      >
        <ExternalLink size={14} />
        Ver como o cliente
      </a>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 border border-[#f3eee6]/15 px-3 py-2 text-xs uppercase tracking-[0.16em] hover:border-[#d4b483]"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Link copiado" : "Copiar link"}
      </button>
    </div>
  );
}
