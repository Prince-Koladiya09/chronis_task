import { record } from "./audit";
import type { Express } from "express";
import { z } from "zod";
import { authorize, type Options } from "./auth";
import { missing } from "./core";
import { marker } from "./ingest";
import { rebuild } from "./rebuild";
export function deletion(app: Express, options: Options) {
  app.delete(
    "/api/events/:id",
    authorize(options, "owner", async ({ tx, ownerId, now }, req) => {
      z.strictObject({ confirm: z.literal(true) }).parse(req.body);
      const where = { ownerId, id: String(req.params.id) };
      const event = await tx.event.findFirst({ where });
      if (!event) return missing();
      await tx.deletedEventMarker.create({
        data: { deviceId: event.deviceId, marker: marker(event.deviceId, event.eventId) },
      });
      await tx.event.delete({ where });
      await tx.exportJob.deleteMany({ where: { ownerId } });
      await rebuild(tx, ownerId);
      await record(tx, ownerId, now, { events: 1 });
      return { deleted: 1 };
    }),
  );
}
