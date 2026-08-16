import Link from "next/link";
import { db } from "@/lib/db";
import { DeleteJobButton } from "@/components/delete-job-button";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const jobs = await db.job.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      takes: {
        select: {
          id: true,
          selectedFrame: true,
          comments: { select: { id: true } },
        },
      },
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#d4b483]">Estúdio</p>
          <h1 className="mt-2 font-[family-name:var(--font-serif)] text-4xl">Storyboards</h1>
        </div>
        <Link
          href="/admin/jobs/new"
          className="bg-[#d4b483] px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#141210]"
        >
          Novo storyboard
        </Link>
      </div>

      {jobs.length === 0 ? (
        <p className="border border-dashed border-[#f3eee6]/15 px-6 py-16 text-center text-[#9a9186]">
          Nenhum storyboard ainda. Cria um, sobe os contact sheets na ordem dos takes e libera para o
          cliente.
        </p>
      ) : (
        <ul className="divide-y divide-[#f3eee6]/10 border border-[#f3eee6]/10">
          {jobs.map((job) => {
            const chosen = job.takes.filter((t) => t.selectedFrame != null).length;
            const comments = job.takes.reduce((n, t) => n + t.comments.length, 0);
            return (
              <li key={job.id} className="flex items-center gap-2 px-3 hover:bg-white/5">
                <Link href={`/admin/jobs/${job.id}`} className="flex min-w-0 flex-1 items-center justify-between gap-4 py-4 pl-2">
                  <div className="min-w-0">
                    <p className="truncate text-lg text-[#f3eee6]">{job.title}</p>
                    <p className="text-sm text-[#9a9186]">{job.clientName}</p>
                  </div>
                  <p className="shrink-0 text-xs uppercase tracking-[0.14em] text-[#9a9186]">
                    {job.takes.length} takes · {chosen} escolhas · {comments} comentários
                  </p>
                </Link>
                <DeleteJobButton jobId={job.id} compact />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
