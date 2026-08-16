import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteTakeImage, isUpload, replaceTakeImage, takeImageExtension } from "@/lib/uploads";
import { deleteCachedFrames, deleteSelectedFrame, saveSelectedFrame } from "@/lib/extract";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; takeId: string }> },
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id, takeId } = await params;
  const take = await db.take.findFirst({ where: { id: takeId, jobId: id } });
  if (!take) return NextResponse.json({ error: "Take não encontrado" }, { status: 404 });

  const form = await req.formData();
  const file = form.get("file");
  if (!isUpload(file) || !takeImageExtension(file as File)) {
    return NextResponse.json({ error: "Manda um JPG, PNG ou WebP" }, { status: 400 });
  }

  const imagePath = await replaceTakeImage(id, takeId, file as File, take.imagePath);
  await deleteCachedFrames(id, takeId, "photo");
  await deleteSelectedFrame(id, takeId);

  const extra: { upscalePhotoPath?: null; hiresPath?: null } = {};
  if (take.upscalePhotoPath) {
    await deleteTakeImage(take.upscalePhotoPath);
    extra.upscalePhotoPath = null;
  }
  if (take.hiresPath && !take.styledPath) {
    await deleteTakeImage(take.hiresPath);
    extra.hiresPath = null;
  }

  if (take.selectedFrame != null) {
    try {
      await saveSelectedFrame(id, takeId, imagePath, take.selectedFrame);
    } catch {
      // a escolha fica; o JPEG volta a gerar quando abrirem o quadro
    }
  }

  const saved = await db.take.update({
    where: { id: takeId },
    data: { imagePath, ...extra },
  });

  revalidatePath(`/admin/jobs/${id}`);
  return NextResponse.json({ take: saved });
}
