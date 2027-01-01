import { test, expect } from "vitest";
import { fixture } from "./helpers";
test("T02 retries and stale ON", async () => {
  const f = fixture(),
    a = await f.signup();
  const { body } = await f.post("devices", a.token, { name: "clip" });
  const report = (on: boolean, revision: number) =>
    f.post("device/switch", body.secret, { on, revision });
  await f.post("device/switch", a.token, { on: true, revision: 1 }).expect(401);
  await report(true, 1).expect(200);
  const off = await report(false, 2).expect(200);
  await report(false, 2).expect(200, off.body);
  await report(true, 1).expect(409);
  expect((await f.get("devices", a.token)).body[0].on).toBe(false);
});
