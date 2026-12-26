# Hackathon log

- **Project:** Louder
- **Event:** Build Break
- **What it does:** Ask out loud into your phone, or type, and the whole room reads it on the big screen. If you ramble, the ramble falls away and only your question stays, in your own words.
- **Live app:** https://determined-tapir-251.convex.site
- **Repo:** https://github.com/mystiquemide/louder
- **Frontend:** Convex static hosting
- **Convex deployment:** https://determined-tapir-251.convex.cloud
- **Components:** @convex-dev/rate-limiter, @convex-dev/static-hosting
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, indexes, queries, mutations, actions, scheduled functions, crons, file storage, realtime queries
- **Auth:** none
- **AI models:** assemblyai-stt-3-7-realtime
- **Started:** 2026-12-24T11:38:57Z
- **Last updated:** 2026-12-26T14:20:38Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), event pictures in file storage (`convex/pictures.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the title and speakers' names off an event page, so the host doesn't type them and AssemblyAI can spell them (`convex/names.ts`), and finds its share picture (`convex/pictures.ts`)
- **AssemblyAI:** the backend gets a one-time streaming pass, only for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`). The phone then streams its mic there and the words come back as they're said (`src/lib/listen.ts`).
- **Sentry:** crashes, lost connections and mic problems in the browser (`src/lib/report.ts`), and services failing in Convex (`convex/report.ts`), with no words, names or room codes

## Log

### 2026-12-24 - e956d4c
A whole turn runs on Convex. You raise a hand, wait in line, get the turn, and your question goes up. Only one person can have the turn, even when two tap at once, and every step has its own clock. Words go in and the question comes out, picked with plain rules and no model. With no question found, you get 10 seconds to pick a sentence. The same question counts once for each person. Speaker names come off the event page through Firecrawl, AssemblyAI gives one-time mic passes, and old rooms are deleted every hour.
What didn't work: a plain "10 an hour" limit can let 20 through as it resets, so each place has its own one-hour wait.
Convex features: schema, indexes, queries, mutations, actions, scheduled functions, crons, rate limiter (`convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/names.ts`, `convex/mic.ts`, `convex/limits.ts`, `convex/crons.ts`, `tests/live/two-taps.ts`).

### 2026-12-24 - 89a82ea
Louder has screens. The big screen shows typed questions live, the extra words fall away and the question stays. The phone and the big screen sit side by side, so one computer is enough to try it. Everything fits from small phones to projectors, and people can pick the text size. Typed questions can be 1,000 letters, and long ones work like a speech.
Convex features: realtime queries, static hosting (`src/parts/Stage.tsx`, `src/parts/Speech.tsx`, `src/pages/Phone.tsx`, `src/pages/BigScreenPage.tsx`, `convex/convex.config.ts`).

### 2026-12-24 - 55eb9e5
The landing page is up, with the sample playing on it. Anyone can start an event, and the host gets a private link to call the next person, clear a question and turn the lights down. Hosts can add a picture, or use the one from their event page. We added settings, a short guide, and event colors that change every screen at once. Sentry hears about crashes.
Convex features: file storage, mutations, realtime queries (`src/pages/Home.tsx`, `src/pages/RunTheRoom.tsx`, `src/parts/Settings.tsx`, `src/parts/Guide.tsx`, `src/colors.ts`, `src/lib/report.ts`, `convex/rooms.ts`, `convex/pictures.ts`).

### 2026-12-25 - e177dfc
Eight AI testers found 33 problems, and most of this session went on fixing them. The question finder got 55 of 58 test questions right, then learned "what about" with no question mark. It moved to `shared/`, so the screens and the backend use the same rules.
- **Asking:** people can switch events, and edit or take down their own question. The typing minute starts with the first letter, and running out says time's up. Examples open with "Example:", and the name box says it's optional.
- **The room:** the join code stays up for latecomers and after a question is cleared. "Not now" lets the next person go. Leaving after "Type it" holds the line for 30 seconds, not 80. Each event takes 60 hands at once, then 30 a minute. The side menu stays with your event.
- **Reading:** Arabic reads right to left, text size works on every page, the extra words go faint before they fall, and photos open in older browsers.
- **Front page and docs:** it promises only what works and dropped its source links. Talking words have one switch, and the guide shows once. We added the README, a guide for judges and pictures.

Sentry now hears when a service fails in Convex.
What didn't work: our double tap guard was dropping real presses, so it got fixed too.
Convex features: mutations, scheduled functions, rate limiter (`shared/question.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/report.ts`, `src/oneTap.ts`, `src/textSize.ts`, `tests/speeches.ts`).

### 2026-12-25 - 68828aa
You can ask out loud. Tap, talk, and the room reads along. Sound goes straight to AssemblyAI, and the words go through Convex at most four times a second, always the newest ones. Halfway through with no question yet, both screens ask for one. A spoken turn with no question gives 10 seconds to tap one of your own lines, and one that ends with none just says "Thanks".
- **Picking a model:** we tried five recordings, each clean and with a crowd added. The voice agent model was faster but got two noisy questions wrong. The plain model got all four it tried right. Set to English, it got four of six more right. One is unclear, and one noisy one lost a word. Tests replay real AssemblyAI answers.
- **When the mic won't work:** ten things can go wrong, and each has its own message with typing one tap away. A blocked mic comes with steps for your browser. While you wait in line you can check your mic, and that sound stays on your device.
- **Privacy:** Sentry gets which mic problem it was, never what anyone said. The front page says AssemblyAI may use the sound. Speaker names go to AssemblyAI as spelling hints.

The README and judges' guide now lead with talking.
What didn't work: AssemblyAI's word times ignore pauses, so we timed the words from the sound. On an iPhone every browser claims to be Safari, so anything unsure gets general steps.
Convex features: actions, mutations, realtime queries (`convex/mic.ts`, `src/lib/listen.ts`, `src/lib/sendWords.ts`, `src/lib/talk.ts`, `src/lib/check.ts`, `src/parts/trouble.tsx`, `src/micHelp.ts`, `tests/voice`).

### 2026-12-25 - a27946e
Louder went live on Convex production.
- **Before that:** one visitor could use up everyone's mic time, so each browser gets 30 mic starts a day, out of 300. Event pages stop at 180 in any 30 days. The mic closes after two seconds in another app, and the words stay. New events start from the page link, so the title fills itself in.
- **After it, all live:** the web address fits on one line from 1280 wide to 4K. Build Break's own page came back as "Log in to Build Break", so sign-in, cookie, error and waiting pages can't be titles now. Leaving the app says we turned the mic off. Big screen headings keep their font with the lights down.
- **Then, also live:** a button hides the sidebar, and the big screen grows into the space. The New event page lists the host's own events. The host can end one early, and later read, copy or delete its questions. They're kept in the host's own browser with no names, and a question taken down leaves that copy too. Only the host can end an event, and that empties it on Convex straight away. Pointing at a past event lights up its whole row.
- **Talking, live too:** small words could drop off the big screen while someone talked, then come back, because AssemblyAI's later guesses sometimes leave them out. A word stays up now until AssemblyAI settles on the sentence, even when the same word comes again later. Real corrections still show, and two sentences don't run together.
- **Big screen, two fixes:** the event's name had a white bar behind it that hid it with the lights down. The bar is gone, and the name reads with the lights up or down. A wide join code like WWWW takes the room it needs now, and the event's picture gets what's left.
- **README:** the before and after pictures are now a spoken question, and the tests picture is the test runner's own report, with 251 passing. The demo video is linked at the top: https://youtu.be/L5T8yJgYz8Y. It opens with the problem now, and links four people who wrote about it before we built this.

What didn't work: one page gave names but no title, so its share title stands in.
Convex features: actions, internal mutations, realtime queries, scheduled functions, rate limiter, static hosting (`convex/limits.ts`, `convex/names.ts`, `convex/rooms.ts`, `convex/words.ts`, `src/myEvents.ts`, `src/look/host.css`, `src/parts/HideSidebar.tsx`, `tests/my-events.test.ts`, `src/lib/away.ts`, `src/lib/steady.ts`, `tests/steady.test.ts`, `src/parts/Stage.tsx`, `tests/stage-look.test.ts`, `src/parts/trouble.tsx`, `src/look/stage.css`, `src/look/listening.css`, `tests/names.test.ts`, `.github/pictures`).
