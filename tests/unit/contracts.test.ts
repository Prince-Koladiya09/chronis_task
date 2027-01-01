import { test, expect } from "vitest";
import { batch } from "../../packages/contracts/events";
test("T11 accepts UTF-8 bytes at limit, rejects invalid payloads", () => {
  const row = {
    eventId: "a",
    text: "👋".repeat(2048),
    sequence: 0,
    capturedAt: "2026-01-01T01:00:00+01:00",
  };
  expect(batch.parse({ events: [row] }).events[0].capturedAt.toISOString()).toBe(
    "2026-01-01T00:00:00.000Z",
  );
  for (const change of [
    { text: row.text + "a" },
    { capturedAt: "2026-02-30T00:00Z" },
    { capturedAt: "2026-01-01T00:00" },
    { sequence: -1 },
    { text: "\0" },
    { ownerId: "x" },
  ])
    expect(batch.safeParse({ events: [{ ...row, ...change }] }).success).toBe(false);
});
