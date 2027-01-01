import { useEffect, useState } from "react";
import type { Capture } from "../../packages/contracts/events";
import { api, list, type Device, type Run } from "./client";
export type Source = Capture & { id: string; deviceId: string };
export function Workspace({
  device,
  secret,
  token,
  run,
}: {
  device?: Device;
  secret: string;
  token: string;
  run: Run;
}) {
  const [rows, update] = useState<Source[]>([]);
  const [batch, set] = useState<Capture[]>([]);
  const [result, show] = useState("");
  async function load() {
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
        <h2>Timeline</h2>
        <button type="button" className="light" onClick={() => run(load)}>
          Refresh timeline
        </button>
        {!rows.length && <p>No captures yet.</p>}
        {rows.map((row) => (
          <div className="entry" key={row.id}>
            <small>
              {row.capturedAt} · #{row.sequence}
            </small>
            <p>{row.text}</p>
            <code>
              {row.deviceId} / {row.eventId}
            </code>
          </div>
        ))}
      </section>
    </>
  );
}
