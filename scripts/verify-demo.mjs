const gallery = await fetch("http://localhost:3000/g/demo");
const html = await gallery.text();
const match = html.match(/\/api\/files\/[A-Za-z0-9]+/);
const img = match ? await fetch(`http://localhost:3000${match[0]}?token=demo`) : null;
const buf = img ? Buffer.from(await img.arrayBuffer()) : null;
console.log(
  JSON.stringify({
    status: gallery.status,
    storyboard: html.includes("ZEEP · storyboard"),
    comentarTake: html.includes("Comentar take"),
    quatroQuadros: (html.match(/aria-label="Imagem /g) || []).length,
    imageStatus: img && img.status,
    imageBytes: buf && buf.length,
    file: match && match[0],
  }),
);
if (gallery.status !== 200 || !buf || buf.length < 10000) process.exit(1);
