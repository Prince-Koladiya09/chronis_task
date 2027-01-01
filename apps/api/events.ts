import type { Express } from "express";
import type { Prisma } from "@prisma/client";
import { authorize, type Options } from "./auth";
import { ingest } from "./ingest";
import { page } from "./devices";
export const order: Prisma.EventOrderByWithRelationInput[] = [
  { capturedAt: "asc" },
  { deviceId: "asc" },
  { sequence: "asc" },
  { eventId: "asc" },
];
export function events(app: Express, options: Options) {
  app.post(
    "/api/device/events",
    authorize(options, "device", (ctx, req) => ingest(ctx, req.body)),
  );
  app.get(
    "/api/events",
    authorize(options, "owner", async ({ tx, ownerId }, req) => {
      const query = page.parse(req.query);
      return tx.event.findMany({
        where: { ownerId },
        orderBy: order,
        skip: query.page * 50,
        take: 50,
      });
    }),
  );
}
