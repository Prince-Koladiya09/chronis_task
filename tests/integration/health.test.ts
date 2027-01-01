import request from "supertest";
import { test } from "vitest";
import { createApp } from "../../apps/api/app";
test("migrated database is available", async () => {
  await request(createApp())
    .get("/api/health")
    .expect("Cache-Control", "no-store")
    .expect(200, { ready: true });
});
