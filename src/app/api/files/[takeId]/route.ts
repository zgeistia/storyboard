import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { mimeFromPath, readTakeImage } from "@/lib/uploads";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ takeId: string }> },
) {
  const { takeId } = await params;
  const take = await db.take.findUnique({
    where: { id: takeId },
    include: { job: true },
  });
  if (!take) return new NextResponse("Not found", { status: 404 });

  const token = req.nextUrl.searchParams.get("token");
  const kind = req.nextUrl.searchParams.get("kind") || "photo";
  const versionId = req.nextUrl.searchParams.get("version");
  const jar = await cookies();
  const admin = await isAdminToken(jar.get("zeep_admin")?.value);
  const clientOk = token === take.job.token;
  const studioOnly = kind === "hires" || kind === "upscale-photo" || kind === "upscale-styled";
  if (!admin && (!clientOk || studioOnly)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let imagePath =
    kind === "styled"
      ? take.styledPath
      : kind === "hires"
        ? take.hiresPath
        : kind === "upscale-photo"
          ? take.upscalePhotoPath
          : kind === "upscale-styled"
            ? take.upscaleStyledPath
            : kind === "style"
              ? take.job.styleRefPath
              : take.imagePath;

  if (admin && versionId) {
    const version = await db.takeVersion.findFirst({
      where: { id: versionId, takeId },
    });
    if (!version) return new NextResponse("Not found", { status: 404 });
    imagePath = version.path;
  }

  if (!imagePath) return new NextResponse("Missing file", { status: 404 });

  try {
    const data = await readTakeImage(imagePath);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": mimeFromPath(imagePath),
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch {
    return new NextResponse("Missing file", { status: 404 });
  }
}
