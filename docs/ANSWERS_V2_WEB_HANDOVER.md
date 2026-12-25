# Website part of answers v2: handover, 25 Dec 2026

> Older than `docs/next/CHAT-REPORT.md`, which says where things stand now.
Written by the supervising session; the agent lost its connection. Read `git log -3` and the diff against `edefd6e`.
- Done: answers in parts (headings, lists, steps, table, expert reading, web pages), five questions after the first sign-in, one invitation, About you in Settings.
- Unfinished in the last commit: question 5 does not fit a phone screen with its longer wording; the Gujarati list needs refreshing; home wishes in Settings use the codes from the server's `reader/wishes.ts`; final checks were not run. The type check passes.
- Tables arrive as objects inside a turn's `lines`. Deleting a chat deletes its notes: say so in the delete text.
- Preview: `apps/crux/scripts/preview/start.sh`. Checks: tsc, eslint, vitest, `pnpm copy:check`, `pnpm design:check`, the legal guard, build.
- Do not touch `GoogleReturn.tsx` or `opengraph-image.tsx` (another session), nor legal pages.
