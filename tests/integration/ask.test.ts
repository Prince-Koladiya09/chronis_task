import { test, expect } from "vitest";
import { setup, row } from "./helpers";
test("T01 T07 same name stays private, resolved date and no stale answers", async () => {
  const { f, token, send } = await setup(),
    b = await f.signup();
  await send([row(5, "I decided to learn German last Tuesday with Mira.")]).expect(200);
  const ask = (t: string, question = "What did I decide about learning German?") =>
    f.post("ask", t, { question });
  const response = (await ask(token)).body;
  const memory = response.citations[0];
  expect(memory.sources[0].resolved).toContain("2026-12-29");
  await f.get("memories/" + memory.id, b.token).expect(404);
  expect((await ask(b.token)).body.citations).toEqual([]);
  expect((await ask(token, "Who is Mira?")).body.citations).toEqual([]);
  const remove = (key: string) =>
    f.api
      .delete("/api/events/" + memory.sources[0].id)
      .set("Authorization", "Bearer " + key)
      .send({ confirm: true });
  await remove(b.token).expect(404);
  await remove(token).expect(200);
  expect((await ask(token)).body).toEqual({
    answer: "I couldn't find a memory that supports that answer.",
    citations: [],
  });
});
test("T05 repeated evidence spans two devices and late arrivals", async () => {
  const { f, send, token } = await setup();
  await send([row(1), row(3)]).expect(200);
  const { body } = await f.post("devices", token, { name: "second" });
  await f.post("device/switch", body.secret, { revision: 1, on: true });
  await f.post("device/events", body.secret, { events: [row(6)] }).expect(200);
  const answer = await f.post("ask", token, { question: "What do I keep mentioning?" });
  expect(answer.body.citations[0].sources).toHaveLength(3);
});
