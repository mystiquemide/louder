# Hackathon log

- **Project:** Louder
- **Event:** Build Break
- **What it does:** Ask out loud into your phone, or type, and the whole room reads it on the big screen. If you ramble, the ramble falls away and only your question stays, in your own words.
- **Live app:** https://determined-tapir-251.convex.site
- **Repo:** private
- **Frontend:** React, served by Convex static hosting at https://determined-tapir-251.convex.site
- **Convex deployment:** production, determined-tapir-251
- **Components:** @convex-dev/rate-limiter, @convex-dev/static-hosting
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, indexes, queries, mutations, actions, scheduled functions, crons, file storage, realtime queries
- **Auth:** none
- **AI models:** AssemblyAI's streaming speech-to-text hears the words. Plain rules find the question, with no model
- **Started:** 2026-12-24T11:38:57Z
- **Last updated:** 2026-12-25T14:27:25Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the title and speakers' names off an event page, so the host doesn't type them and AssemblyAI can spell them (`convex/names.ts`), and finds its share picture (`convex/pictures.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). The phone then streams its mic there and the words come back as they're said (`src/lib/listen.ts`).
- **Sentry:** crashes, lost connections and mic problems in the browser (`src/lib/report.ts`), and services failing in Convex (`convex/report.ts`), with no words, names or room codes

## Log

### 2026-12-24 - 93f9aca
A blank React and Convex app that shows a live value.
Proof: `src/App.tsx`, `.github/workflows/check.yml`.

### 2026-12-24 - b248502
A whole turn runs on Convex, one person at a time, every step on its own clock.
What didn't work: a plain "10 an hour" limit can let 20 through as it resets.
Proof: `convex/line.ts`, `convex/floor.ts`, `tests/live/two-taps.ts`.

### 2026-12-24 - 0f95d0c
Words go in and the question comes out, picked with plain rules and no model.
Proof: `shared/question.ts`, `convex/words.ts`, `tests/question.test.ts`.

### 2026-12-24 - 741bab7
Same question counts once each. Speaker names come off the event page. Old rooms are deleted hourly.
Proof: `convex/names.ts`, `convex/crons.ts`.

### 2026-12-24 - e956d4c
With no question found, you get 10 seconds to pick a sentence.
Proof: `shared/question.ts`, `tests/pick.test.ts`.

### 2026-12-24 - f1ba50d
Louder has screens, with typed questions. One computer is enough.
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`.

### 2026-12-24 - 89a82ea
Typed questions can be 1,000 letters, and long ones work like a speech.
Proof: `convex/floor.ts`, `src/parts/Speech.tsx`, `src/look/stage.css`.

### 2026-12-24 - bc301da
The landing page is up, with the sample playing on it.
Proof: `src/pages/Home.tsx`, `src/home/Preview.tsx`.

### 2026-12-24 - 02c96b7
People can start an event, and the host gets a private link. Sentry hears about crashes.
Proof: `src/pages/RunTheRoom.tsx`, `convex/pictures.ts`, `src/lib/report.ts`.

### 2026-12-24 - 55eb9e5
Settings, a short guide and event colors.
Proof: `src/parts/Settings.tsx`, `src/parts/Guide.tsx`.

### 2026-12-25 - eea14de
People can switch to another event.
Proof: `src/pages/AskPage.tsx`, `src/look/colors.css`.

### 2026-12-25 - c2a601c
Eight AI testers found 33 problems. The question finder now gets 55 of 58 right.
Proof: `shared/question.ts`, `tests/speeches.ts`.

### 2026-12-25 - 3aa7e8c
People can edit or take down their own question.
Proof: `convex/words.ts`, `src/oneTap.ts`, `tests/own.test.ts`.

### 2026-12-25 - 4ac596f
The code stays up for latecomers. "Not now" lets the next person go.
Proof: `src/parts/Stage.tsx`, `convex/floor.ts`.

### 2026-12-25 - c0b9098
A question in Arabic reads right to left.
Proof: `src/parts/Speech.tsx`, `convex/rooms.ts`.

### 2026-12-25 - 0bcc293
Text size works on every page.
Proof: `src/textSize.ts`.

### 2026-12-25 - 660c0af
The front page promises only what works.
Proof: `src/homeWords.ts`, `src/pages/Home.tsx`, `src/words.ts`.

### 2026-12-25 - f637828
Added the README, a guide for judges and pictures.
Proof: `README.md`, `JUDGES.md`, `.github/pictures`.

### 2026-12-25 - afb89f6
Running out of time now says time's up.
Proof: `src/useTurn.ts`.

### 2026-12-25 - 8af43ca
The question finder spots "what about" with no question mark.
Proof: `shared/question.ts`, `tests/question.test.ts`.

### 2026-12-25 - e0b2fbb
A cleared big screen now shows how to join.
Proof: `src/parts/Stage.tsx`, `src/look/stage.css`.

### 2026-12-25 - 381d0d1
The side menu stays with your event.
Proof: `src/pages/InApp.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 38d0404
The typing minute now starts with the first letter.
Proof: `convex/floor.ts`, `src/parts/Clock.tsx`, `tests/floor.test.ts`.

### 2026-12-25 - 8d098ff
The grey text in the typing box now opens with "Example:".
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`.

### 2026-12-25 - 07edfd5
The name box now says it's optional.
Proof: `src/words.ts`, `src/parts/Fields.tsx`.

### 2026-12-25 - be0cdeb
The extra words now go faint before they fall away.
Proof: `src/parts/Speech.tsx`, `src/parts/Fields.tsx`.

### 2026-12-25 - 2047ebe
Each event takes 60 hands at once, then 30 a minute.
Proof: `convex/limits.ts`, `convex/line.ts`, `tests/line.test.ts`.

### 2026-12-25 - 1f7cdd2
The double tap guard was dropping real presses.
Proof: `src/oneTap.ts`, `tests/one-tap.test.ts`.

### 2026-12-25 - 150b516
The guide's words are on `/app` once, not twice.
Proof: `src/parts/Guide.tsx`.

### 2026-12-25 - 303d4af
Sentry hears when a service fails in Convex.
Proof: `convex/report.ts`, `tests/report-backend.test.ts`.

### 2026-12-25 - 8b6a0c1
The question finder moved to `shared/`.
Proof: `shared/question.ts`, `convex/rooms.ts`, `convex/pictures.ts`.

### 2026-12-25 - 1ad5321
Photos open in older browsers.
Proof: `src/home/Photo.tsx`, `src/home/widths.ts`.

### 2026-12-25 - cfcc647
Leaving after "Type it" holds the line for 30 seconds, not 80.
Proof: `convex/floor.ts`, `src/useTurn.ts`, `tests/floor.test.ts`.

### 2026-12-25 - b6f02a6
The front page dropped its source links.
Proof: `src/home/End.tsx`.

### 2026-12-25 - 85de891
Talking words have one switch.
Proof: `src/canTalk.ts`, `src/words.ts`, `src/homeWords.ts`.

### 2026-12-25 - e177dfc
The README links the two-hands script.
Proof: `README.md`, `tests/live/two-taps.ts`.

### 2026-12-25 - 0ba0ecc
The first page that listens. The mic's sound goes straight to AssemblyAI and words come back as they're said.
Proof: `src/lib/listen.ts`, `src/lib/pcm.js`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - 05fe947
Words go through Convex at most four times a second, always the newest ones.
Proof: `src/lib/sendWords.ts`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - 0764103
Five recordings, each clean and with a crowd added. The voice agent model was faster but got two noisy questions wrong. The plain model got all four it tried right.
What didn't work: AssemblyAI's word times ignore pauses, so we timed the words from the sound.
Proof: `tests/voice`.

### 2026-12-25 - 134003b
Set to English. Of six more questions, four came out right, one is unclear and one noisy one lost a word.
Proof: `src/lib/listen.ts`, `tests/voice`.

### 2026-12-25 - ed0417b
Tap, talk, and the room reads along.
Proof: `src/lib/talk.ts`, `src/parts/Listening.tsx`, `tests/talk.test.ts`.

### 2026-12-25 - afa951f
Halfway through with no question yet, both screens ask if there's one in there.
Proof: `src/parts/moment.tsx`, `src/parts/Speech.tsx`, `tests/talk.test.ts`.

### 2026-12-25 - 6693063
A spoken turn with no question in it gives 10 seconds to tap one of your own lines or skip. Tests replay real answers from AssemblyAI.
Proof: `tests/talk.test.ts`, `tests/voice`.

### 2026-12-25 - 140dbba
Ten things can go wrong with a mic, and each has its own message with typing one tap away.
Proof: `src/parts/trouble.tsx`, `src/lib/talk.ts`, `tests/talk.test.ts`.

### 2026-12-25 - a33174d
Sentry gets which mic problem it was, never what anyone said. Speaker names go to AssemblyAI as spelling hints.
Proof: `src/lib/report.ts`, `src/useMic.ts`, `tests/report.test.ts`.

### 2026-12-25 - a066275
You can now ask out loud. The front page says AssemblyAI may use the sound.
Proof: `src/canTalk.ts`, `src/homeWords.ts`.

### 2026-12-25 - da3e7a7
A turn that ended with no question now just says "Thanks".
Proof: `src/useTurn.ts`, `src/parts/Stage.tsx`.

### 2026-12-25 - ff46b39
A blocked mic now comes with the steps for your browser. It guesses which one, and you can change it.
What didn't work: on an iPhone every browser claims to be Safari, so anything unsure gets general steps.
Proof: `src/micHelp.ts`, `src/parts/MicHelp.tsx`, `tests/mic-help.test.ts`.

### 2026-12-25 - 51cb9ee
Waiting in line? Say anything and see the bars move. The sound stays on your device.
Proof: `src/lib/check.ts`, `src/parts/check.tsx`, `tests/check.test.ts`.

### 2026-12-25 - 341fbc2
Checked the last four mic messages.
Proof: `src/parts/trouble.tsx`.

### 2026-12-25 - 68828aa
The README and judges' guide lead with talking.
Proof: `README.md`, `JUDGES.md`.

### 2026-12-25 - a6cdb28
One visitor could lock everybody out. Now each browser gets 30 mic starts a day, out of 300. Event pages stop at 180 in any 30 days.
Proof: `convex/limits.ts`, `tests/mic.test.ts`, `tests/names.test.ts`.

### 2026-12-25 - 8707d3d
The mic closes after two seconds in another app. The words stay.
Proof: `src/lib/away.ts`, `tests/away.test.ts`.

### 2026-12-25 - 0ae1eeb
New events start from the page link, so the title fills itself in.
What didn't work: a live read found 19 names but no title, so the page's share title stands in.
Proof: `convex/names.ts`, `tests/names.test.ts`.

### 2026-12-25 - 5228b8f
Louder is on Convex production. A real event page filled in its title and 39 names.
Proof: `README.md`, `JUDGES.md`.

### 2026-12-25 - e7abe5a
The live address broke in half. Now it fits from 1280 wide to 4K.
Proof: `src/look/stage.css`, `src/parts/Stage.tsx`.

### 2026-12-25 - 462e1d9
The before and after pictures are now a spoken question, and every word came out right.
Proof: `.github/pictures`, `README.md`.

### 2026-12-25 - da8181a
Build Break's own page came back as "Log in to Build Break". Sign-in, cookie, error and waiting pages can't be titles now.
Proof: `convex/names.ts`, `tests/names.test.ts`.

### 2026-12-25 - Say why the mic went off after leaving the app
Leaving the app no longer reads like a settings problem. It says we turned the mic off, and that your words are still here.
Proof: `src/words.ts`, `src/parts/trouble.tsx`.
