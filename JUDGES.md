# For judges

Thank you for looking at Louder. This takes about a minute, on one computer, with no login.

1. [Open Louder](https://determined-tapir-251.convex.site) and press **Try it**. A sample town hall plays on the big screen. Watch the neighbor's story fall away until one question is left.
2. Press **Start talking** and tell it a story with a question somewhere in it.
3. Press **I'm done**. Only your question should be left.

No mic handy? **Type it instead** shows you the same thing.

## Worth trying to break

- Talk for 15 seconds without asking anything, then stop. Louder asks if there's a question in there, then lets you pick a line yourself.
- Block your mic. You get the steps for your own browser, and you can still type.
- Ask two questions. It keeps the last one, and you can tap the other.
- Type it all in one breath, with no punctuation. Something like "hi um sorry ive never done this before but when are they fixing the lights".
- Scan the code with your phone and raise a hand while your computer has the turn. Only one of you gets the screen, and the other keeps a place in line.
- Make your own with **New event**, open **Run the room** and pick a color. The big screen and every phone in that event change together.

## If you're reading the code

| Question | File |
| --- | --- |
| How does only one person get the turn, even when two tap at once? | [floor.ts](convex/floor.ts), [line.ts](convex/line.ts) |
| How does it find the question without an AI model? | [question.ts](shared/question.ts), with its [58 test questions](tests/speeches.ts) |
| How does a public site with no login stay within its free limits? | [limits.ts](convex/limits.ts) |
| How is the mic kept safe on a public site? | [mic.ts](convex/mic.ts) |
| What gets deleted, and when? Words and names go after a day. The host's own browser keeps the questions, without names, until the host deletes them. | [crons.ts](convex/crons.ts), [myEvents.ts](src/myEvents.ts) |

The mic has a daily limit for each browser and one for the whole site. If you hit either, typing still works.

What we built and when is in the [build log](hackathon.md).
