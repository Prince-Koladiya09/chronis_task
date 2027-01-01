export const dayMs = 86400000;
export function normalize(quote: string) {
  return quote
    .normalize("NFC")
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, " ")
    .replace(/[.!?。！？,;:]+$/u, "")
    .trim();
}
export function sentences(text: string) {
  return (
    text
      .match(/[^.!?。！？\n]+[.!?。！？]*/gu)
      ?.map((s) => s.trim())
      .filter((s) => normalize(s)) ?? []
  );
}
export function kindOf(quote: string) {
  if (/^i decided\s+\S/iu.test(normalize(quote))) return "decision";
  if (/^i will\s+\S/iu.test(normalize(quote))) return "intention";
}
export function resolve(quote: string, at: Date) {
  const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  return quote.replace(
    /\b(today|yesterday|tomorrow|last\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/gi,
    (word) => {
      const value = word.toLowerCase();
      const offset = value.startsWith("last")
        ? -((at.getUTCDay() - weekdays.indexOf(value.split(/\s+/)[1]) + 7) % 7 || 7)
        : value === "today"
          ? 0
          : value === "yesterday"
            ? -1
            : 1;
      return new Date(+at + offset * dayMs).toISOString().slice(0, 10);
    },
  );
}
