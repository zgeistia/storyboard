import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveTakeImage } from "@/lib/uploads";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const job = await db.job.findUnique({ where: { id } });
  if (!job) return NextResponse.json({ error: "Storyboard não encontrado" }, { status: 404 });

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) {
    return NextResponse.json({ error: "Nenhum arquivo" }, { status: 400 });
  }

  const last = await db.take.findFirst({
    where: { jobId: id },
    orderBy: { number: "desc" },
  });
  let nextNumber = (last?.number ?? 0) + 1;
  const created = [];

  for (const file of files) {
    const take = await db.take.create({
      data: {
        jobId: id,
        number: nextNumber,
        imagePath: "pending",
      },
    });
    const imagePath = await saveTakeImage(id, take.id, file);
    const saved = await db.take.update({
      where: { id: take.id },
      data: { imagePath },
    });
    created.push(saved);
    nextNumber += 1;
  }

  return NextResponse.json({ takes: created });
}
