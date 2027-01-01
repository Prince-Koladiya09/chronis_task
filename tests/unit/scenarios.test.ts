import { test, expect } from "vitest";
import { scenario } from "../../apps/web/scenarios";
import { batch } from "../../packages/contracts/events";
test("synthetic scenarios preserve IDs and use real request shape", () => {
  const at = new Date("2027-01-01T00:00Z");
  const events = scenario("duplicate", at, "unique");
  expect(batch.parse({ events }).events[0]).toEqual({ ...events[1], capturedAt: at });
  expect(scenario("delayed", at, "other")[0].capturedAt).toBe(at.toISOString());
});
