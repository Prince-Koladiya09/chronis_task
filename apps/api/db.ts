import { PrismaClient } from "@prisma/client";
if (
  process.env.VITEST &&
  process.env.DATABASE_URL !== "postgresql://postgres:fixture@127.0.0.1:15439/chronis_test"
)
  throw Error("Unsafe integration database");
export const db = new PrismaClient({ errorFormat: "minimal" });
