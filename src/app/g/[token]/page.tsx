import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ClientGallery } from "@/components/client-gallery";
import { PinForm } from "@/components/pin-form";

export const dynamic = "force-dynamic";

export default async function GalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ pin?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const job = await db.job.findUnique({
    where: { token },
    include: {
      takes: {
        orderBy: { number: "asc" },
        include: { comments: { orderBy: { createdAt: "asc" } } },
      },
    },
  });
  if (!job) notFound();

  if (job.pin) {
    const jar = await cookies();
    if (jar.get(`zeep_g_${job.token}`)?.value !== "1") {
      return <PinForm token={job.token} wrong={query.pin === "1"} />;
    }
  }

  return (
    <ClientGallery
      token={job.token}
      title={job.title}
      clientName={job.clientName}
      takes={job.takes.map((t) => ({
        id: t.id,
        number: t.number,
        selectedFrame: t.selectedFrame,
        styledPath: t.styledPath,
        comments: t.comments.map((c) => ({
          id: c.id,
          frame: c.frame,
          author: c.author,
          body: c.body,
          createdAt: c.createdAt.toISOString(),
        })),
      }))}
      pickOrder={job.pickOrder}
    />
  );
}
