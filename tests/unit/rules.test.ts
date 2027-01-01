import { test, expect } from "vitest";
import { sentences, normalize, kindOf, resolve } from "../../apps/api/rules";
test("preserve quotes and negation and normalize NFC", () => {
  const quotes = sentences(" I decided to wait. I WILL not go!\nI will.");
  expect(quotes.map(kindOf)).toEqual(["decision", "intention", undefined]);
  expect(quotes[1]).toBe("I WILL not go!");
  expect(normalize("  CAFE\u0301   now!")).toBe("café now");
  expect(normalize("not go")).not.toBe(normalize("go"));
});
test("T07 strict prior Tuesday and UTC rollover", () => {
  expect(resolve("last Tuesday, yesterday, today, tomorrow", new Date("2027-01-05T01:00Z"))).toBe(
    "2026-12-29, 2027-01-04, 2027-01-05, 2027-01-06",
  );
  expect(resolve("today", new Date("2027-01-05T01:00+02:00"))).toBe("2027-01-04");
});
