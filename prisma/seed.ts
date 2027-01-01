import { hash, argon2id } from "argon2";
import { createHash, randomUUID } from "node:crypto";
import { db } from "../apps/api/db";
import { rebuild } from "../apps/api/rebuild";
for (const name of ["alba", "ben"]) {
  const email = name + "@example.test";
  if (await db.user.findUnique({ where: { email } })) continue;
  const at = new Date("2025-12-31T00:00Z");
  const password = await hash("Practice-only-42", { type: argon2id });
  await db.$transaction(
    async (tx) => {
      const owner = await tx.user.create({
        data: {
          email,
          password,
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
      await rebuild(tx, owner.id);
    },
    { timeout: 30000 },
  );
}
await db.$disconnect();
