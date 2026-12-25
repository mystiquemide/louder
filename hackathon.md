# Hackathon log

- **Project:** Louder
- **Event:** Build Break
- **What it does:** Ask out loud into your phone, or type, and the whole room reads it on the big screen. If you ramble, the ramble falls away and only your question stays, in your own words.
- **Live app:** development version only, https://adamant-shrimp-384.convex.site
- **Repo:** private
- **Frontend:** React, served by Convex static hosting on the development deployment
- **Convex deployment:** development only
- **Components:** @convex-dev/rate-limiter, @convex-dev/static-hosting
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, indexes, queries, mutations, actions, scheduled functions, crons, file storage, realtime queries
- **Auth:** none
- **AI models:** AssemblyAI's streaming speech-to-text hears the words. Plain rules find the question, with no model
- **Started:** 2026-12-24T11:38:57Z
- **Last updated:** 2026-12-25T13:29:14Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the speakers' names off an event page, so the host doesn't type them and AssemblyAI can spell them (`convex/names.ts`), and finds its share picture (`convex/pictures.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). The phone then streams its mic there and the words come back as they're said (`src/lib/listen.ts`).
- **Sentry:** crashes, lost connections and mic problems in the browser (`src/lib/report.ts`), and services failing in Convex (`convex/report.ts`), with no words, names or room codes

## Log

### 2026-12-24 - 93f9aca
A blank React and Convex app that shows a live value.
Proof: `src/App.tsx`, `.github/workflows/check.yml`.

### 2026-12-24 - b248502
A whole turn runs on Convex, one person at a time, every step on its own clock.
What didn't work: a plain "10 an hour" limit can let 20 through as it resets, so each place has its own one-hour wait.
Proof: `convex/line.ts`, `convex/floor.ts`, `tests/live/two-taps.ts`.

### 2026-12-24 - 0f95d0c
Words go in and the question comes out, picked with plain rules and no model.
Proof: `shared/question.ts`, `convex/words.ts`, `tests/question.test.ts`.

### 2026-12-24 - 741bab7
Anyone can tap Same question once. Louder reads speaker names off the event page. Old rooms are deleted hourly.
Proof: `convex/names.ts`, `convex/crons.ts`.

### 2026-12-24 - e956d4c
With no question found, the person gets 10 seconds to pick a sentence.
Proof: `shared/question.ts`, `tests/pick.test.ts`.

### 2026-12-24 - f1ba50d
Louder has screens, with typed questions. One computer is enough.
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`.

### 2026-12-24 - 89a82ea
Typed questions can be 1,000 letters, and long ones work like a speech.
Proof: `convex/floor.ts`, `src/parts/Speech.tsx`, `src/look/stage.css`.

### 2026-12-24 - bc301da
The landing page is up, with the sample playing on an outdoor movie screen.
Proof: `src/pages/Home.tsx`, `src/home/Preview.tsx`.

### 2026-12-24 - 02c96b7
People can start their own event, and the host gets a private link. Sentry hears about crashes.
Proof: `src/pages/RunTheRoom.tsx`, `convex/pictures.ts`, `src/lib/report.ts`.

### 2026-12-24 - 55eb9e5
Settings, a short guide, and event colors that change every screen at once.
Proof: `src/parts/Settings.tsx`, `src/parts/Guide.tsx`.

### 2026-12-25 - eea14de
People can switch to another event, and the color picker reads better.
Proof: `src/pages/AskPage.tsx`, `src/look/colors.css`.

### 2026-12-25 - c2a601c
Eight AI testers brought back 33 problems. The question finder now gets 55 of 58 right.
Proof: `shared/question.ts`, `tests/speeches.ts`.

### 2026-12-25 - 3aa7e8c
People can edit or take down their own question while it's up. A double tap counts once.
Proof: `convex/words.ts`, `src/oneTap.ts`, `tests/own.test.ts`.

### 2026-12-25 - 4ac596f
The code stays up so latecomers can join. "Not now" lets the next person go.
Proof: `src/parts/Stage.tsx`, `convex/floor.ts`.

### 2026-12-25 - c0b9098
A question in Arabic reads right to left.
Proof: `src/parts/Speech.tsx`, `convex/rooms.ts`.

### 2026-12-25 - 0bcc293
Text size grows the phone page and the whole app too.
Proof: `src/textSize.ts`.

### 2026-12-25 - 660c0af
The front page only promises what works today.
Proof: `src/homeWords.ts`, `src/pages/Home.tsx`, `src/words.ts`.

### 2026-12-25 - ebd2219
Added the README, a guide for judges and pictures.
Proof: `README.md`, `JUDGES.md`, `.github/pictures`.

### 2026-12-25 - bb51c3e
Running out of time now says time's up.
Proof: `src/useTurn.ts`.

### 2026-12-25 - f15840c
The question finder now spots "what about" and "can we" with no question mark.
Proof: `shared/question.ts`, `tests/question.test.ts`.

### 2026-12-25 - e4f2246
A cleared big screen now shows how to join.
Proof: `src/parts/Stage.tsx`, `src/look/stage.css`.

### 2026-12-25 - 05dd8ce
The side menu stays with your event.
Proof: `src/pages/InApp.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 045e4ce
The typing minute now starts with the first letter.
Proof: `convex/floor.ts`, `src/parts/Clock.tsx`, `tests/floor.test.ts`.

### 2026-12-25 - 7993902
The grey text in the typing box now opens with "Example:".
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`.

### 2026-12-25 - 5e1fc3a
The name box now says it's optional.
Proof: `src/words.ts`, `src/parts/Fields.tsx`.

### 2026-12-25 - fc58653
The extra words now go faint before they fall away.
Proof: `src/parts/Speech.tsx`, `src/parts/Fields.tsx`.

### 2026-12-25 - 36c605b
Each event takes 60 raised hands at once, then 30 a minute.
Proof: `convex/limits.ts`, `convex/line.ts`, `tests/line.test.ts`.

### 2026-12-25 - 981f2a4
Our double tap guard was dropping real presses.
Proof: `src/oneTap.ts`, `tests/one-tap.test.ts`.

### 2026-12-25 - 83e2411
The guide's words are on `/app` once, not twice.
Proof: `src/parts/Guide.tsx`.

### 2026-12-25 - 818b12b
Sentry now hears when a service fails in Convex, never what people typed.
Proof: `convex/report.ts`, `tests/report-backend.test.ts`.

### 2026-12-25 - eda44df
The question finder and color names moved to `shared/`.
Proof: `shared/question.ts`, `convex/rooms.ts`, `convex/pictures.ts`.

### 2026-12-25 - 90ec259
Front page photos now open in older browsers.
Proof: `src/home/Photo.tsx`, `src/home/widths.ts`.

### 2026-12-25 - 39925f1
Someone who tapped "Type it" and left held the line for 80 seconds. Now it's 30.
Proof: `convex/floor.ts`, `src/useTurn.ts`, `tests/floor.test.ts`.

### 2026-12-25 - ac79493
The front page no longer links to the source or names its maker.
Proof: `src/home/End.tsx`.

### 2026-12-25 - 64dd1d5
One switch for the talking words.
Proof: `src/canTalk.ts`, `src/words.ts`, `src/homeWords.ts`.

### 2026-12-25 - 18b5958
The README links the script where two people raise a hand at once.
Proof: `README.md`, `tests/live/two-taps.ts`.

### 2026-12-25 - 46b8f0a
The first page that listens. The mic's sound goes straight to AssemblyAI and words come back as they're said.
Proof: `src/lib/listen.ts`, `src/lib/pcm.js`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - 6fd24db
Words go through Convex at most four times a second, always the newest ones.
Proof: `src/lib/sendWords.ts`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - bb2d7cc
Five recordings, each clean and with a crowd added. The voice agent model was faster but got two noisy questions wrong. The plain model got all four it tried right.
What didn't work: AssemblyAI's word times ignore pauses, so we timed the words from the sound.
Proof: `tests/voice`.

### 2026-12-25 - 2a4a9a5
Now set to English. Of six more questions, four came out right, one is unclear and one noisy one lost a word.
Proof: `src/lib/listen.ts`, `tests/voice`.

### 2026-12-25 - c0460b2
Tap, talk, and the room reads along. In noise AssemblyAI hears a stray "Oh", so a lone word waits for a second one.
Proof: `src/lib/talk.ts`, `src/parts/Listening.tsx`, `tests/talk.test.ts`.

### 2026-12-25 - daec620
Halfway through with no question yet, both screens ask if there's one in there.
Proof: `src/parts/moment.tsx`, `src/parts/Speech.tsx`, `tests/talk.test.ts`.

### 2026-12-25 - b9af0b1
A spoken turn with no question in it gives 10 seconds to tap one of your own lines or skip. Tests replay real answers from AssemblyAI.
Proof: `tests/talk.test.ts`, `tests/voice`.

### 2026-12-25 - d3f5067
Ten things can go wrong with a mic, and each has its own message with typing one tap away. Offline halfway through? The words are kept.
Proof: `src/parts/trouble.tsx`, `src/lib/talk.ts`, `tests/talk.test.ts`.

### 2026-12-25 - 5d7007b
Sentry gets which mic problem it was and the page, never what anyone said, a name or a room code. The event's speaker names now go to AssemblyAI as spelling hints.
Proof: `src/lib/report.ts`, `src/useMic.ts`, `tests/report.test.ts`.

### 2026-12-25 - 781e35c
You can now ask out loud. The front page says AssemblyAI may use the sound, because free accounts can't opt out.
Proof: `src/canTalk.ts`, `src/homeWords.ts`.

### 2026-12-25 - dbbe39f
A turn that ended with no question said "Thanks, Someone in the room" to the person who'd just talked. Now it says "Thanks".
Proof: `src/useTurn.ts`, `src/parts/Stage.tsx`.

### 2026-12-25 - 73191ee
A blocked mic now comes with the steps for your browser. It guesses which one, and you can change it.
What didn't work: on an iPhone every browser claims to be Safari, so anything unsure gets general steps.
Proof: `src/micHelp.ts`, `src/parts/MicHelp.tsx`, `tests/mic-help.test.ts`.

### 2026-12-25 - d209a5b
Waiting in line? Say anything and see the bars move. The sound stays on your device.
Proof: `src/lib/check.ts`, `src/parts/check.tsx`, `tests/check.test.ts`.

### 2026-12-25 - 375c27b
Checked the last four mic messages on a phone and a computer.
Proof: `src/parts/trouble.tsx`.

### 2026-12-25 - 2e9ca97
The README and the judges' guide now lead with talking.
Proof: `README.md`, `JUDGES.md`.

### 2026-12-25 - aa2a8ea
A site limit alone let one visitor lock everybody out. Now each browser gets 30 mic starts a day, out of 300 for everyone. Event pages stop at 180 in any 30 days, so the free Firecrawl credits last.
Proof: `convex/limits.ts`, `tests/mic.test.ts`, `tests/names.test.ts`.

### 2026-12-25 - 3a5ac56
Two seconds in another app and the mic closes. The words are still there on the way back.
Proof: `src/lib/away.ts`, `tests/away.test.ts`.

### 2026-12-25 - Fill in the event's title from its page
Starting an event now opens with the page link, so the title can fill itself in. What a host typed is never replaced.
What didn't work: our one live read found 19 names and no title, so the page's share title now stands in.
Proof: `convex/names.ts`, `tests/names.test.ts`.
