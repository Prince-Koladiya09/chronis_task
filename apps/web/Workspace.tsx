import { useEffect, useState } from "react";
import type { Capture } from "../../packages/contracts/events";
import { api, list, type Device, type Run } from "./client";
import { Evidence, type Memory, type Answer } from "./Evidence";
import { Privacy } from "./Privacy";
import { scenario } from "./scenarios";
export type Source = Capture & { id: string; deviceId: string };
export function Workspace({
  devices,
  leave,
  device,
  secret,
  token,
  run,
}: {
  devices: Device[];
  leave: (message: string) => void;
  device?: Device;
  secret: string;
  token: string;
  run: Run;
}) {
  const [version, invalidate] = useState(0);
  const [rows, update] = useState<Source[]>([]);
  const [batch, set] = useState<Capture[]>([]);
  const [result, show] = useState("");
  const [memories, remember] = useState<Memory[]>([]),
    [answer, reply] = useState<Answer>();
  const [filtered, filter] = useState<Source[]>();
  async function load() {
    filter(undefined);
    reply(undefined);
    remember(await list<Memory>("memories", token));
    update(await list<Source>("events", token));
  }
  useEffect(() => {
    run(load);
  }, []);
  const add = () =>
    set([
      ...batch,
      {
        eventId: crypto.randomUUID(),
        sequence: batch.length,
        capturedAt: new Date().toISOString(),
        text: "",
      },
    ]);
  return (
    <>
      <section>
        <h2>Capture simulator</h2>
        {(import.meta.env.DEV || import.meta.env.VITE_SCENARIOS === "local") && device && (
          <details>
            <summary>Local scenarios</summary>
            <p>These replace the draft. Send the batch to test the actual switch rules.</p>
            <button
              type="button"
              onClick={() => set(scenario("duplicate", new Date(), crypto.randomUUID()))}
            >
              Duplicate batch
            </button>
            <button
              type="button"
              onClick={() =>
                set(scenario("delayed", new Date(device.reportedAt), crypto.randomUUID()))
              }
            >
              Delayed event
            </button>
          </details>
        )}
        <p>Use an ISO time with an offset inside an ON interval. A resend keeps every ID.</p>
        {batch.map((row, i) => (
          <div className="entry" key={i}>
            {(["eventId", "capturedAt", "sequence", "text"] as const).map((field) => (
              <label key={field}>
                {field}
                <input
                  type={field === "sequence" ? "number" : "text"}
                  value={row[field]}
                  onChange={(e) =>
                    set(
                      batch.map((r, j) =>
                        j === i
                          ? {
                              ...r,
                              [field]:
                                field === "sequence" ? Number(e.target.value) : e.target.value,
                            }
                          : r,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button
              className="light"
              type="button"
              onClick={() => set(batch.filter((_, j) => j !== i))}
            >
              Remove row
            </button>
          </div>
        ))}
        <button type="button" className="light" onClick={add} disabled={batch.length >= 100}>
          Add event
        </button>{" "}
        <button
          type="button"
          disabled={!device || !secret || !batch.length}
          onClick={() =>
            run(async () => {
              show("");
              const counts = await api<{ inserted: number; duplicates: number }>(
                "device/events",
                secret,
                { events: batch },
              );
              show(counts.inserted + " stored · " + counts.duplicates + " duplicates");
              await load();
            }, true)
          }
        >
          Send batch
        </button>
        <output>{result}</output>
      </section>
      <section>
        <h2>Ask Chronis</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const question = new FormData(e.currentTarget).get("question");
            reply(undefined);
            run(async () => reply(await api<Answer>("ask", token, { question })));
          }}
        >
          <label>
            Question
            <input name="question" required placeholder="What did I decide about German?" />
          </label>
          <button type="submit">Ask</button>
        </form>
        <p>Try “What will I do?” or “What do I keep mentioning?”</p>
        {answer && (
          <>
            <p>{answer.answer}</p>
            {answer.citations.map((m) => (
              <div key={m.id}>
                <a onClick={() => filter(undefined)} href={"#memory-" + m.id}>
                  View memory
                </a>
                <Evidence memory={m} />
              </div>
            ))}
          </>
        )}
      </section>
      <section>
        <h2>Memories</h2>
        {!memories.length && <p>No supported memories yet.</p>}
        {memories.map((m) => (
          <div key={m.id} id={"memory-" + m.id}>
            <Evidence memory={m} />
          </div>
        ))}
      </section>
      <section>
        <h2>Timeline</h2>
        <form
          onReset={() => filter(undefined)}
          onSubmit={(e) => {
            e.preventDefault();
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              const matches: Source[] = [];
              for (let page = 0; ; page++) {
                const next = await api<Source[]>("events/search", token, { ...fields, page });
                matches.push(...next);
                if (next.length < 50) break;
              }
              filter(matches);
            });
          }}
        >
          <label>
            Phrase
            <input name="phrase" maxLength={256} />
          </label>
          <label>
            Device filter
            <select name="device">
              <option value="">All devices</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            From (UTC)
            <input type="date" name="from" />
          </label>
          <label>
            Through (UTC)
            <input type="date" name="to" />
          </label>
          <button type="submit">Search</button>
          <button type="reset" className="light">
            Reset
          </button>
        </form>
        {filtered?.length === 0 && <p>No matches. Reset the filters to see all events.</p>}
        <button type="button" className="light" onClick={() => run(load)}>
          Refresh timeline
        </button>
        {!rows.length && <p>No captures yet.</p>}
        {(filtered ?? rows).map((row) => (
          <div className="entry" key={row.id} id={"event-" + row.id}>
            <small>
              {row.capturedAt} · #{row.sequence}
            </small>
            <p>{row.text}</p>
            <code>
              {row.deviceId} / {row.eventId}
            </code>
            <button
              type="button"
              className="light"
              onClick={() => {
                if (
                  confirm(
                    "Permanently delete this event and invalidate exports? A replay marker remains until full erase.",
                  )
                )
                  run(async () => {
                    reply(undefined);
                    remember([]);
                    invalidate((n) => n + 1);
                    filter(undefined);
                    update([]);
                    set([]);
                    show("");
                    await api("events/" + row.id, token, { confirm: true }, "DELETE");
                    await load();
                  });
              }}
            >
              Delete event
            </button>
          </div>
        ))}
      </section>
      <Privacy key={version} run={run} token={token} leave={leave} />
    </>
  );
}
