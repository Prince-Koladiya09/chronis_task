import { test, expect } from "vitest";
import { setup, row } from "./helpers";
import { db } from "../../apps/api/db";
import { recover } from "../../apps/api/erase";
test("erase revokes owner and device and leaves other owners intact", async () => {
  const { f, send, token } = await setup(),
    b = await f.signup();
  await send([row(3)]).expect(200);
  await f.post("privacy/erase", token).expect(400);
  const result = await f.post("privacy/erase", token, { confirm: "ERASE" }).expect(200);
  expect(result.body.events).toBe(1);
  await f.get("events", token).expect(401);
  await send([row(1)]).expect(401);
  await f.get("devices", b.token).expect(200);
});
test("interrupted cleanup resumes once", async () => {
  const { f, send, token } = await setup();
  await send([row(3)]).expect(200);
  const ownerId = (await f.get("events", token)).body[0].ownerId;
  await db.user.update({
    where: { id: ownerId },
    data: { pending: true, generation: { increment: 1 } },
  });
  await send([row(1)]).expect(401);
  await recover(new Date());
  await recover(new Date());
  expect(await db.eraseAudit.count({ where: { ownerId } })).toBe(1);
  expect(await db.device.count({ where: { ownerId } })).toBe(0);
});
