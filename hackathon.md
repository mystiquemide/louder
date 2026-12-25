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
- **AI models:** none
- **Started:** 2026-12-24T11:38:57Z
- **Last updated:** 2026-12-25T12:20:47Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the speakers' names off an event page, so the host doesn't type them (`convex/names.ts`), and finds its share picture (`convex/pictures.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). The phone then streams its mic there and the words come back as they're said (`src/lib/listen.ts`).
- **Sentry:** crashes and lost connections in the browser (`src/lib/report.ts`), and services failing in Convex (`convex/report.ts`), with no words, names or room codes

## Log

### 2026-12-24 - 93f9aca
Set up a blank React and Convex app that shows a live value.
Proof: `src/App.tsx`, `.github/workflows/check.yml`.

### 2026-12-24 - b248502
A whole turn runs on Convex with no screens yet. One person at a time gets the floor, and every step has its own clock.
What didn't work: a plain "10 an hour" limit can let 20 through around the moment it resets, so each place now has its own one-hour wait.
Proof: `convex/line.ts`, `convex/floor.ts`, `tests/live/two-taps.ts`.

### 2026-12-24 - 0f95d0c
Words go in and the question comes out, picked with plain rules and no model.
Proof: `shared/question.ts`, `convex/words.ts`, `tests/question.test.ts`.

### 2026-12-24 - 741bab7
Anyone can tap Same question once. Louder reads speaker names off the event page and the host can fix them. Old rooms are deleted hourly. A real read of buildbreak.sh gave 19 names.
Proof: `convex/names.ts`, `convex/crons.ts`.

### 2026-12-24 - e956d4c
"St. Mary's" stays in one piece and "Is this thing on?" isn't taken for a question. With no question found, the person gets 10 seconds to pick a sentence.
Proof: `shared/question.ts`, `tests/pick.test.ts`.

### 2026-12-24 - f1ba50d
Louder has screens, with typed questions. `/app` puts the stage and your turn side by side, so one computer is enough.
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`.

### 2026-12-24 - 89a82ea
Typed questions can be 1,000 letters, and long ones work like a speech.
Proof: `convex/floor.ts`, `src/parts/Speech.tsx`, `src/look/stage.css`.

### 2026-12-24 - bc301da
The landing page is up. The sample plays on an outdoor movie screen in a town square.
Proof: `src/pages/Home.tsx`, `src/home/Preview.tsx`.

### 2026-12-24 - 02c96b7
People can start their own event. The host gets a private link to a page for running the room. Sentry hears about crashes, never what someone typed.
Proof: `src/pages/RunTheRoom.tsx`, `convex/pictures.ts`, `src/lib/report.ts`.

### 2026-12-24 - 55eb9e5
Settings, a short guide for first-time visitors, and colors. A host picks a color set or any color at all, and the big screen and every phone in the event change at once.
Proof: `src/parts/Settings.tsx`, `src/parts/Guide.tsx`.

### 2026-12-25 - eea14de
People can switch to another event, and the color picker reads better.
Proof: `src/pages/AskPage.tsx`, `src/look/colors.css`.

### 2026-12-25 - c2a601c
Eight AI testers used Louder and brought back 33 problems. The question finder gets 55 of 58 right now.
Proof: `shared/question.ts`, `tests/speeches.ts`.

### 2026-12-25 - 3aa7e8c
People can edit or take down their own question while it's up. A double tap counts once.
Proof: `convex/words.ts`, `src/oneTap.ts`, `tests/own.test.ts`.

### 2026-12-25 - 4ac596f
The code stays on the big screen while people ask, so latecomers can join. "Not now" lets the next person go.
Proof: `src/parts/Stage.tsx`, `convex/floor.ts`.

### 2026-12-25 - c0b9098
A question in Arabic reads right to left, and hidden characters that flip text are dropped.
Proof: `src/parts/Speech.tsx`, `convex/rooms.ts`.

### 2026-12-25 - 0bcc293
Text size grows the phone page and the whole app too.
Proof: `src/textSize.ts`.

### 2026-12-25 - 660c0af
The front page only promises what works today.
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
Three testers lost their event in the side menu. It now stays with the event you joined or run.
Proof: `src/pages/InApp.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 045e4ce
Testers felt rushed, because the typing clock ran before they'd read anything. Now the minute starts with the first letter.
Proof: `convex/floor.ts`, `src/parts/Clock.tsx`, `tests/floor.test.ts`.

### 2026-12-25 - 7993902
Testers thought they had to delete the grey text in the typing box. It now opens with "Example:".
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`.

### 2026-12-25 - 5e1fc3a
The name box put off a shy tester. It now says the name is optional.
Proof: `src/words.ts`, `src/parts/Fields.tsx`.

### 2026-12-25 - fc58653
Three testers couldn't tell that Louder had cut their ramble. Now the extra words go faint before they fall away.
Proof: `src/parts/Speech.tsx`, `src/parts/Fields.tsx`.

### 2026-12-25 - 36c605b
One person could have filled all 200 places in line. Now each event takes 60 raised hands at once, then 30 a minute.
Proof: `convex/limits.ts`, `convex/line.ts`, `tests/line.test.ts`.

### 2026-12-25 - 981f2a4
A tester pressed "Raise my hand" and nothing happened. Our double tap guard was dropping the press.
Proof: `src/oneTap.ts`, `tests/one-tap.test.ts`.

### 2026-12-25 - 83e2411
The "See how it works" words were on `/app` twice. Now one copy does it.
Proof: `src/parts/Guide.tsx`.

### 2026-12-25 - 818b12b
Services could fail in Convex and nobody heard. Now Sentry gets what failed and where, never what people typed, names or codes.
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
Proof: `src/home/End.tsx`.

### 2026-12-25 - 64dd1d5
The front page still promised talking, which isn't built. Now one switch turns the talking words on or off.
Proof: `src/canTalk.ts`, `src/words.ts`, `src/homeWords.ts`.

### 2026-12-25 - 18b5958
The README no longer quotes a test count that goes stale, and it links the script where two people raise a hand at once.
Proof: `README.md`, `tests/live/two-taps.ts`.

### 2026-12-25 - 46b8f0a
The first page that listens. The mic's sound goes straight to AssemblyAI and words come back as they're said.
Proof: `src/lib/listen.ts`, `src/lib/pcm.js`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - 6fd24db
Words go through Convex at most four times a second, always the newest ones.
Proof: `src/lib/sendWords.ts`, `src/pages/VoiceTest.tsx`.

### 2026-12-25 - bb2d7cc
Five recordings, each clean and with a crowd added. The voice agent model showed half the words within 0.8 seconds but got two noisy questions wrong. The plain model got all four it tried right, within about 1 second.
What didn't work: AssemblyAI's word times are guesses that ignore pauses, so we timed the words from the sound.
Proof: `tests/voice`.

### 2026-12-25 - 2a4a9a5
Now set to English. Of six more questions, four came out right, one is unclear and one noisy one lost a word.
Proof: `src/lib/listen.ts`, `tests/voice`.

### 2026-12-25 - c0460b2
Tap, talk, and the room reads along. A calm card shows the time left, your words and the sound of your voice. In noise AssemblyAI hears a stray "Oh" or "What", so a lone word waits for a second one.

Proof: `src/lib/talk.ts`, `src/parts/Listening.tsx`, `tests/talk.test.ts`.

### 2026-12-25 - daec620
Halfway through with no question yet, the big screen and the phone both ask if there's one in there.

Proof: `src/parts/moment.tsx`, `src/parts/Speech.tsx`, `tests/talk.test.ts`.

### 2026-12-25 - b9af0b1
A spoken turn with no question in it gives 10 seconds to tap one of your own lines or skip. Tests replay real answers from AssemblyAI, so they cost nothing.

Proof: `tests/talk.test.ts`, `tests/voice`.

### 2026-12-25 - d3f5067
Ten things can go wrong with a mic, and each has its own message with typing one tap away. Offline halfway through? The words are kept, and it carries on when you're back. Without a key it says so without using up a go.

Proof: `src/parts/trouble.tsx`, `src/lib/talk.ts`, `tests/talk.test.ts`.

### 2026-12-25 - 5d7007b
Sentry gets which mic problem it was and the page, never what anyone said, a name or a room code. The event's speaker names now go to AssemblyAI as spelling hints.

Proof: `src/lib/report.ts`, `src/useMic.ts`, `tests/report.test.ts`.

### 2026-12-25 - Turn talking on in the test version
You can now ask out loud. The front page says plainly that AssemblyAI may use the sound to improve its service, because free accounts can't opt out.

Proof: `src/canTalk.ts`, `src/homeWords.ts`.
