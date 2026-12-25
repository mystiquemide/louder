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
- **Last updated:** 2026-12-25T11:46:27Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the speakers' names off an event page, so the host doesn't type them (`convex/names.ts`), and finds its share picture (`convex/pictures.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). Two test pages use it (`src/lib/listen.ts`). People still type for now.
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
"St. Mary's" stays in one piece and "Is this thing on?" isn't taken for a question. With no question found, the person gets 10 seconds to pick a sentence.
Proof: `shared/question.ts`, `convex/limits.ts`, `tests/pick.test.ts`, `tests/ending.test.ts`.

### 2026-12-24 - f1ba50d
Louder has screens, with typed questions. A question typed on a phone lands on the big screen, and `/app` puts the stage and your turn side by side so one computer is enough.
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`.

### 2026-12-24 - 89a82ea
Typed questions can be 1,000 letters, and long ones work like a speech.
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
People can edit or take down their own question while it's up. A double tap counts once.
Proof: `convex/words.ts`, `src/oneTap.ts`, `tests/own.test.ts`.

### 2026-12-25 - 4ac596f
The code stays on the big screen while people ask, so latecomers can join. "Not now" lets the next person go.
Proof: `src/parts/Stage.tsx`, `convex/rooms.ts`, `convex/floor.ts`, `tests/rooms.test.ts`.

### 2026-12-25 - c0b9098
A question in Arabic reads right to left, and hidden characters that flip text are dropped.
Proof: `src/parts/Speech.tsx`, `convex/rooms.ts`.

### 2026-12-25 - 0bcc293
Text size grows the phone page and the whole app too. When time runs out or the Wi-Fi drops, people are told their words are saved.
Proof: `src/textSize.ts`, `src/parts/Clock.tsx`, `src/pages/Phone.tsx`.

### 2026-12-25 - 660c0af
The front page only promises what works today, so the lines about raising your voice are off until talking is built.
Proof: `src/homeWords.ts`, `src/pages/Home.tsx`, `src/words.ts`.

### 2026-12-25 - ebd2219
Added the README, a guide for judges and pictures, and made this log shorter.
Proof: `README.md`, `JUDGES.md`, `.github/pictures`.

### 2026-12-25 - bb51c3e
Running out of time could say "It's off the screen". Now it says time's up.
Proof: `src/useTurn.ts`.

### 2026-12-25 - f15840c
The question finder now spots "what about", "any update on" and "can we" in a ramble with no question mark.
Proof: `shared/question.ts`, `tests/question.test.ts`.

### 2026-12-25 - e4f2246
An outside tester found a big screen with no way to join. Now a cleared screen shows the event's name, the code and the QR code.
Proof: `src/parts/Stage.tsx`, `src/look/stage.css`.

### 2026-12-25 - 05dd8ce
Three outside testers lost their event in the side menu. Now it stays with the event you joined or run.
Proof: `src/pages/InApp.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 045e4ce
The outside testers felt rushed, because the typing clock ran before they'd read anything. Now the minute starts with the first letter, or after 20 seconds without one so nobody holds up the line.
Proof: `convex/floor.ts`, `src/parts/Clock.tsx`, `tests/floor.test.ts`.

### 2026-12-25 - 7993902
Testers thought they had to delete the grey text in the typing box. It now opens with "Example:".
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`.

### 2026-12-25 - 5e1fc3a
The name box put off a shy tester. It now says the name is optional.
Proof: `src/words.ts`, `src/parts/Fields.tsx`.

### 2026-12-25 - fc58653
Three of the outside testers couldn't tell that Louder had cut their ramble. Now the extra words go faint for a moment before they fall away, and only then does the question grow.
Proof: `src/parts/Speech.tsx`, `src/parts/Fields.tsx`.

### 2026-12-25 - 36c605b
One person could have filled all 200 places in line. Now each event takes 60 raised hands at once, then 30 a minute. Past that people are asked to try again.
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
Older browsers couldn't open the front page's photos. Now each has a spare.
Proof: `src/home/Photo.tsx`, `src/home/widths.ts`.

### 2026-12-25 - 39925f1
Someone who tapped "Type it" and left held the line up for 80 seconds. Now it moves on after 30. Slow typists keep their turn.
Proof: `convex/floor.ts`, `src/useTurn.ts`, `tests/floor.test.ts`.

### 2026-12-25 - ac79493
The front page no longer links to the source or names its maker.
Proof: `src/pages/Home.tsx`, `src/home/End.tsx`.

### 2026-12-25 - 64dd1d5
The front page still promised talking, which isn't built. They now describe typing and say talking is on its way. Both sets of words are kept, and one switch brings the talking ones back.
Proof: `src/canTalk.ts`, `src/words.ts`, `src/homeWords.ts`.

### 2026-12-25 - 18b5958
The README no longer quotes a test count that goes stale, and it links the script where two people raise a hand at once.
Proof: `README.md`, `tests/live/two-taps.ts`.

### 2026-12-25 - 46b8f0a
The first page that listens. The mic's sound goes straight to AssemblyAI and the words come back while they're being said. It's a bare test page that no production build includes.
Proof: `src/lib/listen.ts`, `src/lib/pcm.js`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - 6fd24db
Words go through Convex at most four times a second, always the newest ones. A second screen shows them one after another, so they flow.
Proof: `src/lib/sendWords.ts`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - Write down how fast words land
Five recordings, each clean and with a noisy crowd added. The voice agent model showed half the words within 0.8 seconds but got two noisy questions wrong. The plain model, tried on two of them, got all four right, with half the words within about 1 second.
What didn't work: AssemblyAI's word times are guesses that ignore pauses, so we timed the words from the sound.
Proof: `tests/voice`.
