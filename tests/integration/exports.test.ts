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
