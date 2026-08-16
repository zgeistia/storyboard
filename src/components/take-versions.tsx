"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type StyledVersion = {
  id: string;
  path: string;
  extraPrompt: string | null;
  createdAt: string;
};

export function TakeVersions({
  takeId,
  jobId,
  activePath,
  versions,
  onRestored,
}: {
  takeId: string;
  jobId: string;
  activePath: string | null;
  versions: StyledVersion[];
  onRestored?: () => void;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [currentPath, setCurrentPath] = useState(activePath);

  useEffect(() => {
    setCurrentPath(activePath);
  }, [activePath]);

  if (!versions.length) return null;

  async function useVersion(versionId: string) {
    if (busyId) return;
    setError("");
    setBusyId(versionId);
    try {
      const res = await fetch(`/api/jobs/${jobId}/takes/${takeId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ versionId }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; styledPath?: string };
      if (!res.ok) {
        setError(json.error || `Falha ao restaurar (${res.status}).`);
        return;
      }
      if (json.styledPath) setCurrentPath(json.styledPath);
      onRestored?.();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao restaurar.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="mt-3 border border-[#f3eee6]/10 p-3">
      <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-[#d4b483]">
        Versões da ilustração
      </p>
      <div className="flex flex-wrap gap-2">
        {versions.map((version) => {
          const active = !!currentPath && version.path === currentPath;
          const extra = version.extraPrompt?.trim() || "";
          return (
            <div
              key={version.id}
              className={cn(
                "w-40 border p-2",
                active ? "border-[#d4b483]" : "border-[#f3eee6]/15",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/files/${takeId}?kind=styled&version=${version.id}`}
                alt=""
                className="aspect-video w-full object-cover"
              />
              <p className="mt-1.5 text-[10px] text-[#9a9186]">
                {new Date(version.createdAt).toLocaleString("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
              {extra ? (
                <p className="mt-0.5 truncate text-[11px] text-[#f3eee6]" title={extra}>
                  {extra}
                </p>
              ) : null}
              {active ? (
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-[#d4b483]">Atual</p>
              ) : (
                <button
                  type="button"
                  disabled={!!busyId}
                  onClick={() => void useVersion(version.id)}
                  className="mt-1.5 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-[#d4b483] hover:text-[#f3eee6] disabled:opacity-40"
                >
                  {busyId === version.id ? <Loader2 size={10} className="animate-spin" /> : null}
                  Usar esta
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error ? <p className="mt-2 text-[11px] text-red-300">{error}</p> : null}
    </div>
  );
}
