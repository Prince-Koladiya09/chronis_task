import { createHmac } from "node:crypto";
import type { Tx } from "./core";
async function checksum(tx: Tx, ownerId: string) {
  const rows = await tx.eraseAudit.findMany({ where: { ownerId }, orderBy: { id: "asc" } });
  let digest = "";
  for (const row of rows) {
    const hmac = createHmac("sha256", process.env.AUDIT_KEY || "local-fixture-only");
    digest = hmac
      .update(JSON.stringify([digest, row.id, row.ownerId, row.at, row.counts]))
      .digest("hex");
  }
  return digest;
}
export async function verifyAudit(tx: Tx, ownerId: string) {
  const checkpoint = await tx.auditCheckpoint.findUnique({ where: { ownerId } });
  return (checkpoint?.digest ?? "") === (await checksum(tx, ownerId));
}
export async function record(tx: Tx, ownerId: string, at: Date, counts: Record<string, number>) {
  if (!(await verifyAudit(tx, ownerId))) throw Error("Audit verification failed");
  await tx.eraseAudit.create({ data: { ownerId, at, counts } });
  const digest = await checksum(tx, ownerId);
  await tx.auditCheckpoint.upsert({
    where: { ownerId },
    create: { ownerId, digest },
    update: { digest },
  });
}
