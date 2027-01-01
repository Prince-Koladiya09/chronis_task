# Practice walkthrough

Target duration is 9 minutes 30 seconds. These are rehearsal allocations. No video has been recorded or timed. Use fictional data and hide credentials, including the one-time device secret. Never present generated work as an independent submission.

| Clock | Demonstration |
|---|---|
| 0:00–1:00 | Show a fresh checkout, Docker availability, docker compose up --build and the health endpoint. Allow for an uncached image download in preparation. Disclose any cut for build time. |
| 1:00–3:15 | Create a fictional account, register a clip and point out OFF. Turn ON. Add a row containing “I decided to learn German last Tuesday.” Send it and resend unchanged. Turn OFF and retry to see the refusal. |
| 3:15–4:45 | Ask “What did I decide about German?” Expand the citation and compare the original words with the resolved UTC date. Delete the source and repeat the question. |
| 4:45–6:45 | Use the two regression excerpts in the README. Run the review suite against chronis_test. Show why a query supplying ownerId should fail and how the handler changed. |
| 6:45–8:30 | Turn ON again. Add a fresh event and start an export. Check its snapshot time, download the file and open it locally. Type ERASE. Sign in again to show that the account remains with no devices. Point out the downloaded file still exists. |
| 8:30–9:30 | Review limits and improvements. Leave the remaining 30 seconds as margin. |

For the repeat demonstration, use a seeded account and ask “What do I keep mentioning?” The fixtures use three distinct UTC dates and a historical ON interval.

## Limits worth examining

- The memory rebuild reads every event for one owner while holding the row lock. Larger histories would benefit from recomputing only affected groups after profiling.
- The question grammar and sentence boundaries are deliberately narrow. Abbreviations, synonyms and complex dates need additional rules and fixtures.
- Frozen exports and downloads occupy database space until expiry. The audit checkpoint shares the local trust boundary. A separately controlled checkpoint would improve rollback detection.

The candidate's own reflection, recording and submission remain separate.
