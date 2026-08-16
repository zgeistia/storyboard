import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { deleteCachedFrames } from "@/lib/extract";
import { VERSION_STYLED } from "@/lib/take-versions";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; takeId: string }> },
) {
  const { id, takeId } = await params;
  const jar = await cookies();
  if (!(await isAdminToken(jar.get("zeep_admin")?.value))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  let versionId = "";
  try {
    const body = (await req.json()) as { versionId?: unknown };
    versionId = typeof body.versionId === "string" ? body.versionId : "";
  } catch {
    return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  }
  if (!versionId) return NextResponse.json({ error: "versionId ausente" }, { status: 400 });

  const take = await db.take.findFirst({ where: { id: takeId, jobId: id } });
  if (!take) return NextResponse.json({ error: "Take não encontrado" }, { status: 404 });

  const version = await db.takeVersion.findFirst({
    where: { id: versionId, takeId, kind: VERSION_STYLED },
  });
  if (!version) return NextResponse.json({ error: "Versão não encontrada" }, { status: 404 });

  await deleteCachedFrames(id, takeId, "styled");
  await db.take.update({ where: { id: takeId }, data: { styledPath: version.path } });
  revalidatePath(`/admin/jobs/${id}`);
  return NextResponse.json({ ok: true, styledPath: version.path, versionId: version.id });
}
