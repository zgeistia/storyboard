import { spawn } from "child_process";
import { mkdtemp, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import ffmpegPath from "ffmpeg-static";
import { extractFrame2k } from "@/lib/extract";

function runFfmpeg(args: string[]) {
  const bin = ffmpegPath;
  if (!bin) throw new Error("ffmpeg não encontrado");
  return new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    let err = "";
    child.stderr.on("data", (d) => {
      err += d.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err.slice(-1200) || `ffmpeg ${code}`));
    });
  });
}

export async function renderStoryboardMp4(opts: {
  frames: Array<{ imagePath: string; selectedFrame: number }>;
  hold: number;
  fade: number;
}) {
  const hold = Math.min(30, Math.max(0.5, opts.hold));
  const fade = Math.min(hold, Math.max(0.2, opts.fade));
  const clip = hold + fade;
  const dir = await mkdtemp(path.join(os.tmpdir(), "zeep-mp4-"));
  const out = path.join(dir, "storyboard.mp4");

  try {
    const files: string[] = [];
    for (let i = 0; i < opts.frames.length; i++) {
      const frame = opts.frames[i];
      const jpg = path.join(dir, `${String(i).padStart(3, "0")}.jpg`);
      const buf = await extractFrame2k(frame.imagePath, frame.selectedFrame);
      await writeFile(jpg, buf);
      files.push(jpg);
    }

    if (files.length === 1) {
      await runFfmpeg([
        "-y",
        "-loop",
        "1",
        "-t",
        String(hold + fade * 2),
        "-i",
        files[0],
        "-vf",
        `scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fade=t=in:st=0:d=${fade},fade=t=out:st=${hold + fade}:d=${fade},format=yuv420p`,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        out,
      ]);
    } else {
      const args: string[] = ["-y"];
      for (const file of files) {
        args.push("-loop", "1", "-t", String(clip), "-i", file);
      }
      const scaled = files.map(
        (_, i) =>
          `[${i}:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,format=yuv420p[v${i}]`,
      );
      const fades: string[] = [];
      let last = "v0";
      for (let i = 1; i < files.length; i++) {
        const next = i === files.length - 1 ? "vout" : `x${i}`;
        const offset = i * hold;
        fades.push(`[${last}][v${i}]xfade=transition=fade:duration=${fade}:offset=${offset}[${next}]`);
        last = next;
      }
      args.push(
        "-filter_complex",
        [...scaled, ...fades].join(";"),
        "-map",
        "[vout]",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        out,
      );
      await runFfmpeg(args);
    }

    const { readFile } = await import("fs/promises");
    return await readFile(out);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
