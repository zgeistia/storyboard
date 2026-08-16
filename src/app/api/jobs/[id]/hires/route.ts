import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { convertSelectedTo2k, hiresRelPath, saveGenerated } from "@/lib/nano-banana";
import { saveSelectedFrame, selectedRelPath } from "@/lib/extract";
import { readTakeImage } from "@/lib/uploads";

export const maxDuration = 300;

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

  const { takeId } = (await req.json()) as { takeId?: string };
  const take = takeId
    ? await db.take.findFirst({ where: { id: takeId, jobId: id } })
    : null;
  if (!take || take.selectedFrame == null) {
    return NextResponse.json({ error: "Take sem seleção" }, { status: 400 });
  }

  const source = take.styledPath || take.imagePath;
  await saveSelectedFrame(id, take.id, source, take.selectedFrame);
  const still = selectedRelPath(id, take.id);
  await readTakeImage(still);

  try {
    const buffer = await convertSelectedTo2k(still, job.styleRefPath);
    const rel = await saveGenerated(hiresRelPath(id, take.id), buffer);
    await db.take.update({ where: { id: take.id }, data: { hiresPath: rel } });
    return NextResponse.json({ ok: true, hiresPath: rel });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha no 2K";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
