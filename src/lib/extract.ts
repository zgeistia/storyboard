import path from "path";
import sharp from "sharp";
import { mkdir, readFile, stat, unlink, writeFile } from "fs/promises";
import { UPLOAD_ROOT } from "@/lib/uploads";

// Windows/libvips can return the previous file when the decode cache keys collide.
sharp.cache(false);

let extractQueue: Promise<unknown> = Promise.resolve();

function enqueueExtract<T>(fn: () => Promise<T>): Promise<T> {
  const run = extractQueue.then(fn, fn);
  extractQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function region(width: number, height: number, frame: number) {
  const inset = 3;
  const fw = Math.floor(width / 2);
  const fh = Math.floor(height / 2);
  const col = frame % 2;
  const row = Math.floor(frame / 2);
  return {
    left: col * fw + inset,
    top: row * fh + inset,
    width: fw - inset * 2,
    height: fh - inset * 2,
  };
}

export function selectedRelPath(jobId: string, takeId: string) {
  return `${jobId}/selecionadas/${takeId}.jpg`;
}

export function frame2kRelPath(jobId: string, takeId: string, frame: number, source = "photo") {
  return `${jobId}/frames/${takeId}_${frame}_${source}_2k_16x9_cover.jpg`;
}

async function extractFrame2kUnlocked(imagePath: string, frame: number) {
  const input = path.join(UPLOAD_ROOT, imagePath);
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height) throw new Error("Imagem sem tamanho");
  const buffer = await sharp(input)
    .extract(region(meta.width, meta.height, frame))
    .resize(2048, 1152, {
      fit: "cover",
      withoutEnlargement: false,
      kernel: sharp.kernel.lanczos3,
    })
    .jpeg({ quality: 92 })
    .toBuffer();
  return Buffer.from(buffer);
}

export async function extractFrame2k(imagePath: string, frame: number) {
  return enqueueExtract(() => extractFrame2kUnlocked(imagePath, frame));
}

export async function saveFrame2k(
  jobId: string,
  takeId: string,
  imagePath: string,
  frame: number,
  source = "photo",
) {
  const dir = path.join(UPLOAD_ROOT, jobId, "frames");
  await mkdir(dir, { recursive: true });
  const buffer = await extractFrame2k(imagePath, frame);
  const rel = frame2kRelPath(jobId, takeId, frame, source);
  await writeFile(path.join(UPLOAD_ROOT, rel), buffer);
  return { rel, buffer };
}

export async function getCachedFrame2k(
  jobId: string,
  takeId: string,
  imagePath: string,
  frame: number,
  source = "photo",
) {
  const cacheKey = frame2kRelPath(jobId, takeId, frame, source);
  if (await isFrameCacheFresh(cacheKey, imagePath)) {
    return Buffer.from(await readFile(path.join(UPLOAD_ROOT, cacheKey)));
  }
  const { buffer } = await saveFrame2k(jobId, takeId, imagePath, frame, source);
  return Buffer.from(buffer);
}

async function extractSelectedFrameUnlocked(imagePath: string, frame: number) {
  const input = path.join(UPLOAD_ROOT, imagePath);
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height) throw new Error("Imagem sem tamanho");
  const buffer = await sharp(input)
    .extract(region(meta.width, meta.height, frame))
    .jpeg({ quality: 94 })
    .toBuffer();
  return Buffer.from(buffer);
}

export async function extractSelectedFrame(imagePath: string, frame: number) {
  return enqueueExtract(() => extractSelectedFrameUnlocked(imagePath, frame));
}

export async function saveSelectedFrame(jobId: string, takeId: string, imagePath: string, frame: number) {
  const dir = path.join(UPLOAD_ROOT, jobId, "selecionadas");
  await mkdir(dir, { recursive: true });
  const buffer = await extractSelectedFrame(imagePath, frame);
  const rel = selectedRelPath(jobId, takeId);
  await writeFile(path.join(UPLOAD_ROOT, rel), buffer);
  return rel;
}

export async function deleteSelectedFrame(jobId: string, takeId: string) {
  try {
    await unlink(path.join(UPLOAD_ROOT, selectedRelPath(jobId, takeId)));
  } catch {
    // ok
  }
}

export async function isFrameCacheFresh(cacheRel: string, sourceRel: string) {
  try {
    const [cacheStat, sourceStat] = await Promise.all([
      stat(path.join(UPLOAD_ROOT, cacheRel)),
      stat(path.join(UPLOAD_ROOT, sourceRel)),
    ]);
    return cacheStat.mtimeMs >= sourceStat.mtimeMs && cacheStat.size > 0;
  } catch {
    return false;
  }
}

export async function deleteCachedFrames(jobId: string, takeId: string, source?: string) {
  const sources = source ? [source] : ["photo", "styled"];
  await Promise.all(
    sources.flatMap((src) =>
      [0, 1, 2, 3].map(async (frame) => {
        try {
          await unlink(path.join(UPLOAD_ROOT, frame2kRelPath(jobId, takeId, frame, src)));
        } catch {
          // ok
        }
      }),
    ),
  );
}
