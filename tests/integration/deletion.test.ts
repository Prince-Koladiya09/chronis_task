import { test, expect } from "vitest";
import { row, setup } from "./helpers";
import { db } from "../../apps/api/db";
test("T05 T10 late completion, four dates, source deletion and replay", async () => {
  const { f, send, token } = await setup();
  await send([row(5), row(1), row(3, "PRACTICE german!")]).expect(200);
  const rows = (await f.get("events", token)).body;
  const where = { ownerId: rows[0].ownerId };
  const read = () => db.memory.findMany({ where, include: { sources: true } });
  expect((await read())[0].sources).toHaveLength(3);
  await send([row(2)]).expect(200);
  const remove = (id: string) =>
    f.api
      .delete("/api/events/" + id)
      .set("Authorization", "Bearer " + token)
      .send({ confirm: true });
  await remove(rows[1].id).expect(200);
  expect((await read())[0].sources).toHaveLength(3);
  await send([row(3)]).expect(409);
  await remove(rows[0].id).expect(200);
  expect(await read()).toHaveLength(0);
});
