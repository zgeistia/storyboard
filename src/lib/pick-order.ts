export function parsePickOrder(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as unknown;
    if (!Array.isArray(value)) return [];
    return value.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function sortByPickOrder<T extends { id: string; number: number }>(
  items: T[],
  pickOrder: string | null | undefined,
): T[] {
  const order = parsePickOrder(pickOrder);
  const index = new Map(order.map((id, i) => [id, i]));
  return [...items].sort((a, b) => {
    const ai = index.has(a.id) ? index.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const bi = index.has(b.id) ? index.get(b.id)! : Number.MAX_SAFE_INTEGER;
    if (ai !== bi) return ai - bi;
    return a.number - b.number;
  });
}

export function syncPickOrder(current: string | null | undefined, selectedIds: string[]): string[] {
  const wanted = new Set(selectedIds);
  const kept = parsePickOrder(current).filter((id) => wanted.has(id));
  const seen = new Set(kept);
  for (const id of selectedIds) {
    if (!seen.has(id)) {
      kept.push(id);
      seen.add(id);
    }
  }
  return kept;
}
