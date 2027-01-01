import { test, expect, vi } from "vitest";
import { row, setup } from "./helpers";
test("T01 reject ownership overrides in query and body", async () => {
  const { f, token } = await setup();
  await f.post("ask?ownerId=another", token, { question: "What did I decide?" }).expect(400);
  await f.post("exports", token, { ownerId: "another" }).expect(400);
});
test("T11 T12 unsupported media types and malformed requests fail safely", async () => {
  const { f, secret, send } = await setup();
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const bad = await f.api
      .post("/api/device/events")
      .set("Authorization", "Bearer " + secret)
      .set("Content-Type", "application/json; charset=iso-8859-1")
      .send('{"text":"private-value"}');
    const invalid = await send([row(1, "private-value".repeat(900))]).expect(413);
    await send([row(1, "private-value")]).expect(200);
    const output = JSON.stringify([bad.text, invalid.text, log.mock.calls, error.mock.calls]);
    expect(output).not.toContain(secret);
    expect(output).not.toContain("private-value");
    expect(bad.status).toBe(400);
  } finally {
    log.mockRestore();
    error.mockRestore();
  }
});
