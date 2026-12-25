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
- **Last updated:** 2026-12-25T08:51:53Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the speakers' names off an event page, so the host doesn't type them (`convex/names.ts`), and finds its share picture (`convex/pagePicture.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). No screen uses it yet, and no live voice has gone through it.
- **Sentry:** crashes and lost connections, with no words, names or room codes (`src/lib/report.ts`)

## Log

### 2026-12-24 - 93f9aca
Set up a blank React and Convex app that shows a live value. Every push to main runs types, lint, tests, the build and a scan for keys.
Proof: `src/App.tsx`, `.github/workflows/check.yml`.

### 2026-12-24 - b248502
A whole turn runs on Convex with no screens yet. People make a room, raise a hand, wait in line, and one person at a time gets the floor. Every step has its own clock. On the development deployment two people tapped at the same moment 20 times, with one winner every time.
What didn't work: a plain "10 an hour" limit can let 20 through around the moment it resets, so each place now has its own one-hour wait.
Proof: `convex/line.ts`, `convex/floor.ts`, `convex/limits.ts`, `tests/floor.test.ts`, `tests/live/two-taps.ts`.

### 2026-12-24 - 0f95d0c
Words go in and the question comes out, picked with plain rules and no model. It got 37 of 40 written speeches right. AssemblyAI gave one real pass on the development deployment.
Proof: `convex/question.ts`, `convex/words.ts`, `convex/mic.ts`, `tests/speeches.ts`, `tests/question.test.ts`.

### 2026-12-24 - 741bab7
Anyone can tap Same question once. Louder reads speaker names off the event page and the host can fix them. Expired rooms are deleted every hour. A real read of buildbreak.sh gave 19 names.
Proof: `convex/names.ts`, `convex/crons.ts`, `tests/names.test.ts`, `tests/crons.test.ts`.

### 2026-12-24 - e956d4c
"St. Mary's" stays in one piece and "Is this thing on?" isn't taken for a question. If no question is found, the person gets 10 seconds to pick one of their own sentences. There are caps on everything a public site with no login could be flooded with. Four real browsers ran a whole event.
Proof: `convex/question.ts`, `convex/limits.ts`, `tests/pick.test.ts`, `tests/ending.test.ts`.

### 2026-12-24 - f1ba50d
Louder has screens, with typed questions. A question typed on a phone lands on the big screen, and `/app` puts the stage and your turn side by side so one computer is enough.
What didn't work: on phones held sideways the main button started below the fold, so those got their own layout.
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`, `src/words.ts`, `tests/refusals.test.ts`.

### 2026-12-24 - 89a82ea
Typed questions can be 1,000 letters, and long ones work like a speech. Someone still typing keeps their turn, up to 3 minutes. The app fits its window from phones to projectors, checked at 20 window sizes.
Proof: `convex/floor.ts`, `src/parts/Speech.tsx`, `src/look/stage.css`.

### 2026-12-24 - bc301da
The landing page is up. The app's own stage plays the sample on an outdoor movie screen in a town square. Ten small fixes followed (aafd7fb).
Proof: `src/pages/Home.tsx`, `src/home/Preview.tsx`, `src/home/Snow.tsx`.

### 2026-12-24 - 02c96b7
People can start their own event. The host gets a private link to a page with the line, Next, Clear the screen, Lights down, the names and a picture. Pictures are shrunk in the browser, which drops the location hidden in phone photos. Sentry hears about crashes, and error messages stay behind because they can hold what someone typed.
What didn't work: stopping a new picture halfway used to lose the old one too. Now the old one comes back (a2cca7a).
Proof: `src/pages/RunTheRoom.tsx`, `convex/pictures.ts`, `convex/pagePicture.ts`, `src/lib/report.ts`, `tests/pictures.test.ts`, `tests/report.test.ts`.

### 2026-12-24 - 55eb9e5
Settings, a short guide for first-time visitors, and colors. A host picks a color set or any color at all, and the big screen and every phone in the event change at once. A test checks that words stay readable on 4,096 colors.
Proof: `src/parts/Settings.tsx`, `src/parts/Guide.tsx`, `convex/colors.ts`, `src/colors.ts`, `tests/colors.test.ts`.

### 2026-12-25 - eea14de
People can switch to another event, and the color picker reads better.
Proof: `src/pages/AskPage.tsx`, `src/look/colors.css`, `src/look/home.css`.

### 2026-12-25 - c2a601c
Eight AI testers, each playing a different kind of person, used Louder start to finish and brought back 33 problems. The first fix: the question finder copes with how people really type. A ramble with no full stops gets cut where the question starts. It gets 55 of 58 right now.
What didn't work: the first version took half a spoken sentence, like "is it", for a question. It still misses three, like "Tell me what happens if it rains."
Proof: `convex/question.ts`, `tests/speeches.ts`, `tests/question.test.ts`.

### 2026-12-25 - 3aa7e8c
People can edit or take down their own question while it's up. The count starts over after an edit, because people tapped for the old words. A double tap counts once across the whole site (d60cf8f).
Proof: `convex/words.ts`, `src/oneTap.ts`, `tests/own.test.ts`.

### 2026-12-25 - 4ac596f
The code stays on the big screen while people ask, so latecomers can join. Someone called up gets 20 seconds in place of 10, and "Not now" lets the next person go. New codes have no B, because it looks like an 8.
Proof: `src/parts/Stage.tsx`, `convex/rooms.ts`, `convex/floor.ts`, `tests/rooms.test.ts`.

### 2026-12-25 - c0b9098
A question in Arabic reads right to left, and hidden characters that flip text are dropped. A place in line no longer counts the person already talking. The sample plays in step when it's open in two windows (2e15871).
Proof: `src/parts/Speech.tsx`, `convex/rooms.ts`, `src/useSample.ts`, `tests/own.test.ts`.

### 2026-12-25 - 0bcc293
Text size grows the phone page and the whole app too. When time runs out or the Wi-Fi drops, people are told their words are saved. A screen reader hears the clock at 30 and 10 seconds, not every second.
What didn't work: at Large on a small phone, a host button went off the edge, so those two wrap now.
Proof: `src/textSize.ts`, `src/parts/Clock.tsx`, `src/pages/Phone.tsx`.

### 2026-12-25 - 660c0af
The front page only promises what works today, so the lines about raising your voice are off until talking is built. That was the last of the 33 problems.
Proof: `src/homeWords.ts`, `src/pages/Home.tsx`, `src/words.ts`.

### 2026-12-25 - ebd2219
Added the README, a guide for judges and pictures, and made this log shorter. The setup steps worked on a fresh copy with its own local Convex.
Proof: `README.md`, `JUDGES.md`, `.github/pictures`.

### 2026-12-25 - bb51c3e
Taking down one question and then running out of time on the next said "It's off the screen". Now it says time's up and the words are saved.
Proof: `src/useTurn.ts`.

### 2026-12-25 - f15840c
The question finder now spots "what about", "any update on", "I wonder if", "can we" and "is that allowed" in a ramble with no question mark. It still gets 55 of the 58 test questions right.
What didn't work: at first "I don't have any news on that" and "we do what we can, we really do" were taken for questions. Both are tests now.
Proof: `convex/question.ts`, `tests/question.test.ts`.

### 2026-12-25 - e4f2246
Eight outside testers tried the development version. One found a big screen with no way to join. The host had likely pressed Clear the screen, which left only the town. Now a cleared screen shows the event's name, the code and the QR code.
Proof: `src/parts/Stage.tsx`, `src/look/stage.css`.

### 2026-12-25 - 05dd8ce
Three of the eight outside testers lost their event in the side menu. Now Big screen and Ask a question stay with the event you joined or run, on a phone's tabs too.
Proof: `src/pages/InApp.tsx`, `src/pages/AskPage.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 045e4ce
The outside testers felt rushed, because the typing clock ran before they'd read anything. Now the minute starts with the first letter, or after 20 seconds without one so nobody holds up the line. Convex keeps the time.
Proof: `convex/floor.ts`, `src/parts/Clock.tsx`, `tests/floor.test.ts`.

### 2026-12-25 - 7993902
Testers thought they had to delete the grey text in the typing box. It now opens with "Example:" in a lighter weight, and still goes at the first letter.
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`.

### 2026-12-25 - 5e1fc3a
A shy tester was put off by the name box. It now says the name is optional and that a blank one shows up as "Someone in the room".
Proof: `src/words.ts`, `src/parts/Fields.tsx`, `src/parts/moment.tsx`.

### 2026-12-25 - fc58653
Three of the outside testers couldn't tell that Louder had cut their ramble. Now the extra words go faint for a moment before they fall away, and only then does the question grow. The phone changes at the same moment, marks the line the room sees and fades the rest, which can still be tapped. With reduced motion nothing moves, and a screen reader hears the kept line.
What didn't work: on small screens the kept line sat out of view, so the list now scrolls to it.
Proof: `src/parts/Speech.tsx`, `src/parts/Fields.tsx`, `src/look/stage.css`.

### 2026-12-25 - Limit raised hands in one event
One person could have filled all 200 places in line by changing their browser's id. Now each event takes 60 raised hands at once, then 30 a minute. Past that people are told lots of hands went up, their name is kept, and trying again works. Tested on the development deployment with 70 hands at once.
What it doesn't stop: someone patient can still fill a line slowly.
Proof: `convex/limits.ts`, `convex/line.ts`, `tests/line.test.ts`.
