import type { Express, Request, Response } from "express";
import { z } from "zod";
import { account } from "./accounts";
import { db } from "./db";
import { type Clock, type Tx, digest, lock, reject, secret } from "./core";
export type Options = { now: Clock; beforeLock?: (path: string) => Promise<void> };
export type Context = {
  tx: Tx;
  ownerId: string;
  deviceId: string;
  key: string;
  now: Date;
  generation: number;
};
export function authorize(
  options: Options,
  principal: "owner" | "device",
  action: (ctx: Context, req: Request) => Promise<unknown>,
  status = 200,
) {
  return async (req: Request, res: Response) => {
    const token = req.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!token) reject();
    const key = digest(token);
    const where = { digest: key };
    const include = { owner: { select: { generation: true, pending: true } } };
    const auth =
      principal === "owner"
        ? await db.session.findUnique({ where, include })
        : await db.device.findUnique({ where, include });
    if (!auth || auth.owner.pending) reject();
    const ownerId = auth.ownerId;
    await options.beforeLock?.(req.path);
    const result = await db.$transaction(
      async (tx) => {
        const user = await lock(tx, ownerId);
        if (user.pending || user.generation !== auth.owner.generation) reject();
        const now = options.now();
        let deviceId = "";
        if (principal === "owner") {
          const session = await tx.session.findUnique({ where });
          if (session?.ownerId !== ownerId || session.expires <= now) reject();
        } else {
          const device = await tx.device.findUnique({ where });
          if (device?.ownerId !== ownerId) reject();
          deviceId = device.id;
        }
        return action({ tx, ownerId, deviceId, key, now, generation: user.generation }, req);
      },
      { timeout: 20000 },
    );
    // Erase returns cleanup work that can only run after the pending flag commits.
    res.status(status).json(typeof result === "function" ? await result() : result);
  };
}
export function sessions(app: Express, options: Options) {
  for (const mode of ["signup", "login"]) {
    app.post("/api/auth/" + mode, async (req, res) => {
      const user = await account(req.body, mode === "signup");
      const token = secret();
      const expires = new Date(+options.now() + 8 * 3600000);
      await db.$transaction(async (tx) => {
        const current = await lock(tx, user.id);
        if (current.pending || current.generation !== user.generation) reject();
        await tx.session.create({ data: { ownerId: user.id, digest: digest(token), expires } });
      });
      res.json({ email: user.email, token, expires });
    });
  }
  app.post(
    "/api/auth/logout",
    authorize(options, "owner", async ({ tx, key }, req) => {
      z.strictObject({}).parse(req.body ?? {});
      await tx.session.delete({ where: { digest: key } });
      return { revoked: true };
    }),
  );
}
