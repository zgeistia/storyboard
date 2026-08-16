import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { getCachedFrame2k } from "@/lib/extract";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ takeId: string; frame: string }> },
) {
  const { takeId, frame: frameRaw } = await params;
  const frame = Number(frameRaw);
  if (!Number.isInteger(frame) || frame < 0 || frame > 3) {
    return new NextResponse("Quadro inválido", { status: 400 });
  }

  const take = await db.take.findUnique({
    where: { id: takeId },
    include: { job: true },
  });
  if (!take) return new NextResponse("Not found", { status: 404 });

  const source = req.nextUrl.searchParams.get("source") || "photo";
  const imagePath =
    source === "styled" && take.styledPath ? take.styledPath : take.imagePath;

  const token = req.nextUrl.searchParams.get("token");
  const jar = await cookies();
  const admin = await isAdminToken(jar.get("zeep_admin")?.value);
  const clientOk = token === take.job.token;
  if (!admin && !clientOk) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const download = req.nextUrl.searchParams.get("download") === "1";
  const filename = `take-${String(take.number).padStart(2, "0")}-quadro-${frame + 1}-16x9.jpg`;
  const headers: Record<string, string> = {
    "Content-Type": "image/jpeg",
    "Cache-Control": "private, no-cache, must-revalidate",
  };
  if (download) {
    headers["Content-Disposition"] = `attachment; filename="${filename}"`;
  }

  try {
    const data = await getCachedFrame2k(take.jobId, take.id, imagePath, frame, source);
    return new NextResponse(new Uint8Array(data), { headers });
  } catch {
    return new NextResponse("Falha no quadro", { status: 500 });
  }
}
