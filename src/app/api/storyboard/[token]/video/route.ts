import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { renderStoryboardMp4 } from "@/lib/storyboard-video";
import { sortByPickOrder } from "@/lib/pick-order";

export const maxDuration = 300;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const kind = req.nextUrl.searchParams.get("kind") === "styled" ? "styled" : "photo";
  const hold = Number(req.nextUrl.searchParams.get("hold") || 4);
  const fade = Number(req.nextUrl.searchParams.get("fade") || 1);

  const job = await db.job.findUnique({
    where: { token },
    include: { takes: { orderBy: { number: "asc" } } },
  });
  if (!job) return new NextResponse("Not found", { status: 404 });

  const jar = await cookies();
  const admin = await isAdminToken(jar.get("zeep_admin")?.value);
  const galleryOk = !job.pin || jar.get(`zeep_g_${token}`)?.value === "1";
  if (!admin && !galleryOk) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const frames = sortByPickOrder(
    job.takes.filter((t) => t.selectedFrame != null),
    job.pickOrder,
  )
    .map((t) => ({
      imagePath: (kind === "styled" ? t.styledPath : t.imagePath) || "",
      selectedFrame: t.selectedFrame as number,
    }))
    .filter((t) => t.imagePath);

  if (!frames.length) {
    return NextResponse.json({ error: "Nenhuma selecionada neste tipo" }, { status: 400 });
  }

  try {
    const mp4 = await renderStoryboardMp4({ frames, hold, fade });
    const slug = kind === "styled" ? "ilustracao" : "real";
    return new NextResponse(new Uint8Array(mp4), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="storyboard-${slug}.mp4"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha ao gerar MP4";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
