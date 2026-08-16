"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteTakeImage } from "@/lib/uploads";
import { deleteSelectedFrame } from "@/lib/extract";
import { parsePickOrder } from "@/lib/pick-order";

export async function createJob(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") || "").trim();
  const clientName = String(formData.get("clientName") || "").trim();
  const pin = String(formData.get("pin") || "").trim();
  if (!title || !clientName) throw new Error("Preenche título e cliente");

  const job = await db.job.create({
    data: {
      title,
      clientName,
      pin: pin || null,
      token: randomBytes(6).toString("base64url"),
    },
  });

  revalidatePath("/admin");
  redirect(`/admin/jobs/${job.id}`);
}

export async function deleteJob(jobId: string) {
  await requireAdmin();
  const takes = await db.take.findMany({ where: { jobId }, include: { versions: true } });
  await Promise.all(
    takes.map((t) =>
      Promise.all([
        deleteTakeImage(t.imagePath),
        t.styledPath ? deleteTakeImage(t.styledPath) : Promise.resolve(),
        t.hiresPath ? deleteTakeImage(t.hiresPath) : Promise.resolve(),
        t.upscalePhotoPath ? deleteTakeImage(t.upscalePhotoPath) : Promise.resolve(),
        t.upscaleStyledPath ? deleteTakeImage(t.upscaleStyledPath) : Promise.resolve(),
        ...t.versions.map((v) => deleteTakeImage(v.path)),
        deleteSelectedFrame(jobId, t.id),
      ]),
    ),
  );
  await db.job.delete({ where: { id: jobId } });
  revalidatePath("/admin");
  redirect("/admin");
}

export async function deleteTake(takeId: string, jobId: string) {
  await requireAdmin();
  const take = await db.take.findUnique({ where: { id: takeId }, include: { versions: true } });
  if (!take) return;
  await deleteTakeImage(take.imagePath);
  if (take.styledPath) await deleteTakeImage(take.styledPath);
  if (take.hiresPath) await deleteTakeImage(take.hiresPath);
  if (take.upscalePhotoPath) await deleteTakeImage(take.upscalePhotoPath);
  if (take.upscaleStyledPath) await deleteTakeImage(take.upscaleStyledPath);
  await Promise.all(take.versions.map((v) => deleteTakeImage(v.path)));
  await deleteSelectedFrame(jobId, takeId);
  await db.take.delete({ where: { id: takeId } });
  const job = await db.job.findUnique({ where: { id: jobId } });
  if (job?.pickOrder) {
    await db.job.update({
      where: { id: jobId },
      data: { pickOrder: JSON.stringify(parsePickOrder(job.pickOrder).filter((id) => id !== takeId)) },
    });
  }
  revalidatePath(`/admin/jobs/${jobId}`);
}

export async function moveTake(takeId: string, jobId: string, direction: "up" | "down") {
  await requireAdmin();
  const take = await db.take.findUnique({ where: { id: takeId } });
  if (!take) return;
  const swapNumber = direction === "up" ? take.number - 1 : take.number + 1;
  const other = await db.take.findFirst({ where: { jobId, number: swapNumber } });
  if (!other) return;

  await db.$transaction([
    db.take.update({ where: { id: take.id }, data: { number: -1 } }),
    db.take.update({ where: { id: other.id }, data: { number: take.number } }),
    db.take.update({ where: { id: take.id }, data: { number: other.number } }),
  ]);
  revalidatePath(`/admin/jobs/${jobId}`);
}

export async function updateJobPin(jobId: string, pin: string) {
  await requireAdmin();
  const job = await db.job.findUnique({ where: { id: jobId } });
  if (!job) throw new Error("Storyboard não encontrado");
  await db.job.update({
    where: { id: jobId },
    data: { pin: pin.trim() || null },
  });
  revalidatePath(`/admin/jobs/${jobId}`);
}

export async function reorderTakes(jobId: string, ids: string[]) {
  await requireAdmin();
  const takes = await db.take.findMany({ where: { jobId } });
  const known = new Set(takes.map((t) => t.id));
  if (ids.length !== known.size || ids.some((id) => !known.has(id))) {
    throw new Error("Ordem inválida");
  }

  await db.$transaction([
    ...ids.map((id, i) => db.take.update({ where: { id }, data: { number: -(i + 1) } })),
    ...ids.map((id, i) => db.take.update({ where: { id }, data: { number: i + 1 } })),
  ]);
  revalidatePath(`/admin/jobs/${jobId}`);
}
