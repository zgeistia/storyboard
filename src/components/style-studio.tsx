"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Take = { id: string; number: number; styledPath: string | null; selectedFrame: number | null; hiresPath: string | null };

export function StyleStudio({
  jobId,
  hasStyle,
  takes,
}: {
  jobId: string;
  hasStyle: boolean;
  takes: Take[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(takes.map((t) => t.id));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(hasStyle ? `/api/jobs/${jobId}/style` : "");
  const ready = hasStyle || !!preview;

  useEffect(() => {
    setPreview(hasStyle ? `/api/jobs/${jobId}/style?t=${Date.now()}` : "");
  }, [hasStyle, jobId]);

  async function uploadStyle(file: File) {
    setError("");
    setBusy("Salvando estilo…");
    const local = URL.createObjectURL(file);
    setPreview(local);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/jobs/${jobId}/style`, {
      method: "POST",
      body: form,
      credentials: "include",
    });
    setBusy("");
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setError(json.error || `Não deu para subir o estilo (${res.status}).`);
      setPreview(hasStyle ? `/api/jobs/${jobId}/style?t=${Date.now()}` : "");
      return;
    }
    router.refresh();
  }

  async function convertBatch() {
    if (!selected.length) return;
    setError("");
    for (let i = 0; i < selected.length; i++) {
      setBusy(`Convertendo estilo ${i + 1}/${selected.length}…`);
      const res = await fetch(`/api/jobs/${jobId}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ takeId: selected[i] }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setError(json.error || "Falha na conversão. Confere a GEMINI_API_KEY no .env.");
        setBusy("");
        router.refresh();
        return;
      }
    }
    setBusy("");
    router.refresh();
  }

  const picked = takes.filter((t) => t.selectedFrame != null);
  async function convertHires() {
    if (!picked.length) return;
    setError("");
    for (let i = 0; i < picked.length; i++) {
      setBusy(`2K da selecionada ${i + 1}/${picked.length}…`);
      const res = await fetch(`/api/jobs/${jobId}/hires`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ takeId: picked[i].id }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setError(json.error || "Falha no 2K.");
        setBusy("");
        router.refresh();
        return;
      }
    }
    setBusy("");
    router.refresh();
  }

  function toggle(id: string) {
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  return (
    <section className="mb-8 border border-[#f3eee6]/10 p-5">
      <p className="text-[11px] uppercase tracking-[0.28em] text-[#d4b483]">Nano Banana · só estúdio</p>
      <p className="mt-2 text-sm text-[#9a9186]">
        Sobe a referência de estilo, marca os takes e converte em lote. O cliente só vê real + ilustração e
        escolhe. Depois você manda as selecionadas para 2K 16:9.
      </p>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files[0];
          if (file) uploadStyle(file);
        }}
        className="mt-4 flex cursor-pointer flex-col items-center gap-2 border border-dashed border-[#f3eee6]/20 px-4 py-6 text-center hover:border-[#d4b483]"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Estilo" className="h-28 w-28 object-cover" />
        ) : null}
        <span className="text-xs uppercase tracking-[0.16em] text-[#f3eee6]">
          {preview ? "Trocar estilo" : "Solta ou clica para mandar a imagem de estilo"}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={!!busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadStyle(file);
            e.target.value = "";
          }}
        />
      </label>

      <div className="mt-4 flex flex-wrap gap-2">
        {takes.map((take) => (
          <label key={take.id} className="inline-flex items-center gap-2 text-xs text-[#f3eee6]">
            <input
              type="checkbox"
              checked={selected.includes(take.id)}
              onChange={() => toggle(take.id)}
            />
            Take {String(take.number).padStart(2, "0")}
            {take.styledPath ? <span className="text-[#d4b483]">ok</span> : null}
          </label>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!!busy || !ready || !selected.length}
          onClick={convertBatch}
          className="bg-[#d4b483] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#141210] disabled:opacity-40"
        >
          Converter estilo em lote
        </button>
        <button
          type="button"
          disabled={!!busy || !picked.length}
          onClick={convertHires}
          className="border border-[#f3eee6]/15 px-4 py-2 text-xs uppercase tracking-[0.16em] disabled:opacity-40"
        >
          Selecionadas → 2K 16:9
        </button>
      </div>
      {busy ? <p className="mt-3 text-sm text-[#d4b483]">{busy}</p> : null}
      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
    </section>
  );
}
