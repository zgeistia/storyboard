import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { convertContactSheetStyle, saveGenerated, styledRelPath } from "@/lib/nano-banana";
import { deleteCachedFrames } from "@/lib/extract";
import {
  newVersionKey,
  preserveActiveStyledVersion,
  VERSION_STYLED,
} from "@/lib/take-versions";

export const maxDuration = 300;
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const jar = await cookies();
  if (!(await isAdminToken(jar.get("zeep_admin")?.value))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const job = await db.job.findUnique({ where: { id } });
  if (!job) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  if (!job.styleRefPath) {
    return NextResponse.json({ error: "Sobe a imagem de estilo primeiro" }, { status: 400 });
  }

  let takeId = "";
  let extraPrompt = "";
  try {
    const body = (await req.json()) as { takeId?: unknown; extraPrompt?: unknown };
    takeId = typeof body.takeId === "string" ? body.takeId : "";
    extraPrompt = typeof body.extraPrompt === "string" ? body.extraPrompt : "";
  } catch {
    return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  }
  if (!takeId) return NextResponse.json({ error: "takeId ausente" }, { status: 400 });

  const take = await db.take.findFirst({ where: { id: takeId, jobId: id } });
  if (!take) return NextResponse.json({ error: "Take não encontrado" }, { status: 404 });

  const extra = extraPrompt.trim().slice(0, 2000);

  try {
    const buffer = await convertContactSheetStyle(take.imagePath, job.styleRefPath, extra || undefined);
    await preserveActiveStyledVersion(take);
    const rel = await saveGenerated(styledRelPath(id, take.id, newVersionKey()), buffer);
    await deleteCachedFrames(id, take.id, "styled");
    await db.$transaction([
      db.takeVersion.create({
        data: {
          takeId: take.id,
          kind: VERSION_STYLED,
          path: rel,
          extraPrompt: extra || null,
        },
      }),
      db.take.update({ where: { id: take.id }, data: { styledPath: rel } }),
    ]);
    revalidatePath(`/admin/jobs/${id}`);
    return NextResponse.json({ ok: true, styledPath: rel });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha na conversão";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
