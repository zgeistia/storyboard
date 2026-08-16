import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";

export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

const TAKE_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export function takeImageExtension(file: { name?: string; type?: string }) {
  const fromName = path.extname(file.name || "").toLowerCase();
  if (TAKE_IMAGE_EXTS.has(fromName)) return fromName === ".jpeg" ? ".jpg" : fromName;
  if (file.type === "image/png") return ".png";
  if (file.type === "image/webp") return ".webp";
  if (file.type === "image/jpeg") return ".jpg";
  return null;
}

export async function saveTakeImage(jobId: string, takeId: string, file: File) {
  const dir = path.join(UPLOAD_ROOT, jobId);
  await mkdir(dir, { recursive: true });
  const ext = takeImageExtension(file) || path.extname(file.name).toLowerCase() || ".jpg";
  const filename = `${takeId}${ext}`;
  const full = path.join(dir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(full, buffer);
  return `${jobId}/${filename}`;
}

export async function replaceTakeImage(jobId: string, takeId: string, file: File, previousPath?: string) {
  const imagePath = await saveTakeImage(jobId, takeId, file);
  if (previousPath && previousPath !== "pending" && previousPath !== imagePath) {
    await deleteTakeImage(previousPath);
  }
  return imagePath;
}

export async function readTakeImage(imagePath: string) {
  const full = path.join(UPLOAD_ROOT, imagePath);
  return readFile(full);
}

export async function deleteTakeImage(imagePath: string) {
  try {
    await unlink(path.join(UPLOAD_ROOT, imagePath));
  } catch {
    // arquivo já pode ter sido removido
  }
}

export function isUpload(value: FormDataEntryValue | null): value is Blob {
  return !!value && typeof value === "object" && "arrayBuffer" in value && "size" in value && (value as Blob).size > 0;
}

export async function saveBlob(relPath: string, file: Blob) {
  const dir = path.join(UPLOAD_ROOT, path.dirname(relPath));
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(UPLOAD_ROOT, relPath), Buffer.from(await file.arrayBuffer()));
  return relPath;
}

export function mimeFromPath(imagePath: string) {
  const ext = path.extname(imagePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}
