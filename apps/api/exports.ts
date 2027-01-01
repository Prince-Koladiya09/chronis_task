import type { Express } from "express";
import { z } from "zod";
import { authorize, type Options } from "./auth";
import { safeDevice } from "./devices";
import { missing } from "./core";
import { expire } from "./worker";
export const publicJob = { id: true, status: true, snapshotAt: true };
export function exportsApi(app: Express, options: Options) {
  app.post(
    "/api/exports",
    authorize(
      options,
      "owner",
      async ({ tx, ownerId, generation, now }, req) => {
        z.strictObject({}).parse(req.body ?? {});
        const where = { ownerId };
        const account = await tx.user.findUniqueOrThrow({
          where: { id: ownerId },
          select: { id: true, email: true, createdAt: true },
        });
        const devices = await tx.device.findMany({
          where,
          select: { ...safeDevice, reports: true, markers: true },
        });
        const events = await tx.event.findMany({ where });
        const memories = await tx.memory.findMany({ where, include: { sources: { where } } });
        const audit = await tx.eraseAudit.findMany({ where });
        const frozen = JSON.parse(
          JSON.stringify({ snapshotAt: now, account, devices, events, memories, audit }),
        );
        return tx.exportJob.create({
          data: { ownerId, generation, snapshotAt: now, frozen },
          select: publicJob,
        });
      },
      202,
    ),
  );
  app.get(
    "/api/exports/:id/download",
    authorize(options, "owner", async ({ tx, ownerId, now }, req) => {
      await expire(tx, ownerId, now);
      const row = await tx.exportJob.findFirst({
        where: { id: String(req.params.id), ownerId, status: "ready" },
      });
      if (!row?.artifact) return missing();
      return JSON.parse(row.artifact);
    }),
  );
  app.get(
    "/api/exports/:id",
    authorize(options, "owner", async ({ tx, ownerId, now }, req) => {
      await expire(tx, ownerId, now);
      return (
        (await tx.exportJob.findFirst({
          where: { id: String(req.params.id), ownerId },
          select: publicJob,
        })) ?? missing()
      );
    }),
  );
}
