import { test, expect } from "vitest";
import request from "supertest";
import { setup, row } from "./helpers";
import { processJob } from "../../apps/api/worker";
import { createApp } from "../../apps/api/app";
import { db } from "../../apps/api/db";
test("T09 pause authenticated device and worker then erase before either can commit", async () => {
  const { f, token, send, secret } = await setup();
  await send([row(1)]).expect(200);
  const ownerId = (await f.get("events", token)).body[0].ownerId;
  const job = (await f.post("exports", token)).body;
  const now = () => new Date(job.snapshotAt);
  const upload = Promise.withResolvers<void>(),
    publish = Promise.withResolvers<void>(),
    resume = Promise.withResolvers<void>();
  const api = request(
    createApp({
      now,
      beforeLock: async () => {
        upload.resolve();
        await resume.promise;
      },
    }),
  );
  const write = api
    .post("/api/device/events")
    .set("Authorization", "Bearer " + secret)
    .send({ events: [row(2)] })
    .then((r) => r.status);
  const worker = processJob(job.id, now, async () => {
    publish.resolve();
    await resume.promise;
  });
  await Promise.all([upload.promise, publish.promise]);
  try {
    await f.post("privacy/erase", token, { confirm: "ERASE" }).expect(200);
  } finally {
    resume.resolve();
  }
  expect(await write).toBe(401);
  await worker;
  expect(await db.exportJob.count({ where: { ownerId } })).toBe(0);
  expect(await db.event.count({ where: { ownerId } })).toBe(0);
});
