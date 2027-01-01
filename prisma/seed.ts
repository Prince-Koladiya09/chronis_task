import { hash, argon2id } from "argon2";
import { createHash, randomUUID } from "node:crypto";
import { db } from "../apps/api/db";
for (const name of ["alba", "ben"]) {
  const email = name + "@example.test";
  if (await db.user.findUnique({ where: { email } })) continue;
  const at = new Date("2025-12-31T00:00Z");
  await db.user.create({
    data: {
      email,
      password: await hash("Practice-only-42", { type: argon2id }),
      devices: {
        create: {
          name: "Demo clip",
          digest: createHash("sha256").update(randomUUID()).digest("hex"),
          on: true,
          revision: 1,
          reportedAt: at,
          reports: {
            create: [
              { revision: 0, on: false, at: new Date(+at - 1000) },
              { revision: 1, on: true, at },
            ],
          },
          events: {
            create: [1, 3, 5].map((day) => ({
              eventId: "demo-" + day,
              sequence: day,
              capturedAt: new Date(Date.UTC(2026, 0, day)),
              text: "Practice German." + (day === 5 ? " I decided to study with Mira." : ""),
            })),
          },
        },
      },
    },
  });
}
await db.$disconnect();
