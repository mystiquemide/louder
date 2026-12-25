# Hackathon log

- **Project:** Louder
- **Event:** Build Break
- **What it does:** Say your question into your phone and the whole room reads it. When you're done, the speech falls away and only your question stays.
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
- **Last updated:** 2026-12-25T07:34:03Z

## Partner evidence

- **Convex:** rooms, the waiting line and every timed step of a turn (`convex/schema.ts`, `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/crons.ts`), and it serves the app itself (`convex/convex.config.ts`)
- **Firecrawl:** reads the speakers' names off an event page, so the host doesn't type them (`convex/names.ts`), and finds its share picture (`convex/pagePicture.ts`)
- **AssemblyAI:** a one-time streaming pass for the person whose turn it is, so the key never leaves Convex (`convex/mic.ts`)
- **Sentry:** crashes and lost connections, with no words, names or room codes (`src/lib/report.ts`)

## Log

### 2026-12-24 - 93f9aca
Set up a blank React and Convex app. The first page shows one value from Convex and changes without a reload, checked in a real browser. Every push to main now runs types, lint, tests, the build and a scan for keys on GitHub.
Commits: "Set up the app", "Connect the first page to Convex", "Check every push automatically".
Proof: `src/App.tsx`, `tests/`, `.github/workflows/check.yml`.

### 2026-12-24 - a8cef3e
Convex now runs a whole turn with no screens yet. People make a room, raise a hand, wait in line, and one person at a time gets the floor. Every step has its own clock, and a late timer from an old turn does nothing.
Tested each rule 1 ms before and exactly on its second. On the development deployment, two people tapped at the same moment 20 times and there was one winner every time (`tests/live/two-taps.ts`).
What didn't work: a plain "10 an hour" limit can let 20 through around the moment it resets, so each place now has its own one-hour wait. An exact hour also added up to slightly less than one, which refused people with "try again in 0 seconds".
Commits: "Add rooms and questions", "Add the waiting line", "Let one person talk at a time".
Proof: `convex/rooms.ts`, `convex/line.ts`, `convex/floor.ts`, `convex/limits.ts`, `tests/rooms.test.ts`, `tests/line.test.ts`, `tests/floor.test.ts`.

### 2026-12-24 - 8798750
Words go in and the question comes out. The last real question is picked with plain rules, in the person's own words, and stays hidden until the turn ends. Typed questions go up exactly as typed, and whoever asked can tap a different sentence. Only the person with the floor can save words or get a mic pass.
Tested on 40 written speeches: 37 right, and the 3 misses are ones we expected to be hard. A full spoken turn and a full typed turn were checked second by second with pretend words. AssemblyAI gave one real pass on the development deployment. No live voice has gone through it yet.
What didn't work: "Tell me what happens if it rains." isn't seen as a question, and a question quoted from someone else is.
Commits: "Find the question in a speech", "Save the words as people talk", "Limit how often the mic can start", "Get a mic pass from AssemblyAI".
Proof: `convex/question.ts`, `convex/words.ts`, `convex/mic.ts`, `tests/speeches.ts`, `tests/question.test.ts`, `tests/words.test.ts`, `tests/mic.test.ts`, `tests/live/mic-pass.ts`.

### 2026-12-24 - 28e128f
The rest of the backend. Anyone can tap Same question once and be counted, and can leave the line at the same time. Louder reads speaker names off the event page and the host can fix them. Every hour, expired rooms go with everything in them.
Tested with pretend answers for every way a page can fail, plus two real reads on the development deployment: buildbreak.sh gave 19 names and example.com gave none. Asking for buildbreak.sh again came from our own copy and cost nothing. The clean-up was tested on a room with 251 hands, and a live room next to an old one kept its turn.
What didn't work: the names come back as the page writes them, so some are a first name or a username.
Commits: "Count people with the same question", "Read speaker names from the event page", "Delete old rooms every hour".
Proof: `convex/words.ts`, `convex/names.ts`, `convex/crons.ts`, `tests/same.test.ts`, `tests/names.test.ts`, `tests/saved-names.ts`, `tests/crons.test.ts`.

### 2026-12-24 - 1e24754
Five fixes before the screens. "St. Mary's" and "J. Lopez" stay in one piece, and "Is this thing on?" isn't taken for a question. If no question is found, the speaker has 10 seconds to pick one of their own sentences or skip. A turn closes as soon as the phone says the last words are saved. An open screen gets nothing instead of an error when its room ends, and there are caps on events, the line, mic passes, page reads and Same question.
Tested each rule and its clock, and the question finder still gets 37 of the 40 written speeches (55 of 58 since 2026-12-25). On the development deployment, four real browsers ran a whole event with typed questions and pretend speech, 33 checks in all: a picked line, a skip, a phone that went quiet, and a room ending with every screen open. The stage changed about a tenth of a second after Done. No live voice yet.
What didn't work: an open screen isn't told the moment its time is up, only when something changes or the hourly clean-up runs, so screens need to watch the end time themselves. A sentence that really ends in "U.S." or "plan B." runs into the next one.
Commits: "Tell real questions from mic checks", "Let people pick a line when no question is found", "Cap how much one browser or room can do", "Keep open screens calm when a room ends", "End the turn once the last words are saved".
Proof: `convex/question.ts`, `convex/floor.ts`, `convex/words.ts`, `convex/limits.ts`, `convex/line.ts`, `tests/pick.test.ts`, `tests/ending.test.ts`, `tests/ended.test.ts`, `tests/question.test.ts`.

### 2026-12-24 - 76c4121
Louder has screens now, in its real look, with typed questions and no mic yet. A question typed on a phone lands on the big screen, other people tap Same question and get counted, and `/app` puts the stage and your turn side by side so one computer is enough. A sample speech plays in the browser until somebody raises a hand, then drops everything except the question.
Tested in real browsers on the development address: a full typed turn across a stage and two phones, a reload in the middle of it, every address opened cold, every refusal against its line, and a room ending with four screens open. Every main page was also pictured from a 360 px phone and a folding phone up to a 4K screen. The front page downloads 214 KB.
What didn't work: on phones held sideways the main button started below the fold, so those got their own layout. When a second tab took over a place in line and closed, the first one stayed stuck until it learned to wait its turn. Not tried yet on a real phone, TV or projector.
Commits: "Add the colors, fonts and logo", "Show live words on the stage", "Add the speaker's phone", "Drop the speech and keep the question", "Put the stage and phone side by side, with a sidebar", "Serve the app from Louder's own address", "Fit every screen from small phones to projectors", "Check that every refusal has a friendly line".
Proof: `src/parts/Stage.tsx`, `src/pages/Phone.tsx`, `src/useSample.ts`, `src/pages/BigScreenPage.tsx`, `src/parts/Sidebar.tsx`, `src/words.ts`, `convex/convex.config.ts`, `tests/what-now.test.ts`, `tests/speech.test.ts`, `tests/refusals.test.ts`.

### 2026-12-24 - f9d9e8b
Typed questions can be 1,000 letters, and long ones work like a speech: the question is found and the rest drops. A faded example shows until the first letter and is never sent. Someone still typing keeps their turn, up to 3 minutes. The big screen has Small, Medium and Large words, every page shows soft shapes while it loads, and the app fits its window from phones to projectors.
Tested in real browsers on the development address, at 20 window sizes and 17 big screen shapes, with short, 180 letter and 1,000 letter questions, all three text sizes and the lights up and down.
What didn't work: a single question over about 550 letters gets too small for the back row at the normal size, though it still fits. The names on the screen used to end up bigger than a question that long, so now they shrink with it.
Commits: "Call the sample speaker a neighbor", "Show an example before anyone types, and take longer questions", "Ask for a name when someone new asks another", "Fit every window, and let people pick the text size", "Tidy the list of ignored files", "Smooth the sky in the town photos", "Show soft shapes while things load", "Keep names smaller than long questions".
Proof: `convex/floor.ts`, `convex/words.ts`, `src/parts/Speech.tsx`, `src/parts/Fields.tsx`, `src/parts/Bones.tsx`, `src/textSize.ts`, `src/look/app.css`, `src/look/stage.css`, `tests/what-now.test.ts`.

### 2026-12-24 - bc301da
The landing page is up. The app's own stage plays the sample speech on an outdoor movie screen in a town square, and four neighbors raise a hand as the count goes up. Each part of the page has its own address, and one switch turns the snowy look on and off.
Tested in real browsers on the development address at 21 window sizes, from a small phone to a 4K TV, plus keyboard only, less motion, the holiday switch after a reload, and every line compared with the design. The first screen is 314 to 340 KB on a phone and 347 to 418 KB on a computer, and it never contacts the backend.
What didn't work: a card shared a style name with the stage, so the final question shrank to tiny words until the card was renamed. On a TV a pale strip showed above the sky.
Commits: "Add the top of the landing page", "Play Louder on the outdoor screen", "Add the cards and the rooms", "Add the answers, tools and footer", "Add falling snow", "Add the icon and share picture".
Proof: `src/pages/Home.tsx`, `src/home/Square.tsx`, `src/home/Preview.tsx`, `src/home/Rooms.tsx`, `src/home/Snow.tsx`, `src/look/home.css`, `public/share.png`.

### 2026-12-24 - e1cffd0
Ten small fixes after a read through every screen. An old room the browser remembers no longer opens on an error, kept words come back with the cursor after the last letter, a long question opens with the picked line in view, and the big screen switches color at once so blue and white never mix into purple. On the landing page the menu stays solid, the footer's snow stays faint, and "For hosts" stops where the whole picture shows.
Tested each one in a real browser on the development address, with pictures taken in the middle of the color changes and a count of purple dots in them, which was zero.
What didn't work: the first version of the long list squashed two-line sentences. A picture showed it, the measurements didn't.
Commits: "Keep the menu solid and the footer easy to read", "Fix the small things on the app screens".
Proof: `src/parts/Fields.tsx`, `src/pages/AskPage.tsx`, `src/parts/Stage.tsx`, `src/look/look.css`, `src/look/home.css`.

### 2026-12-24 - 4d0ce08
People can start their own event now. They name it, paste the event page if there is one, fix the speakers' names it finds, and get a private host link to save. The page and the names can both be skipped.
The host link opens Run the room, with who's up, the line, Next, Clear the screen, Put it back and the names to fix. The key is saved in that browser and leaves the address bar. Lights down is the host's switch now, and it turns the room's big screen dark at once. Both pages are in the menu, where the line and the join code belong to the host's own event, and the front page has its two Start an event buttons.
The host can add a picture of the event, move it into place, change it and take it out. It takes the right half of the big screen beside the code, and the top of everyone's phone. The browser makes two small JPEGs the right way up, which also drops the location hidden in phone photos. Five a day from one browser. If the event page has a share picture, Louder fetches it and offers it too, so the host's browser never visits the other site. When an event is over its words, line and names still go after a day, and its name and picture stay a week more, so every link says it has ended.
Sentry now hears about crashes and a lost connection: the browser, the kind of problem and the page with the room code cut out. Error messages stay behind, because they can hold what someone typed.
Tested in a real browser on the development address: a blank and a too long name, a double tap, a reload at each step, and back and forward, which never made a second event. Then an event with three people typing and talking, with Next, Clear and Put it back at each moment, a double tap on Next that skipped nobody, and a 1,000 letter question on five screen sizes. Someone without the key gets no controls. With the big screen open in another window, it went dark 145 ms after the tap. Reading a page was tested with an answer Firecrawl gave earlier and with made-up ones for no names, a page that won't open, the daily limit and no answer at all. One live read of buildbreak.sh gave its 19 names and its share picture, for 5 credits. Pictures were tested with a big screen and a phone open: upright, sideways, wide and tiny ones, one too big, a text file named .jpg, a broken photo, Stop pressed halfway, the internet cut halfway, the sixth of the day, and someone without the key. An event was ended with every page open, with a picture and without one, and its links opened again after the clean-up and after a week. Every new screen was then checked at 20 sizes, from a 360 pixel phone both ways up to a 4K TV, and the big screen at six, for sideways scrolling, overlaps, small buttons and cut words. A crash with a name and a room code in its message was caught on the way out and held neither, then one test problem was sent and Sentry took it.
Commits: "Let anyone start an event", "Show the names from the event page", "Give the host next and clear buttons", "Let the host turn the lights down", "Add the host pages to the menu", "Link the landing page to new events", "Let hosts add a picture of their event", "Show the event's picture after it ends", "Offer the picture from the event page", "Fit the app to every screen", "Report crashes to Sentry".
Proof: `src/pages/NewEvent.tsx`, `src/pages/RunTheRoom.tsx`, `src/pages/PictureSteps.tsx`, `src/shrink.ts`, `convex/pictures.ts`, `src/parts/NowCard.tsx`, `src/parts/NameBoxes.tsx`, `src/parts/Lights.tsx`, `src/draft.ts`, `src/hosting.ts`, `convex/rooms.ts`, `tests/rooms.test.ts`, `tests/pictures.test.ts`, `convex/pagePicture.ts`, `tests/page-picture.test.ts`, `convex/crons.ts`, `src/lib/report.ts`, `tests/report.test.ts`.

### 2026-12-24 - a2cca7a
The event screens are easier on the host. A wide poster can shrink until all of it shows, names are saved on Enter and a moment after typing stops, and leaving "Add a picture?" keeps the picture that's there. A dark hall gets a dark loading screen, and a double tap on "Clear the screen" can't skip the next person.
Tested in a real browser with the picture from buildbreak.sh, on its saved copy: all of it shows and sits in the middle at every shape. Names came back after a reload, and every frame of a reload with the lights down was dark.
What didn't work: stopping a new picture halfway used to lose the old one too. Now the old one comes back.
Commits: "Take test pictures out", "Let hosts show their whole picture", "Save names sooner and keep dark rooms dark".
Proof: `src/parts/Scene.tsx`, `src/pages/PictureSteps.tsx`, `convex/pictures.ts`, `tests/pictures.test.ts`, `src/pages/RunTheRoom.tsx`, `src/lights.ts`, `src/parts/NowCard.tsx`.

### 2026-12-24 - cacd1d6
People can make Louder feel like theirs and find their way in. One Settings button, on computers and phones, holds the holiday look, the text size, help and the way home. It never opens by itself, and it closes the moment that person is called up. A first visit to the big screen gets three short cards beside it that follow the neighbor, and typing works the whole time without reading them. A phone that scans the code gets one card before the name. A host's first event starts with three things to do, and each one ticks itself off when it really happens. Hosts pick one of six color sets, and the big screen and every phone in the event change at once. People can pick their own set too, for their own screens only. Either one can be any color at all, and Louder works out the rest so the words always read.
Tested in a real browser on the development address, by mouse, touch and keyboard: a first visit, a second one, skipped, opened again from Settings, and called up in the middle of it. From the front page it's still one tap to start typing. The host's list was run from an empty room to the first Next, with a reload in the middle. A host switched through all six sets with a big screen and three phones open, and someone without the host key was refused. A phone kept its own colors in an event with different ones, and the event's big screen never took a person's. Every set was looked at on every stage, with two words and with 1,000 letters, lights up and down. Every new screen was checked at 21 sizes, from a small phone to 4K. Ten hard colors, from white to neon green, were measured on eight screens each: the words came out at 4.5 to 1 or better on all of them. A test does the same for 4,096 colors.
What isn't right yet: the first thing on the host's list only ticks when the big screen is opened in the same browser, and none of this has been on a real phone yet.
Commits: "Add settings", "Show first-time visitors how it works", "Show phones how to ask", "Help people start their first event", "Let hosts pick their event's colors", "Let people pick their own colors", "Let people use their own color".
Proof: `src/parts/Settings.tsx`, `src/textSize.ts`, `src/useGuide.ts`, `src/parts/Guide.tsx`, `src/pages/Phone.tsx`, `src/startGuide.ts`, `src/parts/StartGuide.tsx`, `convex/colors.ts`, `src/colors.ts`, `tests/colors.test.ts`.

### 2026-12-25 - 55eb9e5
On the front page, the part that says Louder never saves the sound of your voice is blue now, the same blue as the Try it button.
Tested in a real browser at six sizes, from a small phone to a computer, with the holiday look on and off and the menu bar over it.
What isn't right yet: on a phone, the floating Try it button is hard to pick out while it passes over this part, because both are the same blue.
Commit: "Make the voice section blue".
Proof: `src/look/home-parts.css`.

### 2026-12-25 - 9e1f132
Someone who joined one event from the app can switch to another. "Use a different code" sits under Raise my hand and goes back to the four letters. It's gone while they're in line, in their turn or looking at their own question, and it never shows on the page people get from scanning.
Tested in a real browser with two events: joining one, going back by keyboard, a reload, joining the other in its own colors, and every step of a turn in between. The page was checked at 22 sizes.
What didn't work: on a small phone with the keyboard up, two buttons covered the name box. Now the box and Raise my hand stay in view, upright and sideways.
Commit: "Let people switch events".
Proof: `src/pages/AskPage.tsx`, `src/look/app.css`.

### 2026-12-25 - 17ccc23
Two touches to picking your own color. The words sit in the middle of the card beside the color, and a button that can't be pressed yet has no dark outline, so it doesn't look ready before anything is typed.
Tested in a real browser on a computer and two phones, in Settings and in Run the room. The button was measured with nine colors, before and after typing: its words read at 8 to 1 or better.
What didn't work: without the outline, the waiting button nearly vanished on cream and white. It gets a soft gray fill there.
Commit: "Tidy the color picker".
Proof: `src/look/colors.css`, `src/look/look.css`, `src/colors.ts`, `tests/colors.test.ts`.

### 2026-12-25 - 66b4384
On Ask a question, the example sits inside the typing box again. One style meant for the label above the box was also changing the box itself.
Tested in a real browser at seven sizes, from a small phone to a computer, empty, with one line and with a 1,000 letter question. It matches the page people get from scanning.
Commit: "Keep the example inside the box".
Proof: `src/look/app.css`.

### 2026-12-25 - 01643ff
On phones, the Try it button that floats over the front page has a thin white outline, so it's easy to see while it passes over the blue section.
Tested in a real browser on two phone sizes, over the blue section and over the pale ones. The front page on a computer hasn't changed.
Commit: "Outline the floating button".
Proof: `src/look/home.css`.

### 2026-12-25 - eea14de
Eight test people used Louder start to finish and brought back 33 problems. This is the first of the fixes. The question finder now copes with how people really type. A long ramble with no full stops gets cut where the question starts, so "hi um sorry ive never done this before but when are they fixing the lights" goes up as "When are they fixing the lights". "I would like to know", "can someone tell me" and a question with no question mark all count, and "do you know what i mean?" doesn't. The host's third step now says to let them ask before pressing Next, and it only lights up once a question is on the screen, so nobody loses their turn.
Tested on the test people's own sentences plus the ones it already knew: 55 of 58 are right, and nothing it got right before broke. Six of them were sent through a real room on the development address. The host's list was run on a computer and a phone.
What didn't work: the first version took half a spoken sentence, like "is it", for a question. While someone's still talking, only a finished question counts.
What isn't right yet: it still misses three, like "Tell me what happens if it rains."
Commit: "Find the question in a ramble".
Proof: `convex/question.ts`, `tests/speeches.ts`, `tests/question.test.ts`, `src/parts/StartGuide.tsx`.

### 2026-12-25 - c2a601c
People can fix or take down their own question. "Edit" and "Take it down" show only to the person who asked, for as long as the question is up. Edit puts their words back in the box while the room keeps the old question, and the new one swaps in when they send it. The count starts over then, because people tapped for the old words. If the room moves on in the middle of a fix, the new words are kept for the next turn. Right after sending, the phone shows the words straight away.
Tested in a real browser on two phone sizes, on Ask a question and beside the big screen: a typo fixed, a fix called off, a reload in the middle, a question taken down, and the host moving on while someone was fixing theirs. A second phone never saw the buttons, and the backend says no to anyone else.
What didn't work: before this, the phone said "Here's what the room sees" over nothing for about 4 seconds.
Commit: "Let people fix or take down their question".
Proof: `convex/words.ts`, `src/useTurn.ts`, `src/parts/moment.tsx`, `tests/own.test.ts`.

### 2026-12-25 - 3aa7e8c
A double tap counts once. When a tap changes the screen, a second one that lands on the button that took its place is ignored for a second, so nobody leaves the line, skips a person or sends half a question by accident. It's one small file for the whole site, and it replaces the guard that only covered Next. A single tap goes through at once, and so does a tap anywhere else. People using the keyboard keep their place too: when the screen changes, they land on its main button, or on its title when there's a box to fill in.
Tested in a real browser on a phone and a computer, with double taps 120 to 800 milliseconds apart: raising a hand, leaving the line, taking over from a second tab, and pressing Next with one person left and with three. A whole turn was done by keyboard only, from a wrong code to the question on the screen.
What didn't work: the first version also ignored someone who tabbed and typed right after a tap. Pressing any other key now clears it.
Commit: "Count a double tap once and keep the keyboard's place".
Proof: `src/oneTap.ts`, `src/useKeyboardPlace.ts`.

### 2026-12-25 - d60cf8f
Asking a question no longer wipes a half-made event, because the two are saved under different names now. And for someone in an event or running one, Big screen in the menu opens that event's own screen in a new tab, so their page and its code stay where they were. Without an event it still opens the sample.
Tested in a real browser on a phone and a computer, as someone asking, as a host and with no event, and with an event left half made while a question went up.
Commit: "Keep a half-made event and open the right big screen".
Proof: `src/draft.ts`, `src/pages/InApp.tsx`, `src/parts/Sidebar.tsx`.

### 2026-12-25 - 94ac1ab
Joining and being called are kinder now. The code stays on the big screen while people ask, small, at the end of the top line, so latecomers can still join. New codes never have a B in them, because it looks like an 8, and an 8 typed by mistake is read as a B, so codes from before keep working. Someone who's called up gets 20 seconds in place of 10, and "Not now" lets the next person go. After that they're out of the line until they raise their hand again.
Tested in a real browser at seven screen sizes, from a small phone to a projector and a screen that stands up, with a short question and one of nearly 1,000 letters. The code never touched the words or the name. "Not now" was tested on two phones and a computer with someone waiting.
Commit: "Keep the code in view and let people say not now".
Proof: `src/parts/Stage.tsx`, `src/look/stage.css`, `convex/rooms.ts`, `convex/floor.ts`, `tests/rooms.test.ts`.

### 2026-12-25 - 4ac596f
The room, the phone and the host all see the right thing in the odd cases. A question in Arabic reads right to left, in the right order, and a name in another direction doesn't move the words around it. Hidden characters that flip text are dropped. When a host clears the screen while someone types, their phone says so at once and keeps their words. A place in line no longer counts the person who's already talking, so "You're next" and the big number agree. A very long question or event name can't push Next off the host's screen, and a 60 letter word wraps on a phone.
Tested in a real browser on phones and computers with an Arabic name and question, a name with a hidden character in it, a screen cleared, put back and cleared again in the middle of typing, a nearly 1,000 letter question under a three line event name at six sizes, and a line of three.
Commit: "Fix right to left questions, places in line and long names".
Proof: `src/parts/Speech.tsx`, `src/whatNow.ts`, `convex/rooms.ts`, `src/look/host.css`, `tests/own.test.ts`.

### 2026-12-25 - c0b9098
The sample plays in step when it's open in two windows, because they share the moment it started. When someone types in one window, the big screen in the other shows the typing dots and no example. The list of color names moved to a file with no backend code in it, so the browser's console is clean.
Tested in a real browser: the words in two windows matched eight times out of eight over 15 seconds, and the console had nothing in it on the front page and all four pages of the app.
Commit: "Keep two sample windows in step".
Proof: `src/useSample.ts`, `convex/colorSets.ts`, `src/pages/BigScreenPage.tsx`.

### 2026-12-25 - 2e15871
Pictures look right in three more places. The town no longer has a strip missing from its top left corner. People who type an event's code see the event's picture when they're asked for a name, the same as people who scan. And "That's your big screen" shows the real screen, small, in the event's colors, even when the host picked other colors for themselves. The host's list also counts places the way phones do now.
Tested in a real browser on a phone and a computer, with an event in evergreen and a host in cherry.
What we got wrong: the missing strip looked like a bad photo. It was the blank patch that keeps text from showing behind the buttons, sitting on top of the picture.
Commit: "Show the event's picture and colors where they belong".
Proof: `src/pages/PictureSteps.tsx`, `src/pages/AskPage.tsx`, `src/look/app.css`.

### 2026-12-25 - 24ed2e0
Louder is easier to read, hear and get around. Text size now grows the phone page and the whole app too. The keyboard's ring shows in full on the menu and around the question box. When time runs out, the phone says so and says the words are saved. Someone who loses the Wi-Fi while typing is told right there, with their words still in the box. And a screen reader hears the clock at 30 and 10 seconds, not every second.
Tested in a real browser at Large and Small from 320 to 1440 wide, nine screens at each size, with nothing cut or sticking out. The clock was checked by recording everything the host's page would read out during a whole turn.
What didn't work: at Large on a small phone, the host's "Lights down" button went off the edge, so those two buttons wrap now.
Commit: "Make everything easier to read and hear".
Proof: `src/textSize.ts`, `src/parts/Clock.tsx`, `src/pages/Phone.tsx`, `src/look/look.css`.

### 2026-12-25 - 0bcc293
The front page only says what's true today. The lines about raising your voice and about mic trouble are off until talking works, and the box for speakers' names says "For talking, coming soon". "Got a code?" sits under Try it in the first screen and leads straight to the four letters. "I'm done" and "Type it instead" in the preview open the sample. The host's link step says an event lasts a day. The join code on the big screen is a quarter smaller too. The first entry in this log named a test that's gone, so it points at the tests we have.
Tested in a real browser at seven sizes from 320 to 1920 wide. Then every earlier check ran again: settings, guides, colors, the sample, small phones, keyboard, typing boxes and each fix from today. Nothing new broke.
Commit: "Only promise what works today".
Proof: `src/homeWords.ts`, `src/pages/Home.tsx`, `src/home/Preview.tsx`, `src/words.ts`.
