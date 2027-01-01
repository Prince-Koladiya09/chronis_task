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
