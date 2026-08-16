import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import path from "path";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { isUpload, mimeFromPath, readTakeImage, saveBlob } from "@/lib/uploads";
import { styleRefRelPath } from "@/lib/nano-banana";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const job = await db.job.findUnique({ where: { id } });
  if (!job?.styleRefPath) return new NextResponse("Not found", { status: 404 });

  const jar = await cookies();
  const admin = await isAdminToken(jar.get("zeep_admin")?.value);
  if (!admin) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const data = await readTakeImage(job.styleRefPath);
    return new NextResponse(new Uint8Array(data), {
      headers: { "Content-Type": mimeFromPath(job.styleRefPath) },
    });
  } catch {
    return new NextResponse("Missing file", { status: 404 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const jar = await cookies();
    const admin = await isAdminToken(jar.get("zeep_admin")?.value);
    if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

    const job = await db.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

    const form = await req.formData();
    const file = form.get("file");
    if (!isUpload(file)) {
      return NextResponse.json({ error: "Manda a imagem de estilo" }, { status: 400 });
    }

    const name = "name" in file ? String((file as File).name) : "style.jpg";
    const ext = path.extname(name).toLowerCase() || ".jpg";
    const rel = styleRefRelPath(id, ext);
    await saveBlob(rel, file);
    await db.job.update({ where: { id }, data: { styleRefPath: rel } });
    revalidatePath(`/admin/jobs/${id}`);
    return NextResponse.json({ ok: true, styleRefPath: rel });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha ao subir o estilo";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
