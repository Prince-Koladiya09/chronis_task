export type Memory = {
  id: string;
  kind: string;
  quote: string;
  latest: string;
  sources: { id: string; eventId: string; capturedAt: string; excerpt: string; resolved: string }[];
};
export type Answer = { answer: string; citations: Memory[] };
export function Evidence({ memory: m }: { memory: Memory }) {
  return (
    <details className="entry">
      <summary>
        {m.kind} · {m.quote} ({m.sources.length} sources)
      </summary>
      <h3>Why this memory?</h3>
      <p>
        {m.kind === "repeat"
          ? "3 distinct days in 30 days."
          : m.kind === "decision"
            ? "The sentence starts with “I decided”."
            : "The sentence starts with “I will”."}
      </p>
      <p>UTC dates · {[...new Set(m.sources.map((s) => s.capturedAt.slice(0, 10)))].join(", ")}</p>
      {m.sources.map((s) => (
        <blockquote key={s.id}>
          <a href={"#event-" + s.id}>{s.eventId}</a> · {s.capturedAt}
          <p>{s.excerpt}</p>
          {s.resolved !== s.excerpt && <strong>{s.resolved}</strong>}
        </blockquote>
      ))}
    </details>
  );
}
