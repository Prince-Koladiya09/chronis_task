import { test, expect } from "vitest";
import { groups } from "../../apps/api/groups";
function notes(days: number[], text = "Go.") {
  return days.map((d, i) => ({ id: String(i), capturedAt: new Date(Date.UTC(2027, 0, d)), text }));
}
test("T06 latest window, same day, boundaries and fallback", () => {
  expect(groups(notes([1, 2, 30]))[0].items.length).toBe(3);
  expect(groups(notes([1, 2, 31]))).toHaveLength(0);
  expect(groups(notes([1, 1, 1]))).toHaveLength(0);
  expect(groups(notes([1, 2, 3, 40, 41, 42]))[0].items[0].id).toBe("3");
  expect(groups(notes([1, 2, 3, 40, 42]))[0].items[0].id).toBe("0");
});
test("separate commitments with different dates", () => {
  expect(groups(notes([1, 2], "I will go tomorrow."))).toHaveLength(2);
});
