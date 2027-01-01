import { test, expect } from "vitest";
import { setup, row } from "./helpers";
import { db } from "../../apps/api/db";
import { verifyAudit } from "../../apps/api/audit";
test("T12 minimal append-only audit with independent verification", async () => {
  const { f, token, send, secret } = await setup();
  await send([row(2, "private fixture")]).expect(200);
  const ownerId = (await f.get("events", token)).body[0].ownerId;
  await f.post("privacy/erase", token, { confirm: "ERASE" }).expect(200);
  const audit = await db.eraseAudit.findFirstOrThrow({ where: { ownerId } });
  for (const text of ["private fixture", token, secret])
    expect(JSON.stringify(audit)).not.toContain(text);
  expect(await verifyAudit(db, ownerId)).toBe(true);
  await expect(
    db.eraseAudit.update({ where: { id: audit.id }, data: { counts: {} } }),
  ).rejects.toThrow();
  await db.auditCheckpoint.update({ where: { ownerId }, data: { digest: "changed" } });
  expect(await verifyAudit(db, ownerId)).toBe(false);
});
