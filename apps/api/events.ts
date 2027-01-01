import { z } from "zod";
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
  app.post(
    "/api/events/search",
    authorize(options, "owner", async ({ tx, ownerId }, req) => {
      const filter = page
        .extend({
          phrase: z.string().max(256),
          device: z.string().max(128),
          from: z.union([z.iso.date(), z.literal("")]),
          to: z.union([z.iso.date(), z.literal("")]),
        })
        .refine((v) => !v.from || !v.to || v.from <= v.to)
        .parse(req.body);
      return tx.event.findMany({
        where: {
          ownerId,
          deviceId: filter.device || undefined,
          text: filter.phrase
            ? { contains: filter.phrase.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" }
            : undefined,
          capturedAt: {
            gte: filter.from ? new Date(filter.from) : undefined,
            lt: filter.to ? new Date(Date.parse(filter.to) + 86400000) : undefined,
          },
        },
        orderBy: order,
        skip: filter.page * 50,
        take: 50,
      });
    }),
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
