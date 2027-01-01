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
