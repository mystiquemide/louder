# Hackathon log

- **Project:** Louder
- **Event:** Build Break
- **What it does:** Type your question on your phone and the whole room reads it on the big screen. If you ramble, the ramble falls away and only your question stays, in your own words. Asking out loud is being built.
- **Live app:** development version only, https://adamant-shrimp-384.convex.site
- **Repo:** private
- **Frontend:** React, served by Convex static hosting on the development deployment
- **Convex deployment:** development only
- **Components:** @convex-dev/rate-limiter, @convex-dev/static-hosting
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, indexes, queries, mutations, actions, scheduled functions, crons, file storage, realtime queries
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-24T11:38:57Z
- **Last updated:** 2026-12-25T11:23:53Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the speakers' names off an event page, so the host doesn't type them (`convex/names.ts`), and finds its share picture (`convex/pictures.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). No screen uses it yet, and no live voice has gone through it.
- **Sentry:** crashes and lost connections in the browser (`src/lib/report.ts`), and services failing in Convex (`convex/report.ts`), with no words, names or room codes

## Log

### 2026-12-24 - 93f9aca
Set up a blank React and Convex app that shows a live value. Every push runs the checks and a scan for keys.
Proof: `src/App.tsx`, `.github/workflows/check.yml`.

### 2026-12-24 - b248502
A whole turn runs on Convex with no screens yet. People make a room, raise a hand, wait in line, and one person at a time gets the floor. Every step has its own clock.
What didn't work: a plain "10 an hour" limit can let 20 through around the moment it resets, so each place now has its own one-hour wait.
Proof: `convex/line.ts`, `convex/floor.ts`, `convex/limits.ts`, `tests/live/two-taps.ts`.

### 2026-12-24 - 0f95d0c
Words go in and the question comes out, picked with plain rules and no model. It got 37 of 40 written speeches right. AssemblyAI gave one real pass.
Proof: `shared/question.ts`, `convex/words.ts`, `convex/mic.ts`, `tests/question.test.ts`.

### 2026-12-24 - 741bab7
Anyone can tap Same question once. Louder reads speaker names off the event page and the host can fix them. Old rooms are deleted hourly. A real read of buildbreak.sh gave 19 names.
Proof: `convex/names.ts`, `convex/crons.ts`, `tests/names.test.ts`, `tests/crons.test.ts`.

### 2026-12-24 - e956d4c
"St. Mary's" stays in one piece and "Is this thing on?" isn't taken for a question. If no question is found, the person gets 10 seconds to pick one of their own sentences.
Proof: `shared/question.ts`, `convex/limits.ts`, `tests/pick.test.ts`, `tests/ending.test.ts`.

### 2026-12-24 - f1ba50d
Louder has screens, with typed questions. A question typed on a phone lands on the big screen, and `/app` puts the stage and your turn side by side so one computer is enough.
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`.

### 2026-12-24 - 89a82ea
Typed questions can be 1,000 letters, and long ones work like a speech. The app fits windows from phones to projectors.
Proof: `convex/floor.ts`, `src/parts/Speech.tsx`, `src/look/stage.css`.

### 2026-12-24 - bc301da
The landing page is up. The app's own stage plays the sample on an outdoor movie screen in a town square.
Proof: `src/pages/Home.tsx`, `src/home/Preview.tsx`, `src/home/Snow.tsx`.

### 2026-12-24 - 02c96b7
People can start their own event. The host gets a private link to a page with the line, Next, Clear the screen, Lights down, the names and a picture. Sentry hears about crashes, and error messages stay behind because they can hold what someone typed.
Proof: `src/pages/RunTheRoom.tsx`, `convex/pictures.ts`, `src/lib/report.ts`.

### 2026-12-24 - 55eb9e5
Settings, a short guide for first-time visitors, and colors. A host picks a color set or any color at all, and the big screen and every phone in the event change at once.
Proof: `src/parts/Settings.tsx`, `src/parts/Guide.tsx`, `convex/rooms.ts`, `tests/colors.test.ts`.

### 2026-12-25 - eea14de
People can switch to another event, and the color picker reads better.
Proof: `src/pages/AskPage.tsx`, `src/look/colors.css`.

### 2026-12-25 - c2a601c
Eight AI testers used Louder start to finish and brought back 33 problems. The question finder now copes with how people really type. It gets 55 of 58 right now.
Proof: `shared/question.ts`, `tests/speeches.ts`, `tests/question.test.ts`.

### 2026-12-25 - 3aa7e8c
People can edit or take down their own question while it's up. The count starts over after an edit. A double tap counts once (d60cf8f).
Proof: `convex/words.ts`, `src/oneTap.ts`, `tests/own.test.ts`.

### 2026-12-25 - 4ac596f
The code stays on the big screen while people ask, so latecomers can join. Someone called up gets 20 seconds in place of 10, and "Not now" lets the next person go.
Proof: `src/parts/Stage.tsx`, `convex/rooms.ts`, `convex/floor.ts`, `tests/rooms.test.ts`.

### 2026-12-25 - c0b9098
A question in Arabic reads right to left, and hidden characters that flip text are dropped. Two sample windows stay in step (2e15871).
Proof: `src/parts/Speech.tsx`, `convex/rooms.ts`.

### 2026-12-25 - 0bcc293
Text size grows the phone page and the whole app too. When time runs out or the Wi-Fi drops, people are told their words are saved. A screen reader hears the clock at 30 and 10 seconds, not every second.
Proof: `src/textSize.ts`, `src/parts/Clock.tsx`, `src/pages/Phone.tsx`.

### 2026-12-25 - 660c0af
The front page only promises what works today, so the lines about raising your voice are off until talking is built.
Proof: `src/homeWords.ts`, `src/pages/Home.tsx`, `src/words.ts`.

### 2026-12-25 - ebd2219
Added the README, a guide for judges and pictures, and made this log shorter.
Proof: `README.md`, `JUDGES.md`, `.github/pictures`.

### 2026-12-25 - bb51c3e
Taking down one question and then running out of time on the next said "It's off the screen". Now it says time's up.
Proof: `src/useTurn.ts`.

### 2026-12-25 - f15840c
The question finder now spots "what about", "any update on", "I wonder if", "can we" and "is that allowed" in a ramble with no question mark.
Proof: `shared/question.ts`, `tests/question.test.ts`.

### 2026-12-25 - e4f2246
Eight outside testers tried the development version. One found a big screen with no way to join. Now a cleared screen shows the event's name, the code and the QR code.
Proof: `src/parts/Stage.tsx`, `src/look/stage.css`.

### 2026-12-25 - 05dd8ce
Three of the eight outside testers lost their event in the side menu. Now Big screen and Ask a question stay with the event you joined or run, on a phone's tabs too.
Proof: `src/pages/InApp.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 045e4ce
The outside testers felt rushed, because the typing clock ran before they'd read anything. Now the minute starts with the first letter, or after 20 seconds without one so nobody holds up the line. Convex keeps the time.
Proof: `convex/floor.ts`, `src/parts/Clock.tsx`, `tests/floor.test.ts`.

### 2026-12-25 - 7993902
Testers thought they had to delete the grey text in the typing box. It now opens with "Example:" in a lighter weight, and still goes at the first letter.
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`.

### 2026-12-25 - 5e1fc3a
A shy tester was put off by the name box. It now says the name is optional and that a blank one shows up as "Someone in the room".
Proof: `src/words.ts`, `src/parts/Fields.tsx`.

### 2026-12-25 - fc58653
Three of the outside testers couldn't tell that Louder had cut their ramble. Now the extra words go faint for a moment before they fall away, and only then does the question grow. The phone marks the line the room sees.
Proof: `src/parts/Speech.tsx`, `src/parts/Fields.tsx`.

### 2026-12-25 - 36c605b
One person could have filled all 200 places in line. Now each event takes 60 raised hands at once, then 30 a minute. Past that people are told lots of hands went up, their name is kept, and trying again works.
Proof: `convex/limits.ts`, `convex/line.ts`, `tests/line.test.ts`.

### 2026-12-25 - 981f2a4
A tester pressed "Raise my hand" and nothing happened. Our own double tap guard was dropping the press. It ignored a second tap in the same spot for a whole second, even after a name was filled in. Now filling in anything clears it. Two tabs in one browser follow the same turn.
Proof: `src/oneTap.ts`, `tests/one-tap.test.ts`.

### 2026-12-25 - 83e2411
The "See how it works" words were on `/app` twice, once to look at and once for screen readers. Now one copy does both, and it looks the same.
Proof: `src/parts/Guide.tsx`.

### 2026-12-25 - 818b12b
Firecrawl, a picture download or an AssemblyAI pass could fail in Convex and nobody heard. Now Sentry gets what failed, where and the status number, and never what people typed, names, codes or page addresses. One real failure got through on the development deployment.
Proof: `convex/report.ts`, `tests/report-backend.test.ts`.

### 2026-12-25 - eda44df
The question finder and color names need no Convex, so they moved to `shared/`.
Proof: `shared/question.ts`, `convex/rooms.ts`, `convex/pictures.ts`.

### 2026-12-25 - 90ec259
Older browsers couldn't open the front page's photos. Now each has a spare, gets more tries, and shows a plain block until one loads.
Proof: `src/home/Photo.tsx`, `src/home/widths.ts`.

### 2026-12-25 - 39925f1
Someone who tapped "Type it" and left held the line up for 80 seconds. Now their page says it's still there every 5 seconds, and the line moves on after 30 without a word. Slow typists keep their turn.
Proof: `convex/floor.ts`, `src/useTurn.ts`, `tests/floor.test.ts`.

### 2026-12-25 - ac79493
The front page no longer links to the source or names its maker. The menu and the footer close up around what's left.
Proof: `src/pages/Home.tsx`, `src/home/End.tsx`.

### 2026-12-25 - 64dd1d5
The headline, page title, photo descriptions and event setup still promised talking, which isn't built. They now describe typing and say talking is on its way. Both sets of words are kept, and one switch brings the talking ones back.
Proof: `src/canTalk.ts`, `src/words.ts`, `src/homeWords.ts`.

### 2026-12-25 - Drop the old test count from the README
The README no longer quotes a test count that goes stale, and it links the script where two people raise a hand at once.
Proof: `README.md`, `tests/live/two-taps.ts`.
