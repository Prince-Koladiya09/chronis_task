import { z } from "zod";
const clean = z
  .string()
  .refine((value) => value.trim().length > 0 && !/[\0\uD800-\uDFFF]/u.test(value));
export const batch = z.strictObject({
  events: z
    .array(
      z.strictObject({
        eventId: clean.refine((s) => s.length <= 128),
        capturedAt: z
          .string()
          .transform((s) => s.replace(/(T\d\d:\d\d)(Z|[+-]\d\d:\d\d)$/, "$1:00$2"))
          .pipe(z.iso.datetime({ offset: true }))
          .refine(
            (s) =>
              Number.isFinite(Date.parse(s)) &&
              !/\.\d{4}/.test(s) &&
              new Date(s).getUTCFullYear() >= 1 &&
              new Date(s).getUTCFullYear() <= 9999,
          )
          .transform((s) => new Date(s)),
        sequence: z.number().int().min(0).max(2147483647),
        text: clean.refine((s) => new TextEncoder().encode(s).length <= 8192, "byte limit"),
      }),
    )
    .min(1)
    .max(100),
});
export type Capture = z.input<typeof batch>["events"][number];
