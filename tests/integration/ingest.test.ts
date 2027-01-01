import "../guard";
import { test, expect } from "vitest";
import { db } from "../../apps/api/db";
import { ingest } from "../../apps/api/ingest";
import { fixture } from "./helpers";
test("same-batch duplicates and normalized instants", async () => {
  const f = fixture(),
    a = await f.signup();
  const { body } = await f.post("devices", a.token, { name: "clip" });
  await f.post("device/switch", body.secret, { on: true, revision: 1 }).expect(200);
  const device = await db.device.findUniqueOrThrow({ where: { id: body.id } });
  const row = { text: "a", eventId: "e", sequence: 0, capturedAt: "2026-12-01T00:00Z" };
  const result = await db.$transaction((tx) =>
    ingest(
      {
        tx,
        deviceId: body.id,
        ownerId: device.ownerId,
        generation: 0,
        now: new Date(row.capturedAt),
        key: "",
      },
      { events: [row, { ...row, capturedAt: "2026-12-01T01:00+01:00" }] },
    ),
  );
  expect(result).toEqual({ inserted: 1, duplicates: 1 });
});
