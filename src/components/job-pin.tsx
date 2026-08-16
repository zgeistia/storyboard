"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, Copy, Pencil } from "lucide-react";
import { updateJobPin } from "@/actions/jobs";

export function JobPin({ jobId, pin }: { jobId: string; pin: string | null }) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(pin ?? "");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!editing) setValue(pin ?? "");
  }, [pin, editing]);

  async function copy() {
    if (!pin) return;
    await navigator.clipboard.writeText(pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function save(next: string) {
    start(async () => {
      await updateJobPin(jobId, next);
      setEditing(false);
    });
  }

  return (
    <div
      className={`mt-4 border bg-[#0b0a09] px-4 py-3 ${
        pin ? "border-[#d4b483]/35" : "border-[#f3eee6]/10"
      }`}
    >
      <p
        className={`text-[10px] uppercase tracking-[0.2em] ${
          pin ? "text-[#d4b483]" : "text-[#9a9186]"
        }`}
      >
        PIN do cliente
      </p>

      {editing ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
            placeholder="Sem PIN"
            disabled={pending}
            className="min-w-[8rem] flex-1 border border-[#f3eee6]/15 bg-[#141210] px-3 py-2 font-[family-name:var(--font-serif)] text-2xl tracking-[0.18em] text-[#f3eee6] outline-none focus:border-[#d4b483] disabled:opacity-40"
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => save(value)}
            className="bg-[#d4b483] px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#141210] disabled:opacity-40"
          >
            {pending ? "A guardar…" : "Guardar"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => save("")}
            className="border border-[#f3eee6]/15 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#9a9186] hover:border-[#d4b483] disabled:opacity-40"
          >
            Limpar PIN
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setValue(pin ?? "");
              setEditing(false);
            }}
            className="text-[10px] uppercase tracking-[0.16em] text-[#9a9186] hover:text-[#f3eee6] disabled:opacity-40"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          {pin ? (
            <p className="font-[family-name:var(--font-serif)] text-3xl tracking-[0.18em] text-[#f3eee6]">
              {pin}
            </p>
          ) : (
            <p className="text-sm text-[#9a9186]">Sem PIN — o link abre direto</p>
          )}
          <div className="flex items-center gap-2">
            {pin ? (
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-2 border border-[#f3eee6]/15 px-3 py-2 text-[10px] uppercase tracking-[0.16em] hover:border-[#d4b483]"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copiado" : "Copiar PIN"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setValue(pin ?? "");
                setEditing(true);
              }}
              className="inline-flex items-center gap-2 border border-[#f3eee6]/15 px-3 py-2 text-[10px] uppercase tracking-[0.16em] hover:border-[#d4b483]"
            >
              <Pencil size={14} />
              {pin ? "Alterar" : "Definir PIN"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
