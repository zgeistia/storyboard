export const FRAMES = [
  { id: 0, label: "1", pos: "superior esquerdo" },
  { id: 1, label: "2", pos: "superior direito" },
  { id: 2, label: "3", pos: "inferior esquerdo" },
  { id: 3, label: "4", pos: "inferior direito" },
] as const;

export type FrameId = (typeof FRAMES)[number]["id"];

export function frameLabel(id: number | null | undefined) {
  if (id == null) return null;
  const frame = FRAMES.find((item) => item.id === id);
  if (!frame) return null;
  return `Imagem ${frame.label} · ${frame.pos}`;
}
