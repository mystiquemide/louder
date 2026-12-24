# Hackathon log

- **Project:** Louder
- **Event:** Build Break
- **What it does:** Say your question into your phone and the whole room reads it. When you're done, the speech falls away and only your question stays.
- **Live app:** not deployed
- **Repo:** private
- **Frontend:** not deployed
- **Convex deployment:** not deployed
- **Components:** @convex-dev/rate-limiter
- **Partner stack:** convex
- **Convex features:** schema, indexes, queries, mutations, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-24T11:38:57Z
- **Last updated:** 2026-12-24T11:51:18Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/limits.ts`)

## Log

### 2026-12-24 - 93f9aca
Set up a blank React and Convex app. The first page shows one value from Convex and changes without a reload, checked in a real browser. Every push to main now runs types, lint, tests, the build and a scan for keys on GitHub.
Commits: "Set up the app", "Connect the first page to Convex", "Check every push automatically".
Proof: `src/App.tsx`, `src/App.test.tsx`, `.github/workflows/check.yml`.

### 2026-12-24 - a8cef3e
Convex now runs a whole turn with no screens yet. People make a room, raise a hand, wait in line, and one person at a time gets the floor. Every step has its own clock, and a late timer from an old turn does nothing.
Tested each rule 1 ms before and exactly on its second. On the development deployment, two people tapped at the same moment 20 times and there was one winner every time (`tests/live/two-taps.ts`).
What didn't work: a plain "10 an hour" limit can let 20 through around the moment it resets, so each place now has its own one-hour wait. An exact hour also added up to slightly less than one, which refused people with "try again in 0 seconds".
Commits: "Add rooms and questions", "Add the waiting line", "Let one person talk at a time".
Proof: `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/limits.ts`, `tests/rooms.test.ts`, `tests/line.test.ts`, `tests/floor.test.ts`.
