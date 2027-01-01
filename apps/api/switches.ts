import type { Express } from "express";
import { z } from "zod";
import { authorize, type Options } from "./auth";
import { reject } from "./core";
import { safeDevice } from "./devices";
export function switches(app: Express, options: Options) {
  app.post(
    "/api/device/switch",
    authorize(options, "device", async ({ tx, deviceId, now }, req) => {
      const { revision, on } = z
        .strictObject({ revision: z.number().int().min(1).max(2147483647), on: z.boolean() })
        .parse(req.body);
      const where = { id: deviceId };
      const current = await tx.device.findUniqueOrThrow({ where, select: safeDevice });
      if (revision === current.revision && on === current.on) return current;
      if (revision <= current.revision || now < current.reportedAt)
        reject(409, "stale", "Refresh the device and retry with a newer revision.");
      return tx.device.update({
        where,
        data: { on, revision, reportedAt: now, reports: { create: { on, revision, at: now } } },
        select: safeDevice,
      });
    }),
  );
}
