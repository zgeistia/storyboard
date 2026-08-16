"use client";

import { Trash2 } from "lucide-react";
import { deleteJob } from "@/actions/jobs";

export function DeleteJobButton({
  jobId,
  compact = false,
}: {
  jobId: string;
  compact?: boolean;
}) {
  return (
    <form
      action={deleteJob.bind(null, jobId)}
      onClick={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        if (!confirm("Apagar este storyboard inteiro e todos os takes?")) e.preventDefault();
      }}
    >
      <button
        type="submit"
        className={
          compact
            ? "p-2 text-[#9a9186] hover:text-red-300"
            : "text-xs uppercase tracking-[0.16em] text-[#9a9186] hover:text-red-300"
        }
        aria-label="Excluir storyboard"
        title="Excluir storyboard"
      >
        {compact ? <Trash2 size={16} /> : "Apagar storyboard"}
      </button>
    </form>
  );
}
