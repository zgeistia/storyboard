import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import sharp from "sharp";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { extractSelectedFrame } from "@/lib/extract";
import { saveGenerated, upscaleRelPath, upscaleStillTo4k } from "@/lib/nano-banana";
import {
  newVersionKey,
  preserveActiveUpscaleVersion,
  VERSION_UPSCALE_PHOTO,
  VERSION_UPSCALE_STYLED,
} from "@/lib/take-versions";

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

  const body = (await req.json()) as { takeId?: string; kind?: string };
  const kind = body.kind === "styled" ? "styled" : "photo";
  const take = body.takeId
    ? await db.take.findFirst({ where: { id: body.takeId, jobId: id } })
    : null;
  if (!take || take.selectedFrame == null) {
    return NextResponse.json({ error: "Take sem seleção" }, { status: 400 });
  }

  const source = kind === "styled" ? take.styledPath : take.imagePath;
  if (!source) {
    return NextResponse.json(
      { error: kind === "styled" ? "Ainda não há ilustração neste take" : "Sem imagem real" },
      { status: 400 },
    );
  }

  try {
    const still = await extractSelectedFrame(source, take.selectedFrame);
    const generated = await upscaleStillTo4k({ bytes: still, mime: "image/jpeg" }, kind);
    const fourK = await sharp(generated)
      .resize(3840, 2160, {
        fit: "cover",
        withoutEnlargement: false,
        kernel: sharp.kernel.lanczos3,
      })
      .jpeg({ quality: 92 })
      .toBuffer();
    const rel = await saveGenerated(upscaleRelPath(id, take.id, kind, newVersionKey()), fourK);
    await preserveActiveUpscaleVersion(take, kind);
    const versionKind = kind === "styled" ? VERSION_UPSCALE_STYLED : VERSION_UPSCALE_PHOTO;
    await db.$transaction([
      db.takeVersion.create({
        data: { takeId: take.id, kind: versionKind, path: rel },
      }),
      db.take.update({
        where: { id: take.id },
        data: kind === "styled" ? { upscaleStyledPath: rel } : { upscalePhotoPath: rel },
      }),
    ]);
    return NextResponse.json({ ok: true, path: rel, kind });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha no 4K";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
