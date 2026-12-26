# Louder

**Ask out loud. The whole room reads your question.**

[Open Louder](https://determined-tapir-251.convex.site) or [watch the demo](https://youtu.be/L5T8yJgYz8Y) (2 min 27 s)

## The person in row 12

You know how it goes. Someone in row 12 stands up and talks for two minutes. The back of the room can't hear them, the speaker has to guess, and there may or may not have been a question in there.

Plenty of people had the same question. Nobody knows, because nobody could follow it.

People have been writing about this for years:

- **The question that never comes.** In [Slate](https://slate.com/human-interest/2016/03/why-do-so-many-audience-members-make-statements-instead-of-asking-questions-during-q-as.html), Dave Levitan describes a science conference with five minutes left for questions. Someone took the mic, talked for four of them and never asked one.
- **The five minute comment.** Scientist Dani Rabaiotti [ran a Twitter poll](https://danirabaiotti.wordpress.com/2017/05/15/academic-etiquette-tips-on-conducting-yourself-at-an-academic-conference/) on the longest non-question people had sat through at a conference. Of 387 people, nearly a third said more than five minutes.
- **The room that can't hear.** At a big work meeting, much of the audience [couldn't hear the questions being asked](https://www.kith.org/jed/2019/08/15/carrying-the-mic/), so one person grabbed a spare mic and carried it around the room.
- **The people left out.** Sveta, who is deaf, went to an event with no mic. In the Q&A the audience was a mumble, and [a speech-to-text app couldn't pick up any of it](https://audio-accessibility.com/news/2024/06/please-use-a-microphone-for-accessibility/).

## What Louder does

<a href="https://youtu.be/L5T8yJgYz8Y"><img src="public/share.png" width="640" alt="Watch the demo. Louder's big screen in blue, with one question on it in huge white letters. If Main Street is closed on Saturdays, where are people going to park? Four people have the same question."></a>

Talk into your phone and your words land on the big screen while you speak. When you finish, the speech falls away and only your question stays, in your own words. Rather not talk? Type it and it lands the same way.

No app and no login. One computer is enough to try it.

## Try it in a minute

1. [Open Louder](https://determined-tapir-251.convex.site) and press **Try it**. A sample town hall is already playing on the big screen.
2. Press **Start talking** and ramble a little. Put a question in there somewhere.
3. Press **I'm done** and watch what's left.

No mic? Press **Type it instead**. If your browser is blocking the mic, Louder shows you how to turn it back on.

To see it the way a room would, press **Full screen**, then scan the code with your phone.

<a href=".github/pictures/full-size/1-try-it.png"><img src=".github/pictures/1-try-it.png" width="420" alt="Louder's Try it screen. The big screen shows one question in large white letters on blue, with Start talking and Type it instead buttons beside it."></a>

<sub>Try it opens straight into this. No login, no app.</sub>

## Who it's for

Town halls, PTA nights, company all-hands, meetups and classrooms.

It helps the person asking, who doesn't have to wait for a mic to reach them. It helps the person answering, who can read the question instead of guessing at it. And it helps everyone who'd lose the question in a noisy room, or who's hard of hearing.

<a href=".github/pictures/full-size/2-event-screen.png"><img src=".github/pictures/2-event-screen.png" width="420" alt="The big screen for an event in dark green. It says Got a question, with the event's name, a web address, a code to scan, the letters MPJJ and a photo of a woman standing up in a crowd."></a>

<sub>An event with its own picture and colors, waiting for its first question.</sub>

## How a question gets to the screen

1. Scan the code, say what the screen should call you and raise your hand. Your phone shows your place in line. While you wait, you can check your mic.
2. When it's your turn, your phone tells you. You have 20 seconds to start, or you can press **Not now** and let the next person go.
3. Talk for up to 30 seconds, or type it. If you're halfway through with no question yet, the screen asks, "Is there a question in there?"
4. You finish, and your question stays up. Anyone wondering the same thing taps **Same question** on their phone, and the big screen counts them.
5. Spot a typo? You can edit your question or take it down for as long as it's up.

<p>
<a href=".github/pictures/full-size/3-phone-in-line.png"><img src=".github/pictures/3-phone-in-line.png" width="240" alt="A phone screen in light green that says You're 2nd in line, with a big 2nd and two buttons, Check my mic and Leave the line."></a>
<a href=".github/pictures/full-size/4-phone-your-turn.png"><img src=".github/pictures/4-phone-your-turn.png" width="240" alt="A phone screen in yellow that says You're up, with 20 seconds left, a big mic and three buttons, Start talking, Type it instead and Not now."></a>
</p>

<sub>Check your mic while you wait, then it's your turn.</sub>

The host runs the room from one page. They can call the next person, clear the screen, turn the lights down, add a picture of the event and pick its colors. Under **New event** they can end it, and read or copy its questions later.

## It keeps your words

Louder never rewrites what you said. The room sees every word while you talk, then Louder keeps the sentence with your question and drops the rest. The most it changes is taking a "so" or an "um" off the front and starting with a capital letter. If it misheard a word, you can fix it on your phone.

<p>
<a href=".github/pictures/full-size/5-before-whole-ramble.png"><img src=".github/pictures/5-before-whole-ramble.png" width="49%" alt="The big screen while Nora is asking. We moved here in March and we love it, honestly we do, but the trucks start at 5 in the morning. What time are they allowed to start?"></a>
<a href=".github/pictures/full-size/6-after-only-the-question.png"><img src=".github/pictures/6-after-only-the-question.png" width="49%" alt="The same big screen, now green, with only Nora's question left. What time are they allowed to start?"></a>
</p>

<sub>Before: everything Nora said. After: only the question. We played a recording into the mic on the live site, and these are the words it heard.</sub>

No chatbot is involved. It's a set of plain rules you can read in [question.ts](shared/question.ts). If it keeps the wrong sentence, tap the right one on your phone and the screen changes.

## How well it works

- **Finding the question:** right on 55 of 58 test questions. Some hold two questions, some hold none, and 18 are typed the way people really type, with no punctuation at all in some of them. You can read [every one](tests/speeches.ts).
- **Speed:** half the words were on the screen within about a second of being said.
- **Noise:** we played it [five recordings](tests/voice) of one person asking a question, each one clean and again with a crowd talking behind it. It got the question right in 8 of the 10. In one we can't be sure it got a small word right, and in one it lost the last word.
- **Taking turns:** [two people raised a hand at the same moment](tests/live/two-taps.ts), 20 times in a row. One of them got the turn every time, and the other was next in line.
- **Any color you like:** a host can pick any color for their event. A test checks 4,096 of them, and the words stay readable on every one.
- **Every push:** GitHub checks the types, runs every test and builds the app.

<a href=".github/pictures/full-size/7-tests-passing.png"><img src=".github/pictures/7-tests-passing.png" width="520" alt="Vitest's report for Louder. 251 tests passed and none failed."></a>

<sub>The test runner's own report. All 251 tests pass.</sub>

## What it runs on

| Tool | What it does here | Where to look |
| --- | --- | --- |
| [Convex](https://convex.dev) | Keeps the line, runs the clock and gives one person the turn at a time, so every phone and screen agrees. It also keeps the event pictures and serves the site. | [floor.ts](convex/floor.ts), [line.ts](convex/line.ts), [words.ts](convex/words.ts) |
| [AssemblyAI](https://www.assemblyai.com) | Turns speech into words while you're still talking. Your phone gets a one-time pass, so the key never leaves the server. | [mic.ts](convex/mic.ts), [listen.ts](src/lib/listen.ts) |
| [Firecrawl](https://firecrawl.dev) | Reads the host's event page once and brings back its title, its picture and the speakers' names, which go to AssemblyAI as names to listen for. | [names.ts](convex/names.ts), [pictures.ts](convex/pictures.ts) |
| [Sentry](https://sentry.io) | Tells us when a page breaks, a mic fails, or Firecrawl, AssemblyAI or a picture download fails. It never gets what people said or typed. | [report.ts](src/lib/report.ts), [convex/report.ts](convex/report.ts) |

The screens are React and TypeScript, built with Vite.

## What happens to your voice and your words

Your voice goes to AssemblyAI, which turns it into text and may use the sound to improve its service. Louder never saves the sound. The mic check stays on your device and isn't sent anywhere. There's no account, so we never ask for an email address. Your words are on the big screen, and anyone with the event's four letters can read them there.

Louder deletes the words and names from an event after a day, or as soon as the host ends it, and from the sample after an hour. The host's own browser keeps the questions, without names, until the host deletes them. If you take your question down, that copy goes too. An event's title, picture and colors stay one more week, so an old link can say it's over. Then those go too.

## What it can't do yet

- **Endless mic time:** the site is free and shared, so talking has a daily limit, 30 turns for one browser and 300 for everyone. Typing always works.
- **Every word:** in a noisy room it can mishear you. You can fix the words or pick another line on your phone.
- **Checking questions first:** a question goes straight up. The host can clear it, but there's no approval step before it shows.
- **Other languages:** it listens for English only. One typed sentence in any language still goes up as you wrote it.
- **Every way of asking:** inside a longer story, "Tell me what happens if it rains." isn't seen as a question yet. You can tap it on your phone to put it up.
- **Lots of event pages:** the free site reads 20 new event pages a day, and 180 in any 30 days. After that, hosts type the names in.
- **Real halls:** we've checked it in browser windows from a small phone to a 4K TV, but not on an actual projector yet.

## Run it yourself

You'll need [Node](https://nodejs.org) 22.22.2 or newer.

```bash
git clone https://github.com/mystiquemide/louder.git
cd louder
npm ci
npx convex dev
```

Convex asks you to log in or start without an account, then saves its address in `.env.local`. Leave it running and open a second terminal in the same folder.

```bash
npm run dev
```

Louder is now at http://localhost:5173.

To talk, you'll need an AssemblyAI key. Typing works without one.

```bash
npx convex env set ASSEMBLYAI_API_KEY your-key
```

Two extras are optional. A Firecrawl key lets Louder read event pages, and without one hosts type the names in.

```bash
npx convex env set FIRECRAWL_API_KEY your-key
```

For crash reports, put your Sentry address in `.env.local` as `VITE_SENTRY_DSN`. To hear about failures in Convex too, give it the same address:

```bash
npx convex env set SENTRY_DSN your-sentry-address
```

Every name is in [.env.example](.env.example).

To run the same checks GitHub does:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Who made it

Louder is designed and built by [MystiqueMide](https://x.com/MystiqueMide). It started in December 2026 as an entry for Build Break, and the [build log](hackathon.md) has the whole story, including what broke along the way.

The people in the photos aren't real. The pictures were made with an image model.

[MIT license](LICENSE).
