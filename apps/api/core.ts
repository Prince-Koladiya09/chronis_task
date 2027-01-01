import { createHash, randomBytes } from "node:crypto";
import { type Prisma } from "@prisma/client";
import type { ErrorRequestHandler } from "express";
import { z } from "zod";

export type Tx = Prisma.TransactionClient;
export type Clock = () => Date;
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const secret = () => randomBytes(32).toString("hex");
export class Problem extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function reject(
  status = 401,
  code = "unauthorized",
  message = "Sign in again or check your credentials.",
): never {
  throw new Problem(status, code, message);
}
export const missing = () => reject(404, "missing", "Resource unavailable.");
export const errors: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    const large = issue.code === "too_big" || issue.message === "byte limit";
    res
      .status(large ? 413 : 400)
      .json({
        code: large ? "limit" : "invalid",
        message:
          (large ? "Size limit exceeded" : "Invalid value") +
          " at " +
          (issue.path.join(".") || "request"),
      });
    return;
  }
  const p =
    error instanceof Problem
      ? error
      : error.status === 413
        ? new Problem(413, "limit", "Request exceeds 1 MiB.")
        : error.status === 400
          ? new Problem(400, "invalid", "Malformed request.")
          : new Problem(500, "internal", "Request failed. Please retry.");
  res.status(p.status).json({ code: p.code, message: p.message });
};
export async function lock(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
  return tx.user.findUniqueOrThrow({ where: { id } });
}
