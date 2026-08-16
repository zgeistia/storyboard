"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronDown, ImageUp, Loader2, Trash2 } from "lucide-react";
import { deleteTake, moveTake } from "@/actions/jobs";

export function TakeToolbar({
  takeId,
  jobId,
  number,
  canUp,
  canDown,
  hasStyle,
  hasStyled,
  onBusy,
  onGenerated,
  onPhotoReplaced,
}: {
  takeId: string;
  jobId: string;
  number: number;
  canUp: boolean;
  canDown: boolean;
  hasStyle: boolean;
  hasStyled: boolean;
  onBusy?: (busy: boolean) => void;
  onGenerated?: () => void;
  onPhotoReplaced?: () => void;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const pad = String(number).padStart(2, "0");
  const [open, setOpen] = useState(false);
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState<"off" | "generate" | "replace">("off");
  const [log, setLog] = useState("");
  const [error, setError] = useState("");
  const locked = busy !== "off";

  async function generateIllustration() {
    if (locked || !hasStyle) return;
    setError("");
    setBusy("generate");
    onBusy?.(true);
    setLog(`A gerar ilustração do take ${pad}…`);
    try {
      const res = await fetch(`/api/jobs/${jobId}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ takeId, extraPrompt: extra.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; styledPath?: string };
      if (!res.ok) {
        setLog("");
        setError(json.error || `Falha na ilustração (${res.status}).`);
        return;
      }
      setLog(`Ilustração do take ${pad} gerada.`);
      setOpen(false);
      onGenerated?.();
      router.refresh();
    } catch (err) {
      setLog("");
      setError(err instanceof Error ? err.message : "Falha na ilustração.");
    } finally {
      setBusy("off");
      onBusy?.(false);
    }
  }

  async function replaceRealPhoto(file: File) {
    if (locked) return;
    setError("");
    setBusy("replace");
    setLog(`A substituir foto real do take ${pad}…`);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/jobs/${jobId}/takes/${takeId}`, {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLog("");
        setError(json.error || `Falha ao substituir (${res.status}).`);
        return;
      }
      setLog(`Foto real do take ${pad} atualizada.`);
      onPhotoReplaced?.();
      router.refresh();
    } catch (err) {
      setLog("");
      setError(err instanceof Error ? err.message : "Falha ao substituir a foto.");
    } finally {
      setBusy("off");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          disabled={locked}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void replaceRealPhoto(file);
          }}
        />
        <button
          type="button"
          disabled={locked}
          title="Troca só a foto real deste take (contact sheet), não a ilustração"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 border border-[#f3eee6]/15 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#f3eee6] hover:border-[#d4b483] disabled:opacity-40"
        >
          {busy === "replace" ? <Loader2 size={12} className="animate-spin" /> : <ImageUp size={12} />}
          Substituir real
        </button>
        <div className="relative">
          <div className="flex">
            <button
              type="button"
              disabled={locked || !hasStyle}
              title={!hasStyle ? "Sobe a imagem de estilo primeiro" : "Gera ou regenera a ilustração deste take"}
              onClick={generateIllustration}
              className="inline-flex items-center gap-2 bg-[#d4b483] px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#141210] disabled:opacity-40"
            >
              {busy === "generate" ? <Loader2 size={12} className="animate-spin" /> : null}
              {busy === "generate" ? "Gerando…" : hasStyled ? "Gerar de novo" : "Gerar ilustração"}
            </button>
            <button
              type="button"
              disabled={locked || !hasStyle}
              title="Ajuste opcional do prompt"
              onClick={() => {
                setError("");
                setOpen((v) => !v);
              }}
              className="border-l border-[#141210]/20 bg-[#d4b483] px-2 py-2 text-[#141210] disabled:opacity-40"
              aria-expanded={open}
              aria-label="Ajuste opcional do prompt"
            >
              <ChevronDown size={14} className={open ? "rotate-180 transition" : "transition"} />
            </button>
          </div>
          {open ? (
            <div className="absolute right-0 top-full z-20 mt-1 w-72 border border-[#f3eee6]/15 bg-[#141210] p-3 shadow-lg">
              <label className="mb-2 block text-[10px] uppercase tracking-[0.16em] text-[#d4b483]">
                Ajuste opcional
              </label>
              <textarea
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                rows={3}
                disabled={locked}
                placeholder="Ex.: mais contraste, menos granulação, manter o barril à esquerda…"
                className="w-full border border-[#f3eee6]/15 bg-[#0b0a09] px-3 py-2 text-sm text-[#f3eee6] outline-none placeholder:text-[#9a9186] focus:border-[#d4b483] disabled:opacity-50"
              />
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={locked || !hasStyle}
                  onClick={generateIllustration}
                  className="inline-flex items-center gap-2 bg-[#d4b483] px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#141210] disabled:opacity-40"
                >
                  {busy === "generate" ? <Loader2 size={12} className="animate-spin" /> : null}
                  {busy === "generate" ? "Gerando…" : "Gerar"}
                </button>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => setOpen(false)}
                  className="px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#9a9186] hover:text-[#f3eee6] disabled:opacity-40"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <form action={moveTake.bind(null, takeId, jobId, "up")}>
          <button
            type="submit"
            disabled={!canUp || locked}
            className="p-2 text-[#9a9186] hover:text-[#f3eee6] disabled:opacity-30"
            aria-label="Subir take"
          >
            <ArrowUp size={16} />
          </button>
        </form>
        <form action={moveTake.bind(null, takeId, jobId, "down")}>
          <button
            type="submit"
            disabled={!canDown || locked}
            className="p-2 text-[#9a9186] hover:text-[#f3eee6] disabled:opacity-30"
            aria-label="Descer take"
          >
            <ArrowDown size={16} />
          </button>
        </form>
        <form
          action={deleteTake.bind(null, takeId, jobId)}
          onSubmit={(e) => {
            if (locked || !confirm("Apagar este take?")) e.preventDefault();
          }}
        >
          <button type="submit" disabled={locked} className="p-2 text-[#9a9186] hover:text-red-300 disabled:opacity-30" aria-label="Apagar take">
            <Trash2 size={16} />
          </button>
        </form>
      </div>
      {locked || log ? (
        <p className="inline-flex max-w-sm items-center gap-2 text-right text-[11px] text-[#d4b483]">
          {locked ? <Loader2 size={12} className="shrink-0 animate-spin" /> : null}
          {log || `A gerar ilustração do take ${pad}…`}
        </p>
      ) : null}
      {error ? <p className="max-w-sm text-right text-[11px] text-red-300">{error}</p> : null}
    </div>
  );
}
