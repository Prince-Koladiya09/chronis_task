import { digest, type Tx } from "./core";
import { groups } from "./groups";
export async function rebuild(tx: Tx, ownerId: string) {
  const notes = await tx.event.findMany({
    where: { ownerId },
    orderBy: [{ capturedAt: "asc" }, { deviceId: "asc" }, { sequence: "asc" }, { eventId: "asc" }],
  });
  await tx.memory.deleteMany({ where: { ownerId } });
  for (const { kind, key, items } of groups(notes)) {
    const last = items[items.length - 1];
    const id = digest(ownerId + "|" + key);
    await tx.memory.create({ data: { ownerId, id, kind, quote: last.quote, latest: last.at } });
    await tx.memorySource.createMany({
      data: items.map((item) => ({ ownerId, memoryId: id, eventId: item.id })),
    });
  }
}
