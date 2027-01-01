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
import { processJob } from "../../apps/api/worker";
import { db } from "../../apps/api/db";
test("T01 T08 two owners sharing a name see independent citations and snapshots", async () => {
  const a = await setup(),
    b = await setup();
  await a.send([row(1, "I decided to call Mira.")]).expect(200);
  await b.send([row(2, "I decided to email Mira.")]).expect(200);
  const query = { question: "What did I decide about Mira?" };
  const read = () => a.f.post("ask", a.token, query);
  const first = await read();
  expect(first.body.answer).toBe("I decided to call Mira.");
  const job = (await a.f.post("exports", a.token)).body;
  await processJob(job.id, () => new Date(job.snapshotAt));
  const download = await a.f.get("exports/" + job.id + "/download", a.token).expect(200);
  expect(download.text).not.toContain("email Mira");
  await a.f.post("privacy/erase", a.token, { confirm: "ERASE" }).expect(200);
  expect((await b.f.post("ask", b.token, query)).body.answer).toBe("I decided to email Mira.");
});
test("T08 T09 interrupted packaging retries are bounded and invalidation wins", async () => {
  const { f, token, send } = await setup();
  await send([row(1)]).expect(200);
  const first = (await f.post("exports", token)).body;
  let time = Date.parse(first.snapshotAt);
  const clock = () => new Date(time);
  for (let i = 0; i < 3; i++) {
    await expect(
      processJob(first.id, clock, async () => {
        throw Error("fixture interruption");
      }),
    ).rejects.toThrow("fixture interruption");
    time += 61000;
  }
  await processJob(first.id, clock);
  expect((await f.get("exports/" + first.id, token)).body.status).toBe("failed");
  const second = (await f.post("exports", token)).body;
  const id = (await f.get("events", token)).body[0].id;
  await processJob(second.id, clock, async () => {
    await f.api
      .delete("/api/events/" + id)
      .set("Authorization", "Bearer " + token)
      .send({ confirm: true })
      .expect(200);
  });
  expect(await db.exportJob.findUnique({ where: { id: second.id } })).toBeNull();
});
