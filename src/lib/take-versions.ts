import { randomBytes } from "crypto";
import { db } from "@/lib/db";

export const VERSION_STYLED = "styled";
export const VERSION_UPSCALE_STYLED = "upscale-styled";
export const VERSION_UPSCALE_PHOTO = "upscale-photo";

export function newVersionKey() {
  return randomBytes(6).toString("hex");
}

async function preservePath(takeId: string, kind: string, path: string | null) {
  if (!path) return;
  const existing = await db.takeVersion.findFirst({
    where: { takeId, kind, path },
    select: { id: true },
  });
  if (existing) return;
  await db.takeVersion.create({
    data: { takeId, kind, path },
  });
}

export async function preserveActiveStyledVersion(take: { id: string; styledPath: string | null }) {
  await preservePath(take.id, VERSION_STYLED, take.styledPath);
}

export async function preserveActiveUpscaleVersion(
  take: { id: string; upscaleStyledPath: string | null; upscalePhotoPath: string | null },
  kind: "photo" | "styled",
) {
  const versionKind = kind === "styled" ? VERSION_UPSCALE_STYLED : VERSION_UPSCALE_PHOTO;
  const path = kind === "styled" ? take.upscaleStyledPath : take.upscalePhotoPath;
  await preservePath(take.id, versionKind, path);
}
