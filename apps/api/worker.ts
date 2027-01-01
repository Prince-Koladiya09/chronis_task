import { Prisma } from "@prisma/client";
import { db } from "./db";
import { type Clock, type Tx, lock } from "./core";
const day = 86400000;
export async function expire(tx: Tx, ownerId: string, now: Date) {
  await tx.exportJob.updateMany({
    where: { ownerId, status: { not: "expired" }, snapshotAt: { lte: new Date(+now - day) } },
    data: { status: "expired", artifact: null, frozen: Prisma.DbNull },
  });
}
export async function processJob(id: string, clock: Clock, beforePublish?: () => Promise<void>) {
  const candidate = await db.exportJob.findUnique({
    where: { id },
    select: { ownerId: true, generation: true },
  });
  if (!candidate) return;
  const { ownerId, generation } = candidate;
  async function guarded<T>(action: (tx: Tx) => Promise<T>) {
    return db.$transaction(async (tx) => {
      const owner = await lock(tx, ownerId);
      if (owner.pending || owner.generation !== generation) return;
      await expire(tx, ownerId, clock());
      return action(tx);
    });
  }
  const job = await guarded(async (tx) => {
    const row = await tx.exportJob.findUnique({ where: { id, ownerId } });
    if (
      !row ||
      !(row.status === "queued" || (row.status === "running" && +row.updated <= +clock() - 60000))
    )
      return;
    if (row.attempts >= 3) {
      await tx.exportJob.update({
        where: { id },
        data: { status: "failed", frozen: Prisma.DbNull },
      });
      return;
    }
    return tx.exportJob.update({
      where: { id },
      data: { status: "running", updated: clock(), attempts: { increment: 1 } },
    });
  });
  if (!job) return;
  const artifact = JSON.stringify(job.frozen, null, 2);
  await beforePublish?.();
  await guarded((tx) =>
    tx.exportJob.updateMany({
      where: { id, ownerId, generation, status: "running", attempts: job.attempts },
      data: { artifact, status: "ready", frozen: Prisma.DbNull },
    }),
  );
}
export async function tick(clock: Clock) {
  const now = clock();
  const jobs = await db.exportJob.findMany({
    where: {
      OR: [
        { status: "queued" },
        { status: "running", updated: { lte: new Date(+now - 60000) } },
        { status: { not: "expired" }, snapshotAt: { lte: new Date(+now - day) } },
      ],
    },
    select: { id: true },
    orderBy: { snapshotAt: "asc" },
    take: 20,
  });
  for (const job of jobs) await processJob(job.id, clock);
}
