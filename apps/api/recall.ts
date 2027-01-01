import type { Express } from "express";
import { z } from "zod";
import { authorize, type Options } from "./auth";
import { type Tx, missing } from "./core";
import { page } from "./devices";
import { normalize, resolve, sentences } from "./rules";
const noAnswer = "I couldn't find a memory that supports that answer.";
function words(text: string) {
  return (normalize(text).match(/[\p{L}\p{N}]+/gu) ?? []).map((s) =>
    s.length > 5 ? s.replace(/ing$/, "") : s,
  );
}
export function match(question: string) {
  const q = normalize(question);
  const patterns = [
    ["decision", /^what did i decide(?: about (.+))?$/],
    ["intention", /^what will i do(?: about (.+))?$/],
    ["repeat", /^what do i keep mentioning(?: about (.+))?$/],
  ] as const;
  for (const [kind, re] of patterns) {
    const parts = q.match(re);
    if (!parts) continue;
    const topics = words(parts[1] ?? "").filter((w) => !["a", "an", "the", "to", "my"].includes(w));
    if (parts[1] && !topics.length) return;
    return { kind, topics };
  }
}
async function read(
  tx: Tx,
  ownerId: string,
  filter: { kind?: string; id?: string },
  skip = 0,
  take?: number,
) {
  const rows = await tx.memory.findMany({
    where: { ownerId, ...filter },
    skip,
    take,
    orderBy: [{ latest: "desc" }, { id: "asc" }],
    include: {
      sources: {
        where: { ownerId },
        include: { event: true },
        orderBy: [{ event: { capturedAt: "desc" } }, { eventId: "asc" }],
      },
    },
  });
  return rows
    .map(({ sources, ...memory }) => ({
      ...memory,
      sources: sources.map(({ event }) => {
        const comparable = (s: string, at: Date) =>
          normalize(memory.kind === "repeat" ? s : resolve(s, at));
        const excerpt = sentences(event.text).find(
          (s) => comparable(s, event.capturedAt) === comparable(memory.quote, memory.latest),
        );
        if (!excerpt) throw Error("Missing evidence");
        return {
          id: event.id,
          eventId: event.eventId,
          deviceId: event.deviceId,
          capturedAt: event.capturedAt,
          excerpt,
          resolved: resolve(excerpt, event.capturedAt),
        };
      }),
    }))
    .filter((m) => m.sources.length);
}
export function recall(app: Express, options: Options) {
  app.get(
    "/api/memories",
    authorize(options, "owner", ({ tx, ownerId }, req) =>
      read(tx, ownerId, {}, page.parse(req.query).page * 50, 50),
    ),
  );
  app.get(
    "/api/memories/:id",
    authorize(
      options,
      "owner",
      async ({ tx, ownerId }, req) =>
        (await read(tx, ownerId, { id: String(req.params.id) }))[0] ?? missing(),
    ),
  );
  app.post(
    "/api/ask",
    authorize(options, "owner", async ({ tx, ownerId }, req) => {
      const { question } = z
        .strictObject({ question: z.string().trim().min(1).max(500) })
        .parse(req.body);
      const intent = match(question);
      const citations = intent
        ? (await read(tx, ownerId, { kind: intent.kind }))
            .filter((m) => intent.topics.every((w) => words(m.quote).includes(w)))
            .slice(0, 3)
        : [];
      return { answer: citations.map((m) => m.quote).join(" ") || noAnswer, citations };
    }),
  );
}
