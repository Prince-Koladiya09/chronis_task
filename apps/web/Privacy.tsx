import { useState, useEffect } from "react";
import { api, type Run } from "./client";
type Job = { id: string; status: string; snapshotAt: string };
export function Privacy({
  token,
  run,
  leave,
}: {
  token: string;
  run: Run;
  leave: (text: string) => void;
}) {
  const [job, show] = useState<Job>(),
    [error, report] = useState("");
  const [confirmation, confirm] = useState("");
  const refresh = async (id: string) => {
    report("");
    show(await api<Job>("exports/" + id, token));
  };
  useEffect(() => {
    if (!job || error || !["queued", "running"].includes(job.status)) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const next = await api<Job>("exports/" + job.id, token);
        if (current) show(next);
      } catch {
        if (current) report("Status unavailable. Check again or start a new export.");
      }
    }, 1200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [job, error, token]);
  return (
    <section>
      <h2>Privacy</h2>
      <p>
        Snapshots expire after 24 hours. Deleting an event invalidates exports. Files already
        downloaded cannot be recalled.
      </p>
      <button
        type="button"
        onClick={() =>
          run(async () => {
            report("");
            show(await api<Job>("exports", token, {}));
          })
        }
      >
        Start export
      </button>
      {job && (
        <>
          <p role="status">
            {job.status} · {job.snapshotAt}
          </p>
          <button type="button" className="light" onClick={() => run(() => refresh(job.id))}>
            Check status
          </button>
          {job.status === "ready" && (
            <button
              type="button"
              onClick={() =>
                run(async () => {
                  const data = await api<unknown>("exports/" + job.id + "/download", token);
                  const link = document.createElement("a");
                  link.href = URL.createObjectURL(
                    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
                  );
                  link.download = "chronis.json";
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                })
              }
            >
              Download JSON
            </button>
          )}
        </>
      )}
      <p role="alert">{error}</p>
      <h3>Erase personal data</h3>
      <p>
        This permanently removes devices, captures, replay markers, memories and exports. Your
        account and minimal audit history remain. You will be signed out.
      </p>
      <label>
        Type ERASE to confirm
        <input value={confirmation} onChange={(e) => confirm(e.target.value)} />
      </label>
      <button
        type="button"
        className="danger"
        disabled={confirmation !== "ERASE"}
        onClick={() =>
          run(async () => {
            const counts = await api<Record<string, number>>("privacy/erase", token, {
              confirm: confirmation,
            });
            leave(
              "Erased. " +
                Object.entries(counts)
                  .map(([k, v]) => k + " " + v)
                  .join(", ") +
                ". Sign in again.",
            );
          })
        }
      >
        Erase permanently
      </button>
    </section>
  );
}
