"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isLoggedIn } from "@/lib/auth";
import { deleteSelectedFrame, saveSelectedFrame } from "@/lib/extract";
import { parsePickOrder, syncPickOrder } from "@/lib/pick-order";
import { deleteTakeImage } from "@/lib/uploads";

async function jobByToken(token: string) {
  const job = await db.job.findUnique({
    where: { token },
    include: { takes: true },
  });
  if (!job) throw new Error("Storyboard não encontrado");
  if (await isLoggedIn()) return job;
  if (job.pin) {
    const jar = await cookies();
    if (jar.get(`zeep_g_${token}`)?.value !== "1") {
      throw new Error("PIN necessário");
    }
  }
  return job;
}

export async function unlockGallery(formData: FormData) {
  const token = String(formData.get("token") || "");
  const pin = String(formData.get("pin") || "").trim();
  const job = await db.job.findUnique({ where: { token } });
  if (!job) throw new Error("Storyboard não encontrado");
  if (job.pin && job.pin !== pin) {
    redirect(`/g/${token}?pin=1`);
  }
  const jar = await cookies();
  jar.set(`zeep_g_${token}`, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(`/g/${token}`);
}

export async function selectFrame(token: string, takeId: string, frame: number) {
  const job = await jobByToken(token);
  const take = job.takes.find((t) => t.id === takeId);
  if (!take) throw new Error("Take não encontrado");
  if (frame < 0 || frame > 3) throw new Error("Quadro inválido");

  const next = take.selectedFrame === frame ? null : frame;

  if (take.upscalePhotoPath) await deleteTakeImage(take.upscalePhotoPath);
  if (take.upscaleStyledPath) await deleteTakeImage(take.upscaleStyledPath);

  await db.take.update({
    where: { id: takeId },
    data: {
      selectedFrame: next,
      upscalePhotoPath: null,
      upscaleStyledPath: null,
    },
  });

  if (next == null) {
    await deleteSelectedFrame(job.id, takeId);
  } else {
    await saveSelectedFrame(job.id, takeId, take.imagePath, next);
  }

  const selectedIds = job.takes
    .map((t) => (t.id === takeId ? { ...t, selectedFrame: next } : t))
    .filter((t) => t.selectedFrame != null)
    .sort((a, b) => a.number - b.number)
    .map((t) => t.id);

  await db.job.update({
    where: { id: job.id },
    data: { pickOrder: JSON.stringify(syncPickOrder(job.pickOrder, selectedIds)) },
  });

  revalidatePath(`/g/${token}`);
  revalidatePath(`/admin/jobs/${job.id}`);
}

export async function reorderPicks(token: string, ids: string[]) {
  const job = await jobByToken(token);
  const selected = new Set(job.takes.filter((t) => t.selectedFrame != null).map((t) => t.id));
  if (ids.length !== selected.size || ids.some((id) => !selected.has(id))) {
    throw new Error("Ordem inválida");
  }
  if (parsePickOrder(job.pickOrder).join(",") === ids.join(",")) return;

  await db.job.update({
    where: { id: job.id },
    data: { pickOrder: JSON.stringify(ids) },
  });
  revalidatePath(`/g/${token}`);
  revalidatePath(`/admin/jobs/${job.id}`);
}

export async function addComment(
  token: string,
  takeId: string,
  frame: number | null,
  body: string,
) {
  const job = await jobByToken(token);
  const take = job.takes.find((t) => t.id === takeId);
  if (!take) throw new Error("Take não encontrado");
  const text = body.trim();
  if (!text) throw new Error("Comentário vazio");
  if (frame != null && (frame < 0 || frame > 3)) throw new Error("Quadro inválido");

  await db.comment.create({
    data: {
      takeId,
      frame,
      author: "cliente",
      body: text,
    },
  });
  revalidatePath(`/g/${token}`);
  revalidatePath(`/admin/jobs/${job.id}`);
}
