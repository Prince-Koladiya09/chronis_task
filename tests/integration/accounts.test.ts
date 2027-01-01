import { test, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { account } from "../../apps/api/accounts";
test("argon2id, normalized uniqueness and authentication", async () => {
  const input = { email: randomUUID() + "@example.test", password: "example-password" };
  const user = await account(input, true);
  expect(user.password.startsWith("$argon2id$")).toBe(true);
  expect((await account(input, false)).id).toBe(user.id);
  await expect(account({ ...input, email: input.email.toUpperCase() }, true)).rejects.toMatchObject(
    { status: 409 },
  );
  await expect(account({ ...input, password: "wrong-value" }, false)).rejects.toMatchObject({
    status: 401,
  });
});
