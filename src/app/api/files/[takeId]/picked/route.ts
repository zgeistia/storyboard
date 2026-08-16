import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isAdminToken } from "@/lib/auth";
import { extractSelectedFrame, saveSelectedFrame, selectedRelPath } from "@/lib/extract";
import { readTakeImage } from "@/lib/uploads";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ takeId: string }> },
) {
  const { takeId } = await params;
  const take = await db.take.findUnique({
    where: { id: takeId },
    include: { job: true },
  });
  if (!take || take.selectedFrame == null) {
    return new NextResponse("Not found", { status: 404 });
  }

  const token = req.nextUrl.searchParams.get("token");
  const jar = await cookies();
  const admin = await isAdminToken(jar.get("zeep_admin")?.value);
  const clientOk = token === take.job.token;
  if (!admin && !clientOk) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const cached = await readTakeImage(selectedRelPath(take.jobId, take.id));
    return new NextResponse(new Uint8Array(cached), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    const data = await extractSelectedFrame(take.imagePath, take.selectedFrame);
    await saveSelectedFrame(take.jobId, take.id, take.imagePath, take.selectedFrame);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
      },
    });
  }
}
