import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { getCachedFrame2k } from "@/lib/extract";
import { zipStore } from "@/lib/zip";
import { sortByPickOrder } from "@/lib/pick-order";

export const maxDuration = 120;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const kind = req.nextUrl.searchParams.get("kind") === "styled" ? "styled" : "photo";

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

  const picks = sortByPickOrder(
    job.takes.filter((t) => t.selectedFrame != null),
    job.pickOrder,
  );
  if (!picks.length) return new NextResponse("Nenhuma selecionada", { status: 400 });

  const files = [];
  let sequence = 0;
  for (const take of picks) {
    const imagePath = kind === "styled" ? take.styledPath : take.imagePath;
    if (!imagePath) continue;
    sequence += 1;
    const data = await getCachedFrame2k(
      job.id,
      take.id,
      imagePath,
      take.selectedFrame as number,
      kind === "styled" ? "styled" : "photo",
    );
    const n = String(take.number).padStart(2, "0");
    const label = kind === "styled" ? "ilustracao" : "real";
    files.push({
      name: `${String(sequence).padStart(2, "0")}-take-${n}-quadro-${(take.selectedFrame as number) + 1}-${label}-16x9.jpg`,
      data,
    });
  }

  if (!files.length) {
    return new NextResponse("Sem imagens para este tipo", { status: 400 });
  }

  const zip = zipStore(files);
  const slug = kind === "styled" ? "ilustracao" : "real";
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="storyboard-${slug}-16x9.zip"`,
    },
  });
}
