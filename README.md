# Louder

**The whole room reads your question.**

<img src="public/share.png" width="640" alt="Louder's big screen in blue, with one question on it in huge white letters. If Main Street is closed on Saturdays, where are people going to park? Four people have the same question.">

Scan a code, type your question on your phone, and it lands on the big screen in letters the back row can read. If you ramble, the ramble falls away and only the question stays, in your own words.

No app and no login. One computer is enough to try it.

## The person in row 12

You know how it goes. Someone in row 12 stands up and talks for two minutes. The back of the room can't hear them, the speaker has to guess, and there may or may not have been a question in there.

Plenty of people had the same question. Nobody knows, because nobody could follow it.

## Try it in a minute

1. Open Louder and press **Try it**. A sample town hall is already playing on the big screen.
2. Press **Type it** and tell it a story with a question somewhere inside.
3. Press **Put it on the screen** and watch what's left.

To see it the way a room would, press **Full screen**, then scan the code with your phone.

<a href=".github/pictures/full-size/1-try-it.png"><img src=".github/pictures/1-try-it.png" width="420" alt="Louder's Try it screen. The big screen shows one question in large white letters on blue, with a Type it button beside it."></a>

<sub>Try it opens straight into this. No login, no app.</sub>

## Who it's for

Town halls, PTA nights, company all-hands, meetups and classrooms.

It helps the person asking, who doesn't have to stand up or wait for a mic. It helps the person answering, who can read the question instead of guessing at it. And it helps everyone who'd lose the question in a noisy room, or who's hard of hearing.

<a href=".github/pictures/full-size/2-event-screen.png"><img src=".github/pictures/2-event-screen.png" width="420" alt="The big screen for an event in dark green. It says Got a question, with a code to scan, the letters VQWC and a photo of a woman standing up in a crowd."></a>

<sub>An event with its own picture and colors, waiting for the first question.</sub>

## How a question gets to the screen

1. Scan the code, say what the screen should call you and raise your hand. Your phone shows your place in line.
2. When it's your turn, your phone tells you. You have 20 seconds to start, or you can press **Not now** and let the next person go.
3. Type your question. Your minute starts with your first letter, and you get more if you're still typing.
4. It goes up. Anyone wondering the same thing taps **Same question** on their phone, and the big screen counts them.
5. Spot a typo? You can edit your question or take it down for as long as it's up.

<p>
<a href=".github/pictures/full-size/3-phone-in-line.png"><img src=".github/pictures/3-phone-in-line.png" width="240" alt="A phone screen in light green that says You're 2nd in line, with a big 2nd and a Leave the line button."></a>
<a href=".github/pictures/full-size/4-phone-your-turn.png"><img src=".github/pictures/4-phone-your-turn.png" width="240" alt="A phone screen in yellow that says You're up, with 19 seconds left and two buttons, Type it and Not now."></a>
</p>

<sub>Your place in line, then your turn.</sub>

The host runs the room from one page. They can call the next person, clear the screen, turn the lights down, add a picture of the event and pick its colors.

## It keeps your words

Louder never rewrites what you typed. One sentence goes up exactly the way you wrote it. If you type more than that, the room sees all of it for a moment, then Louder keeps the sentence with your question and drops the rest. The most it changes is taking a "so" or an "um" off the front and starting with a capital letter.

<p>
<a href=".github/pictures/full-size/5-before-whole-ramble.png"><img src=".github/pictures/5-before-whole-ramble.png" width="49%" alt="The big screen showing four sentences from Nora, who talks about Cedar Street, her daughter and two close calls before she asks about a crosswalk."></a>
<a href=".github/pictures/full-size/6-after-only-the-question.png"><img src=".github/pictures/6-after-only-the-question.png" width="49%" alt="The same big screen, now green, with only Nora's question left. When are we getting a crosswalk on Cedar Street?"></a>
</p>

<sub>Before: everything Nora typed. After: only the question.</sub>

No chatbot is involved. It's a set of plain rules you can read in [question.ts](convex/question.ts). If it keeps the wrong sentence, tap the right one on your phone and the screen changes.

## How well it works

- **Finding the question:** right on 55 of 58 test questions. Some hold two questions, some hold none, and 18 are typed the way people really type, with no punctuation at all in some of them. You can read [every one](tests/speeches.ts).
- **Taking turns:** two people raised a hand at the same moment, 20 times in a row. One of them got the turn every time, and the other was next in line.
- **Any color you like:** a host can pick any color for their event. A test checks 4,096 of them, and the words stay readable on every one.
- **Every push:** GitHub checks the types, runs every test and builds the app.

<a href=".github/pictures/full-size/7-tests-passing.png"><img src=".github/pictures/7-tests-passing.png" width="520" alt="GitHub's check for Louder. 21 test files passed and 158 tests passed."></a>

<sub>GitHub runs the tests on every push. This time all 158 passed.</sub>

## What it runs on

| Tool | What it does here | Where to look |
| --- | --- | --- |
| [Convex](https://convex.dev) | Keeps the line, runs the clock and gives one person the turn at a time, so every phone and screen agrees. It also keeps the event pictures and serves the site. | [floor.ts](convex/floor.ts), [line.ts](convex/line.ts), [words.ts](convex/words.ts) |
| [Firecrawl](https://firecrawl.dev) | Reads the host's event page once and brings back the speakers' names and the page's own picture. | [names.ts](convex/names.ts), [pagePicture.ts](convex/pagePicture.ts) |
| [Sentry](https://sentry.io) | Tells us when a page breaks or loses its connection, or when Firecrawl, AssemblyAI or a picture download fails. It never gets what people typed. | [report.ts](src/lib/report.ts), [convex/report.ts](convex/report.ts) |

The screens are React and TypeScript, built with Vite.

## What happens to your words

There's no account, so we never ask for an email address. What you type is on the big screen, and anyone with the event's four letters can read it there.

Words and names from an event are deleted after a day, and from the sample after an hour. An event's title, picture and colors stay one more week, so an old link can say it's over. Then those go too.

## What it can't do yet

- **Talking:** you type your question for now. Asking out loud is the next thing we're building.
- **Checking questions first:** a question goes straight up. The host can clear it, but there's no approval step before it shows.
- **Other languages:** it only knows how to find a question in English. One sentence in any language still goes up as you typed it.
- **Every way of asking:** inside a longer story, "Tell me what happens if it rains." isn't seen as a question yet. You can tap it on your phone to put it up.
- **Lots of event pages:** the free site reads six new event pages a day. After that, hosts type the names in.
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

Two extras are optional. A Firecrawl key lets Louder read event pages, and without one hosts type the names in.

```bash
npx convex env set FIRECRAWL_API_KEY your-key
```

For crash reports, put your Sentry address in `.env.local` as `VITE_SENTRY_DSN`. To hear about failures in Convex too, give it the same address:

```bash
npx convex env set SENTRY_DSN your-sentry-address
```

The AssemblyAI key in [.env.example](.env.example) is for talking, so leave it out for now.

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
