import { test } from "vitest";
import { fixture } from "./helpers";
test("logout and expiry revoke owner access", async () => {
  const f = fixture(),
    { token, ...input } = await f.signup();
  await f.post("auth/logout", token).expect(200);
  await f.post("auth/logout", token).expect(401);
  const login = await f.api.post("/api/auth/login").send(input).expect(200);
  f.set("2026-12-01T08:00Z");
  await f.post("auth/logout", login.body.token).expect(401);
});
