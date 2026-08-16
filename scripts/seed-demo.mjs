import { copyFile, mkdir } from "fs/promises";
import path from "path";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const src =
  "C:\\Users\\Usuario\\.cursor\\projects\\a-CLIENTES-ZEEP-SISTEMA\\assets\\c__Users_Usuario_AppData_Roaming_Cursor_User_workspaceStorage_empty-window_images_image-3b7e36f1-ea18-4e8d-9f48-c451313c9845.png";

async function main() {
  const job = await db.job.upsert({
    where: { token: "demo" },
    update: { title: "Geleia", clientName: "Cliente demo" },
    create: { title: "Geleia", clientName: "Cliente demo", token: "demo" },
  });

  await db.take.deleteMany({ where: { jobId: job.id } });

  const take = await db.take.create({
    data: { jobId: job.id, number: 1, imagePath: "pending" },
  });

  const dir = path.join(process.cwd(), "uploads", job.id);
  await mkdir(dir, { recursive: true });
  const filename = `${take.id}.png`;
  await copyFile(src, path.join(dir, filename));
  await db.take.update({
    where: { id: take.id },
    data: { imagePath: `${job.id}/${filename}` },
  });

  console.log(JSON.stringify({ jobId: job.id, token: "demo", takeId: take.id, url: "/g/demo" }));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
