// Every line on the front page that isn't also in the app.
import { say } from "./canTalk";
import { WORDS } from "./words";

export const HOME = {
  skip: "Skip to the page",
  menu: {
    micToScreen: say("Mic to screen", "Phone to screen"),
    hosts: "For hosts",
    answers: "Short answers",
  },
  gotACode: "Got a code?",
  small: say(
    "No app, no login, and it works on one computer.",
    "You can type today. Talking is on its way.",
  ),

  /** The small app on the outdoor screen. */
  preview: {
    title: "Preview of Louder",
    code: "MAPL",
    inLine: [
      { name: "A neighbor", says: WORDS.app.talking },
      { name: "Marcus", says: "next" },
      { name: "Priya", says: "3rd" },
    ],
    room: "Run the room",
    roomShort: "Room",
    event: "New event",
    eventShort: "New",
    asking: "A neighbor is asking",
    next: "Next",
    clear: "Clear the screen",
    yourTurn: say(
      { ...WORDS.phone.listening, buttons: [WORDS.buttons.imDone, "Type it instead"] },
      {
        title: WORDS.phone.up,
        line: "Type your question and put it on the screen.",
        buttons: [WORDS.buttons.typeIt, WORDS.buttons.notNow],
      },
    ),
    waiting: [
      { name: "Marcus", says: "next" },
      { name: "Priya", says: "3rd in line" },
      { name: "Jo", says: "4th in line" },
    ],
    found: "We found 6 names",
    fix: "Fix any that look wrong.",
    eventPage: "Your event page goes here",
    names: [
      "Siobhan Reyes",
      "Xavier Nguyen",
      "Nora Whitlock",
      "Marcus Bell",
      "Priya Raman",
      "Jo Castellano",
    ],
    create: "Create event",
  },

  ramble: {
    title: "Most of it isn’t the question",
    speech:
      "Hi, so, my son’s in third grade, he loves it here, and last year we had the whole thing with the pizza, which was great by the way, everybody ate the pizza.",
    question: "Can my son bring his own lunch on field day?",
    photo: say(
      "A man in a blue sweater tells a long story into his phone while his neighbors wait, smiling.",
      "A man in a blue sweater holds up his phone and waves his other hand while his neighbors look on, smiling.",
    ),
    caption: say(
      "You know this person. Sometimes you are this person. Louder waits, listens, and leaves one line on the wall that everyone can read.",
      "You know this person. Sometimes you are this person. Louder lets you get it all out, then leaves one line on the wall that everyone can read.",
    ),
  },

  cards: {
    title: "From row 12 to the big screen",
    raise: {
      title: "Raise your hand",
      line: say(
        "Scan the code on the wall. Your phone tells you when you’re up, so nobody has to run a mic to row 12.",
        "Scan the code on the wall. Your phone tells you when you’re up, even if you’re in row 12.",
      ),
      rows: [
        { name: "A neighbor", says: WORDS.app.talking },
        { name: "You", says: "next" },
        { name: "Marcus", says: "3rd in line" },
      ],
    },
    louder: {
      title: "It lands big",
      line: "Everyone can read along, even from the back row.",
      speech: "Every year we talk about the parking lot. It’s huge and it’s always empty.",
    },
    time: {
      title: "Take your time, up to a point",
      ...say(
        {
          line: "You get 30 seconds. If there’s no question halfway through, the screen gives you a friendly push.",
          push: WORDS.stage.nudge,
          left: WORDS.phone.secondsLeft(15),
        },
        {
          line: "Your minute starts with your first letter. Still typing when it runs out? You get a little more.",
          push: WORDS.phone.typing,
          left: WORDS.phone.secondsLeft(30),
        },
      ),
    },
    stays: {
      title: "Your question stays",
      line: say(
        "The rest falls away. It’s the exact sentence you said, and anyone who was wondering the same thing can tap to say so.",
        "The rest falls away. It’s the exact sentence you typed, and anyone who was wondering the same thing can tap to say so.",
      ),
      question: "Why don’t we let the farmers market use it?",
    },
  },

  rooms: {
    title: "Made for rooms where people ask things",
    /** `screen` is the blank screen in the photo: left, top, width and height, in percent. */
    list: [
      {
        photo: "town",
        name: "Town hall",
        question: "When does the bridge open again?",
        screen: [39.5, 9.84, 41.65, 41.09],
        alt: say(
          "A town hall meeting. A woman stands and speaks into her phone.",
          "A town hall meeting. A woman stands in the crowd, holding up her phone.",
        ),
      },
      {
        photo: "pta",
        name: "PTA night",
        question: "Who’s bringing the folding tables?",
        screen: [30.27, 16.65, 40.5, 36.99],
        alt: say(
          "Parents in a school library. A father stands and speaks into his phone.",
          "Parents in a school library. A father stands by the screen, holding up his phone.",
        ),
      },
      {
        photo: "work",
        name: "Company all-hands",
        question: "Are we still hiring in the spring?",
        screen: [27.53, 10.87, 45.38, 42.67],
        alt: say(
          "Coworkers on wide steps in an office. One stands and speaks into her phone.",
          "Coworkers on wide steps in an office. One stands at the front with her phone in her hand, smiling.",
        ),
      },
      {
        photo: "meet",
        name: "Meetup",
        question: "What would you build first if you started over?",
        screen: [29.15, 10.08, 41.61, 36.3],
        alt: say(
          "A packed evening meetup lit by the screen. A man speaks into his phone.",
          "A packed evening meetup lit by the screen. A man stands at the front with his phone in his hand.",
        ),
      },
      {
        photo: "class",
        name: "Classroom",
        question: "Will this be on the final?",
        screen: [28.17, 9.45, 44.14, 42.6],
        alt: say(
          "A college classroom. A student stands and speaks into her phone.",
          "A college classroom. A student stands, holding her phone up near her face.",
        ),
      },
    ],
  },

  hosts: {
    title: "You keep the room moving",
    lines: say(
      [
        "Paste your event page and Louder learns how to spell your speakers’ names.",
        "One person talks at a time, for up to 30 seconds. Move on or clear the screen with one tap.",
      ],
      [
        "Paste your event page and Louder looks for your speakers’ names and a picture.",
        "One person asks at a time. Move on or clear the screen with one tap.",
      ],
    ),
    photo: "A host in a green blazer stands beside her audience with a phone in her hands.",
    fixed: [
      ["Shivon", "Siobhan Reyes"],
      ["Win", "Xavier Nguyen"],
    ],
  },

  voice: say(
    {
      title: "What happens to your voice",
      lines: [
        "Your voice goes to AssemblyAI, which turns it into text and may use the sound to improve its service. Louder never saves the sound.",
        "Louder deletes the words from an event after a day, and words from the sample after an hour. The host’s own browser keeps the questions, without names, until the host deletes them.",
      ],
    },
    {
      title: "What happens to your words",
      lines: [
        "Louder deletes the words from an event after a day, and words from the sample after an hour. The host’s own browser keeps the questions, without names, until the host deletes them.",
      ],
    },
  ),

  answers: {
    title: "Short answers",
    list: [
      ["Does everyone need an app?", "No. It opens in the phone’s browser."],
      say(
        [
          "What if I can’t or don’t want to talk?",
          "Type your question. It lands on the screen the same way.",
        ],
        [
          "Do I have to talk in front of everyone?",
          "No. You type your question on your phone and it lands on the big screen.",
        ],
      ),
      [
        "Does Louder rewrite my question?",
        say(
          "No. It keeps the sentence you said and trims a “so” or an “um” from the front.",
          "No. It keeps the sentence you typed and trims a “so” or an “um” from the front.",
        ),
      ],
      [
        "What if it keeps the wrong sentence?",
        "Tap the right one on your phone and the screen changes.",
      ],
      ["Which languages?", "English for now."],
      ["What does it cost?", "Nothing right now."],
    ],
  },

  tools: {
    title: "Built on four tools that each do one job",
    assemblyai: say(
      "Turns your voice into words while you’re still talking.",
      "Will turn your voice into words while you’re still talking. Coming next.",
    ),
    convex: "Keeps every phone and screen in step, and picks who’s up.",
    firecrawl: say(
      "Reads your event page, so names come out right.",
      "Reads your event page and finds your speakers’ names.",
    ),
    sentry: say(
      "Tells us when something breaks, never what anyone said.",
      "Tells us when something breaks, never what anyone typed.",
    ),
  },

  foot: {
    title: "Got a question?",
    about: "Louder puts the question on the big screen, in your own words.",
    product: "Product",
    help: "Help",
    yourVoice: say("Your voice", "Your words"),
    copyright: "Copyright © 2026 Louder",
    backToTop: "Back to top",
    photo: "The name Louder in huge glowing letters, lying in a field at night.",
  },
};
