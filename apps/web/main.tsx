import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { api, list, Failure, type Session, type Device, type Run } from "./client";
import "./style.css";
import { Workspace } from "./Workspace";
function App() {
  const [session, set] = useState<Session>();
  const [busy, pending] = useState(false),
    [message, say] = useState("");
  const locked = useRef(false);
  const run: Run = async (action, device = false) => {
    if (locked.current) return;
    locked.current = true;
    pending(true);
    say("");
    try {
      await action();
    } catch (e) {
      if (e instanceof Failure && e.status === 401 && session && !device) {
        set(undefined);
        say("Session expired. Sign in again.");
      } else say(e instanceof Failure ? e.message : "Connection interrupted. Please retry.");
    } finally {
      pending(false);
      locked.current = false;
    }
  };
  useEffect(() => {
    if (session) {
      const timer = setTimeout(
        () => {
          set(undefined);
          say("Session expired.");
        },
        Math.max(0, Date.parse(session.expires) - Date.now()),
      );
      return () => clearTimeout(timer);
    }
  }, [session]);
  return (
    <main>
      <header>
        <strong>◉ Chronis</strong>
        <span>Private journal</span>
      </header>
      <div className="progress" role="status">
        {busy ? "Working…" : ""}
      </div>
      <div role="alert">{message}</div>
      <fieldset disabled={busy} aria-busy={busy}>
        {session ? (
          <Journal
            key={session.token}
            session={session}
            run={run}
            leave={(msg = "") => {
              set(undefined);
              say(msg);
            }}
          />
        ) : (
          <article>
            <small>YOUR MEMORY SPACE</small>
            <h1>Remember what matters.</h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const body = Object.fromEntries(new FormData(form));
                form.password.value = "";
                const mode = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
                run(async () => set(await api<Session>("auth/" + mode, "", body)));
              }}
            >
              <label>
                Email
                <input type="email" name="email" required autoComplete="email" />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  minLength={10}
                  placeholder="At least 10 characters"
                />
              </label>
              <button type="submit" value="login">
                Sign in
              </button>
              <button className="light" type="submit" value="signup">
                Create account
              </button>
            </form>
            <p>Refreshing clears your session and device secrets from this browser.</p>
          </article>
        )}
      </fieldset>
    </main>
  );
}
function Journal({
  session,
  run,
  leave,
}: {
  session: Session;
  run: Run;
  leave: (msg?: string) => void;
}) {
  const { token, email } = session;
  const [devices, update] = useState<Device[]>([]),
    [id, choose] = useState(""),
    [secret, key] = useState(""),
    [once, reveal] = useState("");
  const [ready, loaded] = useState(false);
  const device = devices.find((d) => d.id === id);
  async function refresh() {
    const rows = await list<Device>("devices", token);
    update(rows);
    loaded(true);
    choose((old) => old || rows[0]?.id || "");
  }
  useEffect(() => {
    run(refresh);
  }, []);
  return (
    <>
      <nav>
        <span>{email}</span>
        <button
          type="button"
          className="light"
          onClick={() =>
            run(async () => {
              await api("auth/logout", token, {});
              leave();
            })
          }
        >
          Sign out
        </button>
      </nav>
      <aside>
        {device ? device.name + " · Capture " + (device.on ? "ON" : "OFF") : "No device selected"}
      </aside>
      <section>
        <h2>Devices</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const name = new FormData(form).get("label");
            run(async () => {
              const { secret, ...row } = await api<Device & { secret: string }>("devices", token, {
                name,
              });
              update([...devices, row]);
              choose(row.id);
              key(secret);
              reveal(secret);
              form.reset();
            });
          }}
        >
          <label>
            New device
            <input name="label" required maxLength={80} />
          </label>
          <button type="submit">Register</button>
        </form>
        <button type="button" className="light" onClick={() => run(refresh)}>
          Refresh devices
        </button>
        {once && (
          <p>
            Save this secret now. It is shown once. <code>{once}</code>
            <button type="button" onClick={() => reveal("")}>
              Hide
            </button>
          </p>
        )}
        {device && (
          <>
            <label>
              Selected device
              <select
                value={id}
                onChange={(e) => {
                  choose(e.target.value);
                  key("");
                  reveal("");
                }}
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {d.id.slice(0, 6)}
                  </option>
                ))}
              </select>
            </label>
            <p>Last confirmed {device.reportedAt}</p>
            <label>
              Device secret
              <input
                type="password"
                autoComplete="off"
                value={secret}
                onChange={(e) => key(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={!secret}
              onClick={() =>
                run(async () => {
                  const row = await api<Device>("device/switch", secret, {
                    on: !device.on,
                    revision: device.revision + 1,
                  });
                  update(devices.map((d) => (d.id === row.id ? row : d)));
                  reveal("");
                }, true)
              }
            >
              Turn {device.on ? "OFF" : "ON"}
            </button>
          </>
        )}
      </section>
      {ready && (
        <Workspace
          devices={devices}
          leave={leave}
          key={id}
          device={device}
          secret={secret}
          token={token}
          run={run}
        />
      )}
    </>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
