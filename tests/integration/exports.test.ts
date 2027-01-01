import { test, expect } from "vitest";
import { db } from "../../apps/api/db";
import { row, setup } from "./helpers";
test("T08 frozen snapshot excludes later backdated captures and credentials", async () => {
  const { f, token, send, secret } = await setup();
  await send([row(3)]).expect(200);
  const { body } = await f.post("exports", token).expect(202);
  await send([row(2, "late note")]).expect(200);
  const job = await db.exportJob.findUniqueOrThrow({ where: { id: body.id } });
  const raw = JSON.stringify(job.frozen);
  expect(raw).toContain(row(3).text);
  for (const forbidden of ["late note", "digest", "password", secret, token])
    expect(raw).not.toContain(forbidden);
  const other = await f.signup();
  await f.get("exports/" + body.id, other.token).expect(404);
});
import { processJob } from "../../apps/api/worker";
test("T01 T08 private download, independent status and 24 hour expiry", async () => {
  const { f, token, send } = await setup();
  await send([row(1)]).expect(200);
  const job = (await f.post("exports", token)).body;
  const path = "exports/" + job.id;
  await f.get(path + "/download", token).expect(404);
  await send([row(2)]).expect(200);
  await processJob(job.id, () => new Date(job.snapshotAt));
  const b = await f.signup();
  await f.get(path + "/download", b.token).expect(404);
  expect((await f.get(path + "/download", token)).body.events).toHaveLength(1);
  await processJob(job.id, () => new Date(+new Date(job.snapshotAt) + 86400000));
  expect((await f.get(path, token)).body.status).toBe("expired");
  await f.get(path + "/download", token).expect(404);
});
