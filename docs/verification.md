# Verification log

The tests use synthetic credentials, loopback PostgreSQL and a controllable application clock. The following rows report the local results. All .test.ts paths are relative to tests/integration except where specified.

| ID | Fixture | Expected | Observed | Status |
|---|---|---|---|---|
| T01 | device, ask, review, exports | No crossover between owners | Separate Mira answers, no foreign devices in lists, 404 on foreign memory, delete, job and download, device bearer denied owner access | Pass |
| T02 | switch, history | OFF wins even on retries | Stale ON rejected, current OFF returned 403, historical OFF and future rejected | Pass |
| T03 | batches, ingest | One copy and atomic conflict | Simultaneous requests inserted 0 and 3 rows respectively. Mixed conflict returned 409 with no partial insert | Pass |
| T04 | batches | Order 5, 1, 3 by capture | Retrieved 1, 3, 5 January | Pass |
| T05 | deletion, ask, unit/groups | Three different days can form a repeat | Late and cross-device evidence qualified, two remaining dates did not | Pass |
| T06 | tests/unit/groups.test.ts | Dates at most 29 days apart | 1, 2, 30 qualified. 1, 2, 31 and same-day copies failed. Older window remained eligible | Pass |
| T07 | ask, tests/unit/rules.test.ts | Prior Tuesday and no stale answer | Resolved 29 December 2026 and returned the empty answer after deletion | Pass |
| T08 | exports, review | Freeze before a late insert | Late data and other owner excluded. Expired download unavailable. Three interrupted attempts led to failure | Pass |
| T09 | race, erase, review | No post-erase publication or stale ingestion | Paused upload returned 401. No job or event remained. Interrupted cleanup fixture yielded one audit entry | Pass |
| T10 | deletion | Keep remaining support and reject replays | Three sources survived, replay returned 409 | Pass |
| T11 | batches, review, tests/unit/contracts.test.ts, browser | Handle invalid calendar dates, offsets, UTF-8 limits and script-like content | Boundary succeeded, oversize returned 413, invalid date returned 400 and the browser displayed text | Pass |
| T12 | audit, review | Keep secrets out and detect tampering | No sensitive console output or audit contents observed. Row change denied, checkpoint mismatch detected | Pass |
| T13 | tests/browser/journey.spec.ts and clean Compose run | Keyboard entry and full journal journey at two widths | Passed in Chromium at 1280×840 and 375×812. Verified a separate clean Compose startup and persistence below | Pass |

## Reproduction notes

- A fresh clone of 50280d1 installed from the lockfile. The first copy in Windows Temp hit parent directory access restrictions in Docker and esbuild. A second clone under the workspace ran typecheck, lint, six unit tests, build, 21 integration tests and two Playwright journeys. Review coverage then gained two more integration tests.
- A busy local machine exposed a seed failure. Prisma reported a 5,000 ms transaction limit and 5,633 ms elapsed. The seed now allows 30 seconds per fictional owner. Test timeouts allow 20 seconds. No application switch checks are relaxed.
- The erase interruption check reconstructs the durable pending state and calls the same recovery code used on startup twice. It does not kill a live database. Browser coverage uses Chromium with two viewport widths. No physical mobile device or real wearable was used.
- The baseline workspace commit predates the phase footer convention. It counts toward phase one and was preserved. Superseded CI runs may be canceled. Use the [Actions history](https://github.com/Prince-Koladiya09/chronis_task/actions/workflows/ci.yml) for the outcome on each SHA.
- Final local checks passed for typecheck, lint, Vite build, six unit tests, 23 database integration tests and two browser journeys. Biome emitted informational style suggestions. npm audit reported zero vulnerabilities with the current lockfile.
- The clean-volume rerun passed with both services healthy. Running seed:demo twice and restarting both containers left six events and four memories. The readiness endpoint returned HTTP 200.
- See the [walkthrough](demo.md) for the practice demonstration. No narration or personal reflection was generated.
