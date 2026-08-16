"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ContactSheet } from "@/components/contact-sheet";
import { TakeToolbar } from "@/components/take-toolbar";
import { TakeVersions, type StyledVersion } from "@/components/take-versions";

type Comment = {
  id: string;
  frame: number | null;
  author: string;
  body: string;
  createdAt: string;
};

export function StudioTake({
  takeId,
  jobId,
  number,
  canUp,
  canDown,
  hasStyle,
  hasStyled,
  imageSrc,
  styledSrc,
  styledPath,
  selectedFrame,
  comments,
  versions,
}: {
  takeId: string;
  jobId: string;
  number: number;
  canUp: boolean;
  canDown: boolean;
  hasStyle: boolean;
  hasStyled: boolean;
  imageSrc: string;
  styledSrc: string | null;
  styledPath: string | null;
  selectedFrame: number | null;
  comments: Comment[];
  versions: StyledVersion[];
}) {
  const pad = String(number).padStart(2, "0");
  const [bust, setBust] = useState(0);
  const [photoBust, setPhotoBust] = useState(0);
  const [styledBust, setStyledBust] = useState(0);
  const [ready, setReady] = useState(hasStyled);
  const [generating, setGenerating] = useState(false);

  const liveStyled = ready || styledSrc ? `/api/files/${takeId}?kind=styled&t=${bust}` : null;

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <TakeToolbar
          takeId={takeId}
          jobId={jobId}
          number={number}
          canUp={canUp}
          canDown={canDown}
          hasStyle={hasStyle}
          hasStyled={ready || hasStyled}
          onBusy={setGenerating}
          onGenerated={() => {
            const t = Date.now();
            setReady(true);
            setBust(t);
            setStyledBust(t);
          }}
          onPhotoReplaced={() => {
            const t = Date.now();
            setBust(t);
            setPhotoBust(t);
          }}
        />
      </div>
      <div className="relative">
        {generating ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0b0a09]/75">
            <Loader2 size={28} className="animate-spin text-[#d4b483]" />
            <p className="text-xs uppercase tracking-[0.18em] text-[#d4b483]">
              A gerar ilustração do take {pad}…
            </p>
          </div>
        ) : null}
        <ContactSheet
          takeId={takeId}
          number={number}
          imageSrc={imageSrc}
          styledSrc={liveStyled}
          cacheBust={bust}
          forcePhoto={photoBust}
          forceStyled={styledBust}
          selectedFrame={selectedFrame}
          comments={comments}
        />
      </div>
      <TakeVersions
        takeId={takeId}
        jobId={jobId}
        activePath={styledPath}
        versions={versions}
        onRestored={() => {
          const t = Date.now();
          setReady(true);
          setBust(t);
          setStyledBust(t);
        }}
      />
    </div>
  );
}
