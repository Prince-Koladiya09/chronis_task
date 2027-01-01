import { test } from "vitest";
import { setup, row } from "./helpers";
test("T02 current OFF, unknown, historical OFF and future are rejected", async () => {
  const { f, send, secret } = await setup();
  await send([row(1)]).expect(200);
  f.set("2027-01-03T00:00Z");
  await f.post("device/switch", secret, { revision: 2, on: false }).expect(200);
  await send([row(1)]).expect(403);
  f.set("2027-01-05T00:00Z");
  await f.post("device/switch", secret, { revision: 3, on: true }).expect(200);
  for (const day of [0, 3, 4, 6]) await send([row(day)]).expect(400);
  await send([row(5)]).expect(200);
});
