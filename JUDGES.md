# For judges

Thank you for looking at Louder. This takes about a minute, on one computer, with no login.

1. Open Louder and press **Try it**. A sample town hall plays on the big screen. Watch the neighbor's story fall away until one question is left.
2. Press **Type it**. Type a few sentences with a question somewhere in them.
3. Press **Put it on the screen**. The room sees everything you typed for a moment, then only your question stays.

## Worth trying to break

- Type a few sentences with no question at all. Louder says so and lets you pick a line yourself.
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
| What gets deleted, and when? | [crons.ts](convex/crons.ts) |

You type your question for now. Asking out loud is the next piece, and it isn't in the app yet.

What we built and when is in the [build log](hackathon.md).
