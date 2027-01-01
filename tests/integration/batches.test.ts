import { test, expect } from "vitest";
import { setup, row } from "./helpers";
test("T03 T04 parallel retries, stable chronology and atomic rollback", async () => {
  const { send, f, token } = await setup();
  const batch = [row(5), row(1), row(3)];
  const results = await Promise.all([send(batch).expect(200), send(batch).expect(200)]);
  expect(results.map((r) => r.body.inserted).sort()).toEqual([0, 3]);
  expect(results.map((r) => r.body.duplicates).sort()).toEqual([0, 3]);
  await send([row(2), row(1, "changed")]).expect(409);
  const rows = await f.get("events", token).expect(200);
  expect(rows.body.map((e: { sequence: number }) => e.sequence)).toEqual([2, 4, 6]);
  expect(rows.body[0].text).toBe(row(1).text);
});
test("T11 enforce request and text limits without reflecting content", async () => {
  const { send, f, token } = await setup();
  const content = "<script>private-note</script>";
  const bad = await send([row(1), row(2, content + "a".repeat(8192))]).expect(413);
  expect(bad.text).not.toContain("private-note");
  await send([row(1, "a".repeat(1048576))]).expect(413);
  await send([{ ...row(1), capturedAt: "2026-02-30T00:00:00Z" }]).expect(400);
  await f.get("events", token).expect(200, []);
  await send([row(1, "👋".repeat(2048)), row(2, content)]).expect(200);
});
test("timeline filters use literal phrase and inclusive UTC range", async () => {
  const { f, token, send } = await setup();
  await send([row(1, "100% done"), row(3, "1000 done")]).expect(200);
  const device = (await f.get("devices", token)).body[0].id;
  const query = { device, phrase: "100%", from: "2027-01-01", to: "2027-01-03" };
  expect((await f.post("events/search", token, query)).body).toHaveLength(1);
  expect(
    (await f.post("events/search", token, { ...query, from: "2027-01-02" })).body,
  ).toHaveLength(0);
});
