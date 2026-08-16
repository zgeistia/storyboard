"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Check, Maximize2, X, Download } from "lucide-react";
import { cn } from "@/lib/cn";
import { FRAMES, frameLabel } from "@/lib/frames";

type Comment = {
  id: string;
  frame: number | null;
  author: string;
  body: string;
  createdAt: string;
};

type Props = {
  takeId: string;
  number: number;
  imageSrc: string;
  selectedFrame: number | null;
  comments: Comment[];
  interactive?: boolean;
  token?: string;
  styledSrc?: string | null;
  cacheBust?: number;
  forcePhoto?: number;
  forceStyled?: number;
  onSelect?: (frame: number) => void;
  onComment?: (frame: number | null, body: string) => Promise<void>;
};

export function ContactSheet({
  takeId,
  number,
  imageSrc,
  selectedFrame,
  comments,
  interactive = false,
  token,
  styledSrc,
  cacheBust,
  forcePhoto,
  forceStyled,
  onSelect,
  onComment,
}: Props) {
  const [open, setOpen] = useState<number | "take" | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [view, setView] = useState<"photo" | "styled">(styledSrc ? "styled" : "photo");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const takeComments = comments.filter((c) => c.frame == null);
  const pad = String(number).padStart(2, "0");

  function frame2k(frame: number, download = false) {
    const q = new URLSearchParams();
    if (token) q.set("token", token);
    q.set("source", view === "styled" && styledSrc ? "styled" : "photo");
    if (download) q.set("download", "1");
    if (cacheBust) q.set("t", String(cacheBust));
    return `/api/files/${takeId}/frame/${frame}?${q.toString()}`;
  }

  useEffect(() => {
    if (styledSrc) setView("styled");
  }, [styledSrc]);

  useEffect(() => {
    if (forcePhoto) setView("photo");
  }, [forcePhoto]);

  useEffect(() => {
    if (forceStyled) setView("styled");
  }, [forceStyled]);

  useEffect(() => {
    if (zoom == null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setZoom(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  async function submit() {
    if (!onComment || !draft.trim() || open == null) return;
    setSending(true);
    const frame = open === "take" ? null : open;
    await onComment(frame, draft.trim());
    setDraft("");
    setSending(false);
  }

  const thread = comments.filter((c) =>
    open === "take" ? c.frame == null : open != null && c.frame === open,
  );

  return (
    <article className="border border-[#f3eee6]/10 bg-[#12100e]">
      <header className="flex items-center justify-between px-5 py-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#d4b483]">Take {pad}</p>
          <p className="mt-1 text-sm text-[#9a9186]">
            {selectedFrame == null
              ? interactive
                ? "Clique numa das quatro imagens para escolher"
                : "Ainda sem escolha"
              : frameLabel(selectedFrame)}
          </p>
        </div>
        {interactive ? (
          <button
            type="button"
            onClick={() => setOpen(open === "take" ? null : "take")}
            className="inline-flex items-center gap-2 border border-[#f3eee6]/15 px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#f3eee6] hover:border-[#d4b483]"
          >
            <MessageSquare size={14} />
            Comentar take
            {takeComments.length ? (
              <span className="text-[#d4b483]">{takeComments.length}</span>
            ) : null}
          </button>
        ) : null}
      </header>

      {styledSrc ? (
        <div className="flex gap-1 px-5 pb-3">
          <button
            type="button"
            onClick={() => setView("photo")}
            className={
              view === "photo"
                ? "bg-[#d4b483] px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#141210]"
                : "border border-[#f3eee6]/15 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#9a9186]"
            }
          >
            Real
          </button>
          <button
            type="button"
            onClick={() => setView("styled")}
            className={
              view === "styled"
                ? "bg-[#d4b483] px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#141210]"
                : "border border-[#f3eee6]/15 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#9a9186]"
            }
          >
            Ilustração
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-1 bg-black p-1">
        {FRAMES.map((frame) => {
          const isSelected = selectedFrame === frame.id;
          const dim = selectedFrame != null && !isSelected;
          const count = comments.filter((c) => c.frame === frame.id).length;
          return (
            <div key={`${takeId}-${frame.id}`} className="relative aspect-video overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`${takeId}-${frame.id}-${view}-${cacheBust || 0}`}
                src={frame2k(frame.id)}
                alt={`Take ${pad} imagem ${frame.label}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                disabled={!interactive}
                onClick={() => onSelect?.(frame.id)}
                className={cn(
                  "absolute inset-0 transition",
                  interactive && "cursor-pointer hover:bg-white/10",
                  dim && "bg-black/50",
                  isSelected && "ring-[3px] ring-inset ring-[#e8c56b]",
                )}
                aria-label={`Imagem ${frame.label}, ${frame.pos}`}
              />
                {isSelected ? (
                  <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 bg-[#e8c56b] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#141210]">
                    <Check size={12} />
                    Selecionada
                  </span>
                ) : (
                  <span className="pointer-events-none absolute left-2 top-2 text-xs font-medium text-white/80 drop-shadow">
                    {frame.label}
                  </span>
                )}
                <div className="absolute bottom-2 left-2 z-10 flex gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoom(frame.id);
                    }}
                    className="inline-flex items-center gap-1 bg-black/70 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-white hover:bg-black/90"
                  >
                    <Maximize2 size={12} />
                    Ampliar
                  </button>
                  <a
                    href={frame2k(frame.id, true)}
                    download={`take-${pad}-quadro-${frame.label}-16x9.jpg`}
                    onClick={(e) => e.stopPropagation()}
                    title="Baixar este quadro 16:9"
                    className="inline-flex items-center gap-1 bg-black/70 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-white hover:bg-black/90"
                  >
                    <Download size={12} />
                    Baixar
                  </a>
                </div>
                {interactive ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(open === frame.id ? null : frame.id);
                    }}
                    className="absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 bg-black/70 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-white hover:bg-black/90"
                  >
                    <MessageSquare size={12} />
                    {count || "Comentar"}
                  </button>
                ) : count ? (
                  <span className="absolute bottom-2 right-2 bg-black/70 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-white">
                    {count} comentário{count > 1 ? "s" : ""}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

      {open != null && interactive ? (
        <div className="border-t border-[#f3eee6]/10 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4b483]">
            {open === "take" ? "Comentário no take inteiro" : `Comentário na imagem ${FRAMES[open].label}`}
          </p>
          <ul className="mt-3 space-y-3">
            {thread.length === 0 ? (
              <li className="text-sm text-[#9a9186]">Nenhum comentário ainda.</li>
            ) : (
              thread.map((c) => (
                <li key={c.id} className="text-sm leading-relaxed text-[#f3eee6]">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#9a9186]">
                    {c.author} · {new Date(c.createdAt).toLocaleString("pt-BR")}
                  </span>
                  <p className="mt-1">{c.body}</p>
                </li>
              ))
            )}
          </ul>
          <div className="mt-4 flex flex-col gap-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder={
                open === "take"
                  ? "Fala do take inteiro…"
                  : "Fala só desta imagem…"
              }
              className="w-full border border-[#f3eee6]/15 bg-[#0b0a09] px-3 py-2 text-sm outline-none focus:border-[#d4b483]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={sending || !draft.trim()}
                onClick={submit}
                className="bg-[#d4b483] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#141210] disabled:opacity-40"
              >
                {sending ? "Enviando…" : "Enviar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(null);
                  setDraft("");
                }}
                className="px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#9a9186]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      ) : !interactive && comments.length > 0 ? (
        <div className="border-t border-[#f3eee6]/10 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4b483]">Comentários do cliente</p>
          <ul className="mt-3 space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="text-sm leading-relaxed">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#9a9186]">
                  {c.frame == null ? "Take inteiro" : frameLabel(c.frame)} ·{" "}
                  {new Date(c.createdAt).toLocaleString("pt-BR")}
                </span>
                <p className="mt-1">{c.body}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {zoom != null ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoom(null)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 text-white"
            onClick={() => setZoom(null)}
            aria-label="Fechar"
          >
            <X size={28} />
          </button>
          <p className="absolute left-4 top-4 text-xs uppercase tracking-[0.2em] text-[#d4b483]">
            Take {pad} · imagem {FRAMES[zoom].label} · 2K 16:9
          </p>
          <a
            href={frame2k(zoom, true)}
            download={`take-${pad}-quadro-${FRAMES[zoom].label}-16x9.jpg`}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-16 top-4 inline-flex items-center gap-1 text-xs uppercase tracking-[0.16em] text-white hover:text-[#e8c56b]"
          >
            <Download size={16} />
            Baixar
          </a>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`zoom-${takeId}-${zoom}-${view}-${cacheBust || 0}`}
            src={frame2k(zoom)}
            alt={`Take ${pad} imagem ${FRAMES[zoom].label} em 2K`}
            className="max-h-[92vh] max-w-[92vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </article>
  );
}
