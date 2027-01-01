import { argon2id, hash, verify } from "argon2";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { reject } from "./core";
const credentials = z.strictObject({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(10).max(256),
});
export async function account(input: unknown, signup: boolean) {
  const { email, password } = credentials.parse(input);
  if (signup) {
    try {
      return await db.user.create({
        data: { email, password: await hash(password, { type: argon2id }) },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
        reject(409, "exists", "Account unavailable.");
      throw e;
    }
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verify(user.password, password)))
    reject(401, "invalid_login", "Check email and password.");
  return user;
}
