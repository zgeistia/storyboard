import { PrismaClient } from "@prisma/client";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const db = new PrismaClient();
const base = "http://localhost:3000";

function cookieHeader(res) {
  const raw = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

async function main() {
  const login = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "zeep" }),
  });
  if (!login.ok) throw new Error(`login ${login.status} ${await login.text()}`);
  const cookie = cookieHeader(login);

  const admin = await fetch(`${base}/admin`, { headers: { cookie } });
  if (!admin.ok) throw new Error(`admin ${admin.status}`);

  const job = await db.job.create({
    data: {
      title: "Smoke contact sheet",
      clientName: "Cliente smoke",
      token: randomBytes(6).toString("base64url"),
    },
  });

  const tmp = path.join(process.env.TEMP || ".", "zeep-take.png");
  await writeFile(tmp, png);
  const form = new FormData();
  form.append("files", new Blob([png], { type: "image/png" }), "take1.png");
  const upload = await fetch(`${base}/api/jobs/${job.id}/takes`, {
    method: "POST",
    headers: { cookie },
    body: form,
  });
  const uploadBody = await upload.text();
  if (!upload.ok) throw new Error(`upload ${upload.status} ${uploadBody}`);
  const take = JSON.parse(uploadBody).takes[0];

  await db.take.update({ where: { id: take.id }, data: { selectedFrame: 1 } });
  await db.comment.create({
    data: { takeId: take.id, frame: null, author: "cliente", body: "take inteiro ok" },
  });
  await db.comment.create({
    data: { takeId: take.id, frame: 1, author: "cliente", body: "só a imagem 2" },
  });

  const gallery = await fetch(`${base}/g/${job.token}`);
  const galleryHtml = await gallery.text();
  if (!gallery.ok) throw new Error(`gallery ${gallery.status} ${galleryHtml.slice(0, 400)}`);

  const jobPage = await fetch(`${base}/admin/jobs/${job.id}`, { headers: { cookie } });
  const jobHtml = await jobPage.text();
  if (!jobPage.ok) throw new Error(`job page ${jobPage.status} ${jobHtml.slice(0, 400)}`);

  const img = await fetch(`${base}/api/files/${take.id}?token=${job.token}`);
  if (!img.ok) throw new Error(`image ${img.status}`);

  const checks = {
    galleryStatus: gallery.status,
    jobStatus: jobPage.status,
    imageStatus: img.status,
    selecionada: galleryHtml.includes("Selecionada"),
    comentarTake: galleryHtml.includes("Comentar take"),
    commentWhole: galleryHtml.includes("take inteiro ok"),
    commentFrame: galleryHtml.includes("só a imagem 2"),
    adminSeesChoice: jobHtml.includes("superior direito") || jobHtml.includes("Imagem 2"),
    adminSeesComments: jobHtml.includes("take inteiro ok") && jobHtml.includes("só a imagem 2"),
    token: job.token,
    jobId: job.id,
  };
  console.log(JSON.stringify(checks, null, 2));
  if (!checks.selecionada || !checks.comentarTake || !checks.commentWhole || !checks.commentFrame) {
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
