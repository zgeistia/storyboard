import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { getCachedFrame2k } from "@/lib/extract";
import { zipStore } from "@/lib/zip";

export const maxDuration = 300;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  const job = await db.job.findUnique({
    where: { token },
    include: { takes: { orderBy: { number: "asc" } } },
  });
  if (!job) return new NextResponse("Not found", { status: 404 });

  const jar = await cookies();
  const admin = await isAdminToken(jar.get("zeep_admin")?.value);
  const galleryOk = !job.pin || jar.get(`zeep_g_${token}`)?.value === "1";
  if (!admin && !galleryOk) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const takes = [...job.takes].sort((a, b) => a.number - b.number);
  if (!takes.length) {
    return new NextResponse("Nenhum take", { status: 400 });
  }

  const files: Array<{ name: string; data: Buffer }> = [];

  for (const take of takes) {
    const folder = `take-${String(take.number).padStart(2, "0")}`;
    for (let frame = 0; frame < 4; frame++) {
      const quadro = `quadro-${frame + 1}`;
      if (take.imagePath) {
        try {
          files.push({
            name: `${folder}/${quadro}-real.jpg`,
            data: await getCachedFrame2k(job.id, take.id, take.imagePath, frame, "photo"),
          });
        } catch {
          // take sem recorte válido
        }
      }
      if (take.styledPath) {
        try {
          files.push({
            name: `${folder}/${quadro}-ilustracao.jpg`,
            data: await getCachedFrame2k(job.id, take.id, take.styledPath, frame, "styled"),
          });
        } catch {
          // ilustração ausente ou inválida
        }
      }
    }
  }

  if (!files.length) {
    return new NextResponse("Sem imagens", { status: 400 });
  }

  const zip = zipStore(files);
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="storyboard-tudo.zip"',
    },
  });
}
