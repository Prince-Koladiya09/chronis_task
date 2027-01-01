import { test, expect } from "vitest";
import { fixture } from "./helpers";
test("T01 private device registration", async () => {
  const f = fixture(),
    a = await f.signup(),
    b = await f.signup();
  const { body } = await f.post("devices", a.token, { name: "clip" }).expect(201);
  expect(body.on).toBe(false);
  await f.get("devices", body.secret).expect(401);
  await f.get("devices", b.token).expect(200, []);
  await f.post("devices", b.token, { name: "clip", ownerId: "other" }).expect(400);
  const list = await f.get("devices", a.token);
  expect(list.body[0]).not.toHaveProperty("secret");
  expect(list.body[0]).not.toHaveProperty("digest");
});
