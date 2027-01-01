import type { Capture } from "../../packages/contracts/events";
export function scenario(kind: "duplicate" | "delayed", at: Date, id: string): Capture[] {
  const entry = {
    eventId: id,
    sequence: 0,
    capturedAt: at.toISOString(),
    text: "I decided to practice German.",
  };
  return kind === "duplicate" ? [entry, { ...entry }] : [entry];
}
