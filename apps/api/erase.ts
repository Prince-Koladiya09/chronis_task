import { record } from "./audit";
import type { Express } from "express";
import { z } from "zod";
import { authorize, type Options } from "./auth";
import { lock } from "./core";
import { db } from "./db";
export async function cleanup(ownerId: string, now: Date) {
  return db.$transaction(async (tx) => {
    const user = await lock(tx, ownerId);
    if (!user.pending) return;
    const where = { ownerId };
    const counts = {
      events: await tx.event.count({ where }),
      sources: await tx.memorySource.count({ where }),
      reports: await tx.switchReport.count({ where: { device: where } }),
      markers: await tx.deletedEventMarker.count({ where: { device: where } }),
      memories: (await tx.memory.deleteMany({ where })).count,
      devices: (await tx.device.deleteMany({ where })).count,
      exports: (await tx.exportJob.deleteMany({ where })).count,
      sessions: (await tx.session.deleteMany({ where })).count,
    };
    await record(tx, ownerId, now, counts);
    await tx.user.update({ where: { id: ownerId }, data: { pending: false } });
    return counts;
  });
}
export async function recover(now: Date) {
  const pending = await db.user.findMany({ where: { pending: true }, select: { id: true } });
  for (const user of pending) await cleanup(user.id, now);
}
export function erase(app: Express, options: Options) {
  app.post(
    "/api/privacy/erase",
    authorize(options, "owner", async ({ tx, ownerId }, req) => {
      z.strictObject({ confirm: z.literal("ERASE") }).parse(req.body);
      await tx.user.update({
        where: { id: ownerId },
        data: { pending: true, generation: { increment: 1 } },
      });
      return async () => (await cleanup(ownerId, options.now())) ?? { completed: true };
    }),
  );
}
