import { dayMs, sentences, kindOf, normalize, resolve } from "./rules";
type Note = { id: string; capturedAt: Date; text: string };
type Evidence = { id: string; quote: string; at: Date; day: number };
type Group = { kind: string; key: string; items: Evidence[] };
export function latestWindow(items: Evidence[]) {
  let left = 0,
    range: [number, number] | undefined;
  const counts = new Map<number, number>();
  for (const [right, item] of items.entries()) {
    counts.set(item.day, (counts.get(item.day) ?? 0) + 1);
    while (item.day - items[left].day >= 30) {
      const day = items[left++].day;
      const count = (counts.get(day) ?? 1) - 1;
      if (count) counts.set(day, count);
      else counts.delete(day);
    }
    if (counts.size >= 3) range = [left, right + 1];
  }
  return range ? items.slice(...range) : [];
}
// Input is ordered by capture instant with stable device, sequence and ID ties.
export function groups(notes: Note[]) {
  const grouped = new Map<string, Group>();
  for (const { id, capturedAt: at, text } of notes) {
    for (const quote of sentences(text)) {
      const explicit = kindOf(quote);
      for (const kind of explicit ? [explicit, "repeat"] : ["repeat"]) {
        const key = kind + "|" + normalize(kind === "repeat" ? quote : resolve(quote, at));
        const group = grouped.get(key) ?? { kind, key, items: [] as Evidence[] };
        if (group.items.at(-1)?.id !== id)
          group.items.push({ id, quote, at, day: Math.floor(+at / dayMs) });
        grouped.set(key, group);
      }
    }
  }
  return [...grouped.values()]
    .map((g) => ({ ...g, items: g.kind === "repeat" ? latestWindow(g.items) : g.items }))
    .filter((g) => g.items.length);
}
