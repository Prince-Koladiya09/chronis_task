import { rebuild } from "./rebuild";
import { batch } from "../../packages/contracts/events";
import type { Context } from "./auth";
import { digest, reject } from "./core";
export const marker = (deviceId: string, id: string) => digest(deviceId + "|" + id);
export async function ingest(ctx: Context, input: unknown) {
  const { tx, ownerId, deviceId } = ctx;
  const { events } = batch.parse(input);
  const device = await tx.device.findUniqueOrThrow({ where: { id: deviceId } });
  if (!device.on) reject(403, "off", "Capture is OFF. Check the device switch.");
  const history = await tx.switchReport.findMany({
    where: { deviceId },
    orderBy: { revision: "desc" },
  });
  let inserted = 0;
  for (const [index, row] of events.entries()) {
    if (row.capturedAt > ctx.now || !history.find((r) => r.at <= row.capturedAt)?.on)
      reject(400, "outside_interval", "Check capture time and ON history at row " + (index + 1));
    const eventId = row.eventId;
    const removed = await tx.deletedEventMarker.findUnique({
      where: { deviceId_marker: { deviceId, marker: marker(deviceId, eventId) } },
    });
    if (removed) reject(409, "deleted", "Deleted ID at row " + (index + 1));
    const existing = await tx.event.findUnique({
      where: { deviceId_eventId: { deviceId, eventId } },
    });
    if (existing) {
      if (
        existing.text !== row.text ||
        existing.sequence !== row.sequence ||
        +existing.capturedAt !== +row.capturedAt
      )
        reject(409, "conflict", "Conflicting ID at row " + (index + 1));
      continue;
    }
    await tx.event.create({ data: { ...row, ownerId, deviceId } });
    inserted++;
  }
  if (inserted) await rebuild(tx, ownerId);
  return { inserted, duplicates: events.length - inserted };
}
