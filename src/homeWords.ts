// Every line on the front page that isn't also in the app.
export const HOME = {
  skip: "Skip to the page",
  menu: {
    micToScreen: "Mic to screen",
    hosts: "For hosts",
    answers: "Short answers",
    source: "Source",
  },
  small: "No app, no login, and it works on one computer.",

  /** The small app on the outdoor screen. */
  preview: {
    title: "Preview of Louder",
    code: "MAPL",
    inLine: [
      { name: "A neighbor", says: "talking" },
      { name: "Marcus", says: "next" },
      { name: "Priya", says: "3rd" },
    ],
    room: "Run the room",
    roomShort: "Room",
    event: "New event",
    eventShort: "New",
    video: "Demo video",
    videoShort: "Demo",
    asking: "A neighbor is asking",
    next: "Next",
    clear: "Clear the screen",
    typeInstead: "Type it instead",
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
    see: { title: "See Louder in under two minutes", line: "The demo video plays here." },
  },

  ramble: {
    title: "Most of it isn’t the question",
    speech:
      "Hi, so, my son’s in third grade, he loves it here, and last year we had the whole thing with the pizza, which was great by the way, everybody ate the pizza.",
    question: "Can my son bring his own lunch on field day?",
    photo:
      "A man in a blue sweater tells a long story into his phone while his neighbors wait, smiling.",
    caption:
      "You know this person. Sometimes you are this person. Louder waits, listens, and leaves one line on the wall that everyone can read.",
  },

  cards: {
    title: "From row 12 to the big screen",
    raise: {
      title: "Raise your hand",
      line: "Scan the code on the wall. Your phone tells you when you’re up, so nobody has to run a mic to row 12.",
      rows: [
        { name: "A neighbor", says: "talking" },
        { name: "You", says: "next" },
        { name: "Marcus", says: "3rd in line" },
      ],
    },
    louder: {
      title: "Say it louder, it lands bigger",
      line: "Everyone reads along while you talk. Raise your voice and that word swells across the screen.",
      speech: [
        "Every year we talk about the parking lot. It’s ",
        "huge",
        " and it’s always empty.",
      ],
    },
    time: {
      title: "Take your time, up to a point",
      line: "You get 30 seconds. If there’s no question halfway through, the screen gives you a friendly push.",
      left: "15 seconds left",
    },
    stays: {
      title: "Your question stays",
      line: "The rest falls away. It’s the exact sentence you said, and anyone who was wondering the same thing can tap to say so.",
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
        alt: "A town hall meeting. A woman stands and speaks into her phone.",
      },
      {
        photo: "pta",
        name: "PTA night",
        question: "Who’s bringing the folding tables?",
        screen: [30.27, 16.65, 40.5, 36.99],
        alt: "Parents in a school library. A father stands and speaks into his phone.",
      },
      {
        photo: "work",
        name: "Company all-hands",
        question: "Are we still hiring in the spring?",
        screen: [27.53, 10.87, 45.38, 42.67],
        alt: "Coworkers on wide steps in an office. One stands and speaks into her phone.",
      },
      {
        photo: "meet",
        name: "Meetup",
        question: "What would you build first if you started over?",
        screen: [29.15, 10.08, 41.61, 36.3],
        alt: "A packed evening meetup lit by the screen. A man speaks into his phone.",
      },
      {
        photo: "class",
        name: "Classroom",
        question: "Will this be on the final?",
        screen: [28.17, 9.45, 44.14, 42.6],
        alt: "A college classroom. A student stands and speaks into her phone.",
      },
    ],
  },

  hosts: {
    title: "You keep the room moving",
    lines: [
      "Paste your event page and Louder learns how to spell your speakers’ names.",
      "One person talks at a time, for up to 30 seconds. Move on or clear the screen with one tap.",
    ],
    photo: "A host in a green blazer stands beside her audience with a phone in her hands.",
    fixed: [
      ["Shivon", "Siobhan Reyes"],
      ["Win", "Xavier Nguyen"],
    ],
  },

  voice: {
    title: "Louder never saves the sound of your voice",
    lines: [
      "It goes to AssemblyAI, which turns it into text, and that’s it.",
      "The words from an event are deleted after a day. Words from the sample go after an hour.",
    ],
  },

  answers: {
    title: "Short answers",
    list: [
      ["Does everyone need an app?", "No. It opens in the phone’s browser."],
      [
        "What if I can’t or don’t want to talk?",
        "Type your question. It lands on the screen the same way.",
      ],
      [
        "Does Louder rewrite my question?",
        "No. It keeps the sentence you said and trims a “so” or an “um” from the front.",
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
    assemblyai: "Turns your voice into words while you’re still talking.",
    convex: "Keeps every phone and screen in step, and picks who’s up.",
    firecrawl: "Reads your event page, so names come out right.",
    sentry: "Tells us when somebody’s mic acts up, never what they said.",
  },

  foot: {
    title: "Got a question?",
    about: "Louder puts the question on the big screen, in your own words.",
    madeBy: "Made by MystiqueMide.",
    product: "Product",
    help: "Help",
    yourVoice: "Your voice",
    code: "Code on GitHub",
    log: "Build log",
    license: "License",
    copyright: "Copyright © 2026 Louder",
    backToTop: "Back to top",
    photo: "The name Louder in huge glowing letters, lying in a field at night.",
  },
};
