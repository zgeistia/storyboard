"use client";

import { useTransition } from "react";
import { ContactSheet } from "@/components/contact-sheet";
import { SelectedPicks } from "@/components/selected-picks";
import { DownloadAllButton } from "@/components/download-all-button";
import { addComment, selectFrame } from "@/actions/gallery";
import { sortByPickOrder } from "@/lib/pick-order";

type Take = {
  id: string;
  number: number;
  selectedFrame: number | null;
  styledPath: string | null;
  comments: {
    id: string;
    frame: number | null;
    author: string;
    body: string;
    createdAt: string;
  }[];
};

export function ClientGallery({
  token,
  title,
  clientName,
  takes,
  pickOrder,
}: {
  token: string;
  title: string;
  clientName: string;
  takes: Take[];
  pickOrder?: string | null;
}) {
  const [pending, start] = useTransition();
  const chosen = takes.filter((t) => t.selectedFrame != null).length;
  const picks = sortByPickOrder(
    takes.filter((t) => t.selectedFrame != null),
    pickOrder,
  ).map((t) => ({
    id: t.id,
    number: t.number,
    selectedFrame: t.selectedFrame as number,
    styledPath: t.styledPath,
  }));

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-[#f3eee6]/10 pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#d4b483]">ZEEP · storyboard</p>
            <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl sm:text-5xl">{title}</h1>
            <p className="mt-3 text-[#9a9186]">{clientName}</p>
          </div>
          {takes.length > 0 ? <DownloadAllButton token={token} /> : null}
        </div>
        <p className="mt-4 text-sm text-[#f3eee6]">
          Escolhe <strong>uma</strong> das quatro em cada take. O storyboard vai montando do lado.
          Arrasta as escolhas para mudar a ordem. Pode comentar o take inteiro ou só um quadro.
        </p>
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-[#9a9186]">
          {chosen} de {takes.length} takes com imagem escolhida
          {pending ? " · salvando…" : ""}
        </p>
      </header>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          {takes.length === 0 ? (
            <p className="text-[#9a9186]">Ainda não há contact sheets neste storyboard.</p>
          ) : (
            <div className="flex flex-col gap-10">
              {takes.map((take) => (
                <ContactSheet
                  key={take.id}
                  takeId={take.id}
                  number={take.number}
                  imageSrc={`/api/files/${take.id}?token=${token}`}
                  styledSrc={
                    take.styledPath ? `/api/files/${take.id}?token=${token}&kind=styled` : null
                  }
                  selectedFrame={take.selectedFrame}
                  comments={take.comments}
                  interactive
                  token={token}
                  onSelect={(frame) => {
                    start(async () => {
                      await selectFrame(token, take.id, frame);
                    });
                  }}
                  onComment={async (frame, body) => {
                    await addComment(token, take.id, frame, body);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="w-full shrink-0 lg:w-64">
          <SelectedPicks variant="client" token={token} picks={picks} />
        </div>
      </div>
    </main>
  );
}
