import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { UploadTakes } from "@/components/upload-takes";
import { CopyLink } from "@/components/copy-link";
import { StudioTake } from "@/components/studio-take";
import { DeleteJobButton } from "@/components/delete-job-button";
import { StyleStudio } from "@/components/style-studio";
import { SelectedPicks } from "@/components/selected-picks";
import { DraggableTakes } from "@/components/draggable-takes";
import { JobPin } from "@/components/job-pin";
import { DownloadAllButton } from "@/components/download-all-button";
import { sortByPickOrder } from "@/lib/pick-order";

export const dynamic = "force-dynamic";

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await db.job.findUnique({
    where: { id },
    include: {
      takes: {
        orderBy: { number: "asc" },
        include: { comments: { orderBy: { createdAt: "asc" } }, versions: { orderBy: { createdAt: "desc" } } },
      },
    },
  });
  if (!job) notFound();

  const chosen = job.takes.filter((t) => t.selectedFrame != null).length;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#d4b483]">{job.clientName}</p>
          <h1 className="mt-2 font-[family-name:var(--font-serif)] text-4xl">{job.title}</h1>
          <p className="mt-3 text-sm text-[#9a9186]">
            Storyboard · {job.takes.length} takes · {chosen} escolhas do cliente
          </p>
          <JobPin jobId={job.id} pin={job.pin} />
        </div>
        <div className="flex flex-col items-end gap-2">
          {job.takes.length > 0 ? <DownloadAllButton token={job.token} /> : null}
          <CopyLink token={job.token} />
          <DeleteJobButton jobId={job.id} />
        </div>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <StyleStudio
            jobId={job.id}
            hasStyle={!!job.styleRefPath}
            takes={job.takes.map((t) => ({
              id: t.id,
              number: t.number,
              styledPath: t.styledPath,
              selectedFrame: t.selectedFrame,
              hiresPath: t.hiresPath,
            }))}
          />
          <UploadTakes jobId={job.id} />

          <DraggableTakes jobId={job.id} ids={job.takes.map((t) => t.id)}>
            {job.takes.map((take, index) => (
              <StudioTake
                key={take.id}
                takeId={take.id}
                jobId={job.id}
                number={take.number}
                canUp={index > 0}
                canDown={index < job.takes.length - 1}
                hasStyle={!!job.styleRefPath}
                hasStyled={!!take.styledPath}
                imageSrc={`/api/files/${take.id}`}
                styledSrc={take.styledPath ? `/api/files/${take.id}?kind=styled` : null}
                styledPath={take.styledPath}
                selectedFrame={take.selectedFrame}
                comments={take.comments.map((c) => ({
                  id: c.id,
                  frame: c.frame,
                  author: c.author,
                  body: c.body,
                  createdAt: c.createdAt.toISOString(),
                }))}
                versions={take.versions
                  .filter((v) => v.kind === "styled")
                  .map((v) => ({
                    id: v.id,
                    path: v.path,
                    extraPrompt: v.extraPrompt,
                    createdAt: v.createdAt.toISOString(),
                  }))}
              />
            ))}
          </DraggableTakes>
        </div>

        <div className="w-full shrink-0 lg:w-72">
          <SelectedPicks
            token={job.token}
            jobId={job.id}
            variant="admin"
            picks={sortByPickOrder(
              job.takes.filter((t) => t.selectedFrame != null),
              job.pickOrder,
            ).map((t) => ({
              id: t.id,
              number: t.number,
              selectedFrame: t.selectedFrame as number,
              hiresPath: t.hiresPath,
              styledPath: t.styledPath,
              upscalePhotoPath: t.upscalePhotoPath,
              upscaleStyledPath: t.upscaleStyledPath,
            }))}
          />
        </div>
      </div>
    </main>
  );
}
