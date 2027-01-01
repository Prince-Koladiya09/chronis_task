import type { Express } from "express";
import { z } from "zod";
import { authorize, type Options } from "./auth";
import { digest, secret } from "./core";
export const safeDevice = { id: true, name: true, on: true, revision: true, reportedAt: true };
export const page = z.strictObject({ page: z.coerce.number().int().min(0).max(100000).default(0) });
export function devices(app: Express, options: Options) {
  app.post(
    "/api/devices",
    authorize(
      options,
      "owner",
      async ({ tx, ownerId, now }, req) => {
        const { name } = z
          .strictObject({
            name: z
              .string()
              .trim()
              .min(1)
              .max(80)
              .regex(/^[^\0]+$/u),
          })
          .parse(req.body);
        const token = secret();
        const device = await tx.device.create({
          data: {
            ownerId,
            name,
            digest: digest(token),
            reportedAt: now,
            reports: { create: { revision: 0, on: false, at: now } },
          },
          select: safeDevice,
        });
        return { ...device, secret: token };
      },
      201,
    ),
  );
  app.get(
    "/api/devices",
    authorize(options, "owner", async ({ tx, ownerId }, req) =>
      tx.device.findMany({
        where: { ownerId },
        orderBy: { id: "asc" },
        skip: page.parse(req.query).page * 50,
        take: 50,
        select: safeDevice,
      }),
    ),
  );
}
