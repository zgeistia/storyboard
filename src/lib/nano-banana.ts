import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { mimeFromPath, readTakeImage, UPLOAD_ROOT } from "@/lib/uploads";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";

function apiKey() {
  const key = process.env.GEMINI_API_KEY || process.env.NANO_BANANA_API_KEY;
  if (!key) throw new Error("Coloca a GEMINI_API_KEY no .env");
  return key;
}

function model() {
  return process.env.NANO_BANANA_MODEL || "gemini-3.1-flash-image";
}

type ImagePart = { bytes: Buffer; mime: string };

function parseImage(json: Record<string, unknown>): Buffer {
  const direct = json.output_image as { data?: string } | undefined;
  if (direct?.data) return Buffer.from(direct.data, "base64");

  const outputs = json.outputs as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(outputs)) {
    for (const out of outputs) {
      if (typeof out.data === "string" && (out.type === "image" || out.mime_type)) {
        return Buffer.from(out.data, "base64");
      }
      const nested = out.image as { data?: string } | undefined;
      if (nested?.data) return Buffer.from(nested.data, "base64");
    }
  }

  const steps = json.steps as Array<{ content?: Array<{ type?: string; data?: string }> }> | undefined;
  if (Array.isArray(steps)) {
    for (const step of steps) {
      for (const part of step.content || []) {
        if (part?.data && (part.type === "image" || part.data.startsWith("/9j/") || part.data.startsWith("iVBOR"))) {
          return Buffer.from(part.data, "base64");
        }
      }
    }
  }

  const text = JSON.stringify(json).slice(0, 800);
  throw new Error(`Nano Banana não devolveu imagem. ${text}`);
}

export async function nanoBananaEdit(opts: {
  prompt: string;
  images: ImagePart[];
  imageSize?: "1K" | "2K" | "4K";
  aspectRatio?: string;
}) {
  const input = [
    { type: "text", text: opts.prompt },
    ...opts.images.map((img) => ({
      type: "image",
      mime_type: img.mime,
      data: img.bytes.toString("base64"),
    })),
  ];

  const body: Record<string, unknown> = {
    model: model(),
    input,
    response_format: {
      type: "image",
      mime_type: "image/jpeg",
      aspect_ratio: opts.aspectRatio ?? "1:1",
      image_size: opts.imageSize ?? "1K",
    },
  };

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey(),
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(`Nano Banana ${res.status}: ${JSON.stringify(json).slice(0, 500)}`);
  }
  return parseImage(json);
}

export async function fileToPart(relPath: string): Promise<ImagePart> {
  const bytes = await readTakeImage(relPath);
  return { bytes, mime: mimeFromPath(relPath) };
}

export async function saveGenerated(relPath: string, buffer: Buffer) {
  const full = path.join(UPLOAD_ROOT, relPath);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return relPath;
}

export function styledRelPath(jobId: string, takeId: string, versionKey: string) {
  return `${jobId}/styled/${takeId}-${versionKey}.jpg`;
}

export function hiresRelPath(jobId: string, takeId: string) {
  return `${jobId}/hires/${takeId}.jpg`;
}

export function upscaleRelPath(jobId: string, takeId: string, kind: "photo" | "styled", versionKey: string) {
  return `${jobId}/upscale/${takeId}-${kind}-4k-${versionKey}.jpg`;
}

export function styleRefRelPath(jobId: string, ext: string) {
  return `${jobId}/style-ref${ext || ".jpg"}`;
}

const ALWAYS_BLACK_AND_WHITE =
  "The entire output MUST be strictly black and white / grayscale. No color, no tint, no hue, no color cast, no chromatic saturation. Monochrome only: black, white and gray. ";

export async function convertContactSheetStyle(
  contactPath: string,
  stylePath: string,
  extraPrompt?: string,
) {
  const [sheet, style] = await Promise.all([fileToPart(contactPath), fileToPart(stylePath)]);
  const extra = extraPrompt?.trim()
    ? " Additional instructions from the director (do not override the rules above — stay black and white, 16:9, 2x2, style of Image 2): " +
      extraPrompt.trim()
    : "";
  return nanoBananaEdit({
    prompt:
      "Image 1 is a photographic 2x2 contact sheet. Image 2 is the style reference. " +
      "Convert it into a 16:9 widescreen 2x2 storyboard in the exact style of Image 2. " +
      ALWAYS_BLACK_AND_WHITE +
      "The full output canvas MUST be 16:9. Each of the four panels MUST also be 16:9 widescreen, arranged in a 2-by-2 grid. " +
      "Keep the same subjects, framing and composition in every panel. Do not make square panels. " +
      "Clean the result: remove all borders, white divider lines, frames, seams, halos, artifacts, glitches, compression flaws, dust, scratches and extra edges. " +
      "Each panel must be a clean illustration with no contact-sheet lines. Do not add text, logos, extra panels or borders." +
      extra,
    images: [sheet, style],
    imageSize: "2K",
    aspectRatio: "16:9",
  });
}

export async function convertSelectedTo2k(stillPath: string, stylePath?: string | null) {
  const still = await fileToPart(stillPath);
  const images = [still];
  if (stylePath) images.push(await fileToPart(stylePath));
  return nanoBananaEdit({
    prompt:
      "Image 1 is a single selected still extracted from a contact sheet. " +
      (stylePath
        ? "Image 2 is the illustration style reference. Finish this still as a sharp 2K illustration in that exact style. "
        : "Upscale and finish this still as a sharp 2K image. ") +
      "Output format must be 16:9 widescreen at 2K. Single frame only, no 2x2 grid, no contact sheet, no text. " +
      ALWAYS_BLACK_AND_WHITE +
      "Clean the result: remove all borders, white divider lines, frames, seams, halos, artifacts, glitches, compression flaws, dust, scratches and extra edges. " +
      "Preserve subject, crop and composition exactly.",
    images,
    imageSize: "2K",
    aspectRatio: "16:9",
  });
}

export async function upscaleStillTo4k(
  still: ImagePart,
  kind: "photo" | "styled",
) {
  const photoPrompt =
    "This is a single selected still from a film contact sheet. " +
    "Upscale it into a highly detailed 4K 16:9 image. " +
    "Increase sharpness and micro-contrast. Bring more photographic realism to materials and textures: skin, fabric, metal, wood, glass, hair and environment. " +
    "Recover fine detail without changing identity, crop, lens, lighting or composition. " +
    "Do not restyle, do not illustrate, do not add text, logos, borders, frames or extra objects. Single frame only.";

  const styledPrompt =
    "This is a single illustrated storyboard still. " +
    "Upscale it into a highly detailed 4K 16:9 image. " +
    ALWAYS_BLACK_AND_WHITE +
    "Sharpen edges and make materials and textures more tactile and realistic while keeping the exact illustration style, crop and composition. " +
    "More surface detail, clearer fabric, metal, skin and environment. Everything must look crisper and more defined. " +
    "Do not turn it into a photograph. Do not add text, logos, borders, grids or extra objects. Single frame only.";

  return nanoBananaEdit({
    prompt: kind === "styled" ? styledPrompt : photoPrompt,
    images: [still],
    imageSize: "4K",
    aspectRatio: "16:9",
  });
}
