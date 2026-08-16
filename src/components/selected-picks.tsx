"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, GripVertical, Maximize2, X } from "lucide-react";
import { frameLabel } from "@/lib/frames";
import { reorderPicks } from "@/actions/gallery";

type Pick = {
  id: string;
  number: number;
  selectedFrame: number;
  hiresPath?: string | null;
  styledPath?: string | null;
  upscalePhotoPath?: string | null;
  upscaleStyledPath?: string | null;
};

export function SelectedPicks({
  picks,
  token,
  jobId,
  variant = "admin",
}: {
  picks: Pick[];
  token?: string;
  jobId?: string;
  variant?: "admin" | "client";
}) {
  const router = useRouter();
  const isStudio = variant === "admin";
  const [view, setView] = useState<"photo" | "styled">("photo");
  const [hold, setHold] = useState(4);
  const [fade, setFade] = useState(1);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [items, setItems] = useState(picks);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ src: string; title: string } | null>(null);
  const itemsRef = useRef(items);
  const dragIndexRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const hasStyled = items.some((p) => p.styledPath);

  useEffect(() => {
    setItems(picks);
    itemsRef.current = picks;
  }, [picks]);

  function src(pick: Pick, source: "photo" | "styled") {
    const q = new URLSearchParams();
    if (token) q.set("token", token);
    q.set("source", source);
    return `/api/files/${pick.id}/frame/${pick.selectedFrame}?${q.toString()}`;
  }

  function upscaleHref(pick: Pick, kind: "photo" | "styled") {
    return `/api/files/${pick.id}?kind=${kind === "styled" ? "upscale-styled" : "upscale-photo"}`;
  }

  function storyboardHref(kind: "photo" | "styled") {
    if (!token) return "#";
    return `/api/storyboard/${token}?kind=${kind}`;
  }

  function upscaleOf(pick: Pick, kind: "photo" | "styled") {
    return kind === "styled" ? pick.upscaleStyledPath : pick.upscalePhotoPath;
  }

  async function downloadMp4(kind: "photo" | "styled") {
    if (!token) return;
    setError("");
    setBusy(kind === "styled" ? "Gerando MP4 ilustração…" : "Gerando MP4 real…");
    const url = `/api/storyboard/${token}/video?kind=${kind}&hold=${hold}&fade=${fade}`;
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setError(json.error || "Não deu para gerar o MP4.");
      setBusy("");
      return;
    }
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `storyboard-${kind === "styled" ? "ilustracao" : "real"}.mp4`;
    a.click();
    URL.revokeObjectURL(href);
    setBusy("");
  }

  async function upscaleOne(takeId: string, kind: "photo" | "styled") {
    if (!jobId) return;
    const res = await fetch(`/api/jobs/${jobId}/upscale`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ takeId, kind }),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(json.error || "Falha no 4K.");
    }
  }

  async function upscaleBatch(kind: "photo" | "styled") {
    const targets = items.filter((p) => (kind === "styled" ? p.styledPath : true));
    if (!targets.length) return;
    setError("");
    try {
      for (let i = 0; i < targets.length; i++) {
        setBusy(`4K ${kind === "styled" ? "ilustração" : "real"} ${i + 1}/${targets.length}…`);
        await upscaleOne(targets[i].id, kind);
      }
      setBusy("");
      router.refresh();
    } catch (err) {
      setBusy("");
      setError(err instanceof Error ? err.message : "Falha no 4K.");
      router.refresh();
    }
  }

  function moveItem(from: number, to: number) {
    if (from === to || from < 0 || to < 0) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      itemsRef.current = next;
      return next;
    });
    dragIndexRef.current = to;
    setDragIndex(to);
  }

  async function persistOrder() {
    if (!token) return;
    const ids = itemsRef.current.map((p) => p.id);
    if (ids.join(",") === picks.map((p) => p.id).join(",")) return;
    try {
      await reorderPicks(token, ids);
    } catch {
      setError("Não deu para guardar a ordem.");
      setItems(picks);
    }
  }

  return (
    <aside className="border border-[#f3eee6]/10 bg-[#12100e]">
      <div className="border-b border-[#f3eee6]/10 px-4 py-3">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#d4b483]">Storyboard</p>
        <p className="mt-1 text-xs text-[#9a9186]">
          {items.length === 0
            ? isStudio
              ? "As extraídas aparecem aqui. Arrasta para ordenar."
              : "As escolhas aparecem aqui. Arrasta para ordenar."
            : `${items.length} na sequência · arrasta para ordenar · clica para ampliar`}
        </p>
      </div>

      {items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-[#9a9186]">Nenhuma selecionada ainda.</p>
      ) : (
        <>
          {hasStyled ? (
            <div className="flex gap-1 px-3 pt-3">
              <button
                type="button"
                onClick={() => setView("photo")}
                className={
                  view === "photo"
                    ? "bg-[#d4b483] px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#141210]"
                    : "border border-[#f3eee6]/15 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#9a9186]"
                }
              >
                Real
              </button>
              <button
                type="button"
                onClick={() => setView("styled")}
                className={
                  view === "styled"
                    ? "bg-[#d4b483] px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#141210]"
                    : "border border-[#f3eee6]/15 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#9a9186]"
                }
              >
                Ilustração
              </button>
            </div>
          ) : null}

          {token ? (
            <div className="flex flex-col gap-1 px-3 pt-3">
              <a
                href={storyboardHref("photo")}
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#9a9186] hover:text-[#e8c56b]"
              >
                <Download size={12} />
                Baixar storyboard real
              </a>
              {hasStyled ? (
                <a
                  href={storyboardHref("styled")}
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#9a9186] hover:text-[#e8c56b]"
                >
                  <Download size={12} />
                  Baixar storyboard ilustração
                </a>
              ) : null}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="text-[10px] uppercase tracking-[0.12em] text-[#9a9186]">
                  Imagem (s)
                  <input
                    type="number"
                    min={1}
                    max={30}
                    step={0.5}
                    value={hold}
                    onChange={(e) => setHold(Number(e.target.value))}
                    className="mt-1 w-full border border-[#f3eee6]/15 bg-[#0b0a09] px-2 py-1 text-sm text-[#f3eee6]"
                  />
                </label>
                <label className="text-[10px] uppercase tracking-[0.12em] text-[#9a9186]">
                  Fade (s)
                  <input
                    type="number"
                    min={0.2}
                    max={5}
                    step={0.1}
                    value={fade}
                    onChange={(e) => setFade(Number(e.target.value))}
                    className="mt-1 w-full border border-[#f3eee6]/15 bg-[#0b0a09] px-2 py-1 text-sm text-[#f3eee6]"
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => downloadMp4("photo")}
                className="mt-2 border border-[#f3eee6]/15 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#f3eee6] hover:border-[#d4b483] disabled:opacity-40"
              >
                Gerar MP4 real
              </button>
              {hasStyled ? (
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => downloadMp4("styled")}
                  className="mt-1 border border-[#f3eee6]/15 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#f3eee6] hover:border-[#d4b483] disabled:opacity-40"
                >
                  Gerar MP4 ilustração
                </button>
              ) : null}

              {isStudio && jobId ? (
                <>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => upscaleBatch("photo")}
                    className="mt-3 bg-[#d4b483] px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#141210] disabled:opacity-40"
                  >
                    Upscale 4K real
                  </button>
                  {hasStyled ? (
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => upscaleBatch("styled")}
                      className="mt-1 border border-[#d4b483]/40 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#d4b483] disabled:opacity-40"
                    >
                      Upscale 4K ilustração
                    </button>
                  ) : null}
                </>
              ) : null}

              {busy ? <p className="mt-2 text-[11px] text-[#d4b483]">{busy}</p> : null}
              {error ? <p className="mt-2 text-[11px] text-red-300">{error}</p> : null}
            </div>
          ) : error ? (
            <p className="px-3 pt-3 text-[11px] text-red-300">{error}</p>
          ) : null}

          <ol className="flex flex-col gap-3 p-3">
            {items.map((pick, index) => {
              const source = view === "styled" && pick.styledPath ? "styled" : "photo";
              const fourK = upscaleOf(pick, source);
              return (
                <li
                  key={`${pick.id}-${pick.selectedFrame}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", pick.id);
                    draggingRef.current = true;
                    dragIndexRef.current = index;
                    setDragIndex(index);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    const from = dragIndexRef.current;
                    if (from == null || from === index) return;
                    moveItem(from, index);
                  }}
                  onDrop={(e) => e.preventDefault()}
                  onDragEnd={() => {
                    dragIndexRef.current = null;
                    setDragIndex(null);
                    void persistOrder();
                    requestAnimationFrame(() => {
                      draggingRef.current = false;
                    });
                  }}
                  className={`cursor-grab border border-transparent active:cursor-grabbing ${
                    dragIndex === index ? "opacity-50" : ""
                  }`}
                >
                  <p className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-[#9a9186]">
                    <GripVertical size={12} className="shrink-0 text-[#d4b483]" />
                    {String(index + 1).padStart(2, "0")} · Take {String(pick.number).padStart(2, "0")} ·{" "}
                    {frameLabel(pick.selectedFrame)}
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src(pick, source)}
                    alt={`Take ${pick.number} selecionada`}
                    className="block w-full cursor-zoom-in"
                    draggable={false}
                    onClick={() => {
                      if (draggingRef.current) return;
                      setPreview({
                        src: src(pick, source),
                        title: `Take ${String(pick.number).padStart(2, "0")} · ${source === "styled" ? "Ilustração" : "Real"}`,
                      });
                    }}
                  />
                  {isStudio && pick.hiresPath ? (
                    <a
                      href={`/api/files/${pick.id}?kind=hires`}
                      download={`take-${String(pick.number).padStart(2, "0")}-2k.jpg`}
                      className="mt-1 inline-block text-[10px] uppercase tracking-[0.16em] text-[#e8c56b]"
                    >
                      Baixar 2K convertido
                    </a>
                  ) : null}
                  {isStudio && jobId ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {fourK ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setPreview({
                                src: upscaleHref(pick, source),
                                title: `Take ${String(pick.number).padStart(2, "0")} · 4K ${source === "styled" ? "ilustração" : "real"}`,
                              })
                            }
                            className="inline-flex items-center gap-1 border border-[#f3eee6]/15 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#f3eee6] hover:border-[#d4b483]"
                          >
                            <Maximize2 size={11} />
                            Ver 4K
                          </button>
                          <a
                            href={upscaleHref(pick, source)}
                            download={`take-${String(pick.number).padStart(2, "0")}-4k-${source === "styled" ? "ilustracao" : "real"}.jpg`}
                            className="inline-flex items-center gap-1 border border-[#f3eee6]/15 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#f3eee6] hover:border-[#d4b483]"
                          >
                            <Download size={11} />
                            Baixar 4K
                          </a>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={!!busy || (source === "styled" && !pick.styledPath)}
                          onClick={async () => {
                            setError("");
                            setBusy(`4K take ${String(pick.number).padStart(2, "0")}…`);
                            try {
                              await upscaleOne(pick.id, source);
                              setBusy("");
                              router.refresh();
                            } catch (err) {
                              setBusy("");
                              setError(err instanceof Error ? err.message : "Falha no 4K.");
                            }
                          }}
                          className="bg-[#d4b483] px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-[#141210] disabled:opacity-40"
                        >
                          Gerar 4K
                        </button>
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </>
      )}

      {preview ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreview(null)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 text-[#f3eee6]"
            onClick={() => setPreview(null)}
            aria-label="Fechar"
          >
            <X size={22} />
          </button>
          <div className="max-h-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#d4b483]">{preview.title}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} alt={preview.title} className="max-h-[85vh] w-auto max-w-full" />
          </div>
        </div>
      ) : null}
    </aside>
  );
}
