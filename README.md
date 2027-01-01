# Chronis · local memory journal

AI-generated practice implementation. The internship assignment requires independent code and explanations. Use this repository for study with synthetic data only.

## Start from a clean machine

Install Git and Docker Desktop with Linux containers or Docker Engine with Compose v2. Start Docker. The first build needs internet access for the Node and PostgreSQL images, Linux packages and npm dependencies.

```sh
git clone https://github.com/Prince-Koladiya09/chronis_task.git
cd chronis_task
docker compose up --build
```

Open [the journal](http://127.0.0.1:3000) when [readiness](http://127.0.0.1:3000/api/health) returns 200. The API waits for PostgreSQL, applies migrations, grants runtime privileges and serves the built React client. If 3000 is occupied, set CHRONIS_PORT before startup. Use docker compose down to stop while preserving the named volume. No accounts are seeded automatically.

In another terminal, optionally run `docker compose exec api npm run seed:demo`. This skips existing emails. The fictional accounts alba@example.test and ben@example.test use Practice-only-42. Inspect memories and ask “What did I decide?” Register a new device to capture since seed credentials are discarded.

For local developer scenarios, run `docker compose build --build-arg VITE_SCENARIOS=local api` followed by `docker compose up`. Expand Local scenarios after selecting a device. The duplicate preset fills two identical rows. The delayed preset uses the last reported instant. Both go through regular validation.

## Reproduce the checks

Use Node 24.15.0 and npm with Docker running. The test database has a dedicated Compose project and loopback port 15439. Ensure this port is free. The browser runner starts the built app on port 13461. Use the following commands from the repository root.

```sh
npm ci
npm run db:test
```

Set the test URL for the current shell. In PowerShell run `$env:DATABASE_URL='postgresql://postgres:fixture@127.0.0.1:15439/chronis_test'`. In Bash run `export DATABASE_URL=postgresql://postgres:fixture@127.0.0.1:15439/chronis_test`. Tests reject other URLs. Check the target before running migrations.

```sh
npx prisma generate
npx prisma migrate deploy
npm run lint
npm run typecheck
npm test
npm run build
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

On Linux use `npx playwright install --with-deps chromium` if OS libraries are missing. Stop the disposable database with `docker compose -p chronis-tests -f compose.test.yaml down`. No reset is required between runs. The suite generates unique accounts.

## Practice constraints

Compose publishes the app on loopback. Database passwords and the default audit key are public fixture values. Set a stable private AUDIT_KEY before first use to make independent verification meaningful. Do not deploy this configuration. No microphone, cloud AI, analytics or browser transcript storage is used.

## Architecture and trade-offs

A Vite build supplies static React assets to one Express process. The client calls same-origin /api routes. Zod checks request shape. Prisma transactions write to PostgreSQL. The same process polls PostgreSQL for export jobs. This keeps locking and recovery in one database. A separate queue would add another service and another place to coordinate deletion.

| Choice | Alternative considered | Decisive case and check |
|---|---|---|
| Argon2id passwords, random 256-bit bearer tokens with server-side digests and eight-hour expiry | Self-contained access tokens | Logout needs immediate revocation. Refresh forgets browser credentials, which reduces persistence on shared devices. See session.test.ts. |
| Separate device secrets and owner sessions | One token for both | A device must never register devices or export data. Save its secret when shown, then enter it again after refresh. See device.test.ts. |
| Owner-scoped rows and composite evidence foreign keys | Shared person records | Both accounts can mention Mira without a cross-owner lookup. See ask.test.ts. |
| Strict switch revisions and half-open historical ON periods | Current state alone | A delayed upload from a historical OFF period would pass when a device reopens. Current OFF rejects even identical retries. Server time and revision break ties. See history.test.ts. |
| Up to 100 events, 8 KiB per text and 1 MiB JSON | Character limits alone | A four-byte emoji counts as four bytes. The request cap bounds parsing and includes JSON overhead. Use explicit offsets and at most millisecond precision. See contracts.test.ts. |
| Unique device and event ID, plus comparison of text, sequence and normalized instant | Last writer wins | Concurrent retries should store once. A changed payload returns 409 and rolls back every insertion. Order by instant, device ID, sequence and event ID. See batches.test.ts. |
| Rebuild one owner's memories inside each successful change | Incrementally patching links | Deletion can restore an older valid window. Group normalized statements across devices. Count distinct UTC dates and retain every source in the latest qualifying 30 calendar days. See groups.test.ts and deletion.test.ts. |
| Simple prefix and topic rules with live citations | Generative answers | No inference about unsupported topics. Last Tuesday always means the preceding Tuesday, seven days earlier on Tuesday. Date resolution uses capture time in UTC. See rules.test.ts and ask.test.ts. |
| Snapshot inside the owner transaction | Requery by capture time in the worker | A later event can be backdated. Freeze the safe projection after locking the owner, before returning 202. Worker retries use the original JSON. See exports.test.ts. |

### Privacy boundaries

Every authenticated operation reads credentials, locks the user row with SELECT FOR UPDATE and rechecks credentials, pending state and deletion generation before doing work. Device state is checked while holding that lock. This serializes operations for one owner. Unrelated owners use separate rows. A process-local mutex would fail with another connection.

The erase boundary is the commit that sets pending and increments the generation. Cleanup removes earlier commits and revokes credentials. A waiting request fails on the new generation or missing credentials. Cleanup and its count-only audit entry commit together. A periodic recovery pass resumes pending erases after restart. The account remains available for a fresh sign-in after cleanup.

A worker marks a job running, packages it outside the transaction, then locks the owner again. Publication requires the same generation, job and attempt. An interrupted claim becomes retryable after 60 seconds, with three attempts total. Jobs expire 24 hours after snapshot time. A deletion removes all of that owner's jobs, including unfinished ones. Previously downloaded copies remain outside the service.

Individual deletion keeps a SHA-256 marker of the device ID and local event ID until full erase. This prevents a replay and is included in the export. Predictable IDs can be guessed by someone with the marker and device ID. The marker is not encryption.

The Compose runtime role can select and insert audit records. A trigger also rejects updates, deletes and truncation. verifyAudit recomputes an ordered HMAC chain against a separate checkpoint. A changed row, insertion or missing suffix breaks verification with an intact checkpoint. A database administrator with key access or a coherent rollback of both tables can defeat this local check. The default key is public and only suitable for fixtures. Raw request logging is disabled.

### Sources and scope

The supplied SDE assignment, PRD and revised working instructions define the required behavior. The repository contains generated practice code. No live Chronis system was tested. See the [checkout action](https://github.com/actions/checkout) and [Node setup action](https://github.com/actions/setup-node) for the workflow dependencies. The lockfile records tool versions. Patched effect and deepmerge-ts versions are scoped to Prisma configuration. Recheck them on the next Prisma upgrade.

## Local review

All exercises use fictional accounts and the isolated PostgreSQL database. Source files below are under tests/integration. Reproduce with npm run test:integration. The browser journey is in tests/browser/journey.spec.ts.

| Area | Fixture and expected behavior | Observed result and correction |
|---|---|---|
| Ownership | A and B mention Mira. Swap resource IDs and attempt to override ownership. Only the current owner should see the evidence. | device, ask, review and exports checks denied foreign reads and deletion. An extra query field was ignored until the parser fix below. |
| Replay | Retry after OFF, individual delete and account erase. All must be refused. | history, deletion and erase checks returned 403, 409 and 401 respectively. The original evidence stayed deleted. |
| Malformed inputs | Try invalid dates, emoji at the byte cap, over-limit text, a megabyte request and unsupported JSON encoding. | batches and review accepted the boundary and rejected malformed inputs. Fixed the encoding status below. The timeline treats percent as a literal. |
| Sensitive logging | Send a synthetic private string and device credential. No request data should appear in errors or application console calls. | review checked console.log, console.error and two error bodies. None contained either value. Infrastructure outside this local process is outside the test. |
| Audit edits | Update an audit row and replace the separate checkpoint in an isolated fixture. | audit rejected the row edit and returned false for the changed checkpoint. No text or tokens were found in the audit record. |
| Races | Submit duplicate batches, then pause an authenticated write and worker across erase. | batches stored one copy and race rejected the stale write with 401. No artifact or event survived. review also exercised interruption retries and individual deletion during publication. |

### Two regression records

These are excerpts from local Vitest output. The original API was present at 02e18a9. The dependency update did not change the handlers. The test and corrections shipped together in 50280d1.

1. A question with an unexpected ownerId query parameter reached the owner-scoped handler. No other owner's data was returned, but the invalid field was silently ignored. The API now allows only the page parameter on supported GET lists.

```text
FAIL tests/integration/review.test.ts > T01 reject ownership overrides in query and body
Error: expected 400 "Bad Request", got 200 "OK"
```

2. The JSON parser rejected a non-UTF charset with an unsupported-media status. Our middleware fell through to the generic server-error branch. The handler now treats this parser error as a malformed request and returns a safe message.

```text
FAIL tests/integration/review.test.ts > T11 T12 unsupported media types and malformed requests fail safely
AssertionError: expected 500 to be 400 // Object.is equality
```

The same two tests after both corrections ran as follows.

```text
Test Files  1 passed (1)
Tests  2 passed (2)
```

Additional findings included rejection of minute-only timestamps with an explicit offset and two privacy panels after asking a question. Normalization before validation and a single persistent Privacy component corrected these. See ingest.test.ts and the browser journey.

## Verification and demo

See the [T01–T13 results and clean-run notes](docs/verification.md) and [practice walkthrough](docs/demo.md). Every push to main triggers [GitHub Actions](https://github.com/Prince-Koladiya09/chronis_task/actions/workflows/ci.yml). The workflow only validates the code.
