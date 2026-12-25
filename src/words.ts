// Every line people read. Change it here and it changes everywhere.
import { say } from "./canTalk.ts";

/** 1st, 2nd, 3rd, 11th, 21st. */
export function nth(place: number) {
  const teen = place % 100 > 10 && place % 100 < 14;
  const ending = teen ? "th" : (["th", "st", "nd", "rd"][place % 10] ?? "th");
  return `${place}${ending}`;
}

/** Keeps a name in its own direction, so one in Arabic doesn't move the words around it. */
const own = (name: string) => `\u2068${name}\u2069`;

export const WORDS = {
  louder: "Louder",
  pageTitle: say(
    "Louder: ask out loud, and the whole room reads your question",
    "Louder: the whole room reads your question",
  ),
  headline: say(
    "Ask out loud. The whole room reads your question.",
    "Type your question. The whole room reads it.",
  ),
  underHeadline: say(
    "Talk into your phone the way you normally would. Louder keeps your question on the big screen and lets the rest go.",
    "Type it the way you’d say it. Louder puts your words on the big screen, then drops everything except the question.",
  ),
  holiday: "Holiday look",
  settings: {
    title: "Settings",
    close: "Close settings",
    help: "Help",
    howItWorks: "Show me how it works",
  },

  colors: {
    title: "Colors",
    justYou: "Just for you, on this device.",
    backToBlue: "Back to Louder blue",
    event: "Event colors",
    shown: "These show on the big screen and everyone’s phone.",
    choose: "Color sets",
    own: "Your color",
    pickOwn: "Pick your own",
    pickOwnColor: "Pick your own color",
    easy: "We’ll keep the words easy to read on it.",
    white: "The words on it are white, so they’re easy to read.",
    dark: "The words on it went dark, so they’re easy to read.",
    sets: {
      louder: "Louder blue",
      evergreen: "Evergreen",
      cherry: "Cherry",
      sunflower: "Sunflower",
      ocean: "Ocean",
      ink: "Black and white",
    },
  },

  guide: {
    cards: [
      {
        title: "See how it works",
        line: say(
          "A neighbor is asking a question. Their words land on the big screen as they say them.",
          "A neighbor is asking a question. Their words are landing on the big screen.",
        ),
      },
      {
        title: "Only the question stays",
        line: "The rest falls away, so the whole room can read what they asked.",
      },
      {
        title: "Now you",
        line: say(
          "Say yours out loud or type it. You get 30 seconds.",
          "Type yours and put it on the screen.",
        ),
      },
    ],
    step: (card: number) => `Step ${card} of 3`,
    phone: {
      title: "Got a question?",
      line: "Here’s how it goes.",
      steps: [
        { title: "Raise your hand.", line: "You keep your place in line." },
        { title: "Wait for your name.", line: "Your phone tells you when you’re up." },
        say(
          { title: "Talk.", line: "Everyone reads along while you speak." },
          { title: "Type it.", line: "It lands on the big screen." },
        ),
      ],
      gotIt: "Got it",
    },
    host: {
      title: "Three things and you’re running",
      steps: [
        {
          title: "Put the code on the big screen",
          line: "People scan it to join. Nobody needs an account.",
        },
        {
          title: "Wait for a hand to go up",
          line: "You’ll see their name in the line, right here.",
        },
        {
          title: "Let them ask, then press Next",
          line: "The first person’s called for you. Next calls whoever’s after them.",
        },
      ],
      skip: "Skip this",
    },
  },
  codeToScan: "Code to scan",
  you: "You",

  /** The sample speech. The last sentence is the one that stays. */
  neighbor: {
    name: "A neighbor",
    ramble:
      "So, I’ve lived on Maple Street for twenty-two years. My kids learned to ride bikes out there. I love a street fair, I ran the chili booth.",
    question: "If Main Street is closed on Saturdays, where are people going to park?",
  },

  stage: {
    gotAQuestion: "Got a question?",
    scan: "Scan this. Or go to",
    andType: "and type",
    upNext: (name: string) => `${own(name)}’s up next`,
    asking: (name: string) => `${own(name)} is asking`,
    youreAsking: "You’re asking",
    typing: (name: string) => `${own(name)} is typing`,
    youreTyping: "You’re typing",
    example: "Example",
    nudge: "Is there a question in there?",
    thanks: (name: string) => `Thanks, ${own(name)}`,
    /** On their own screen, where a name would sound like somebody else. */
    thanksYou: "Thanks",
    same: (people: number) =>
      people === 1
        ? "1 person has the same question"
        : `${people >= 500 ? "500+" : people} people have the same question`,
    sample: "Sample event",
    lost: { title: "Reconnecting", line: "This screen will catch up on its own." },
    ended: {
      title: "That’s a wrap",
      line: "This event has ended. Louder deletes its words.",
    },
    lightsDown: "Lights down",
    lightsUp: "Lights up",
    fullScreen: "Full screen",
    textSize: "Text size",
    sizes: { small: "Small", medium: "Medium", large: "Large" },
  },

  phone: {
    joined: {
      title: "You’re in",
      line: "What should the screen call you?",
    },
    yourName: "Your name",
    exampleName: "Your first name",
    noName: "Your name is optional. Leave it blank and you’ll show up as “Someone in the room”.",
    // Where there's no name box.
    noNameNeeded: "No name needed. The room sees “Someone in the room”.",
    longName: "Keep it under 20 letters so it fits the screen.",
    inLine: (place: number) => ({
      title: `You’re ${nth(place)} in line`,
      line: "Keep this page open. We’ll tell you when you’re up.",
    }),
    next: { title: "You’re next", line: "Get your question ready." },
    back: "Welcome back",
    up: "You’re up!",
    tapToStart: "Tap to start.",
    seconds: (left: number) => (left === 1 ? "1 second" : `${left} seconds`),
    secondsLeft: (left: number) =>
      left === 1 ? "1 second left" : `${left} seconds left`,
    typing: "Type your question",
    clockWaits: "Your minute starts when you type.",
    yourQuestion: "Your question",
    /** Faded, until the first letter. It's only ever drawn, never sent. */
    ghost:
      "Hi, my name is Sam. I live on Oak Street, and I’d like to know when the bridge opens again.",
    example:
      "Example: “Hi, my name is Sam. I live on Oak Street, and I’d like to know when the bridge opens again.”",
    lettersLeft: (left: number) => (left === 1 ? "1 letter left" : `${left} letters left`),
    longQuestion: "Keep it under 1,000 letters so it fits the screen.",
    ready: { title: "Ready when you are", line: "Your browser will ask to use your mic. Tap Allow." },
    listening: { title: "Go ahead, we’re listening", line: "The room can see your words." },
    /** Where their words go, until the first one. */
    sayIt: "Say it the way you’d say it to a friend.",
    micHelp: {
      title: "Let’s turn your mic on",
      yourBrowser: "Your browser",
      stillOff: "Still off?",
    },
    check: {
      title: "Say anything",
      onlyPhone: "Only your phone hears this. It won’t go on the big screen.",
      onlyDevice: "Only your device hears this. It won’t go on the big screen.",
      heard: { title: "We can hear you", line: "Your mic’s ready. You’re all set." },
      page: "Check your mic",
      still: (place: number) => (place === 1 ? "You’re still next." : `You’re still ${nth(place)} in line.`),
      canType: "You can always type instead.",
      closeOther: "Close your call or recorder, then try again.",
    },
    /** When the mic won't work. Typing is always one of the buttons. */
    noMic: {
      blocked: { title: "Your mic’s turned off", line: "Type it now, or turn it on and try again." },
      left: { title: "You left the app, so we turned your mic off", line: "Your words are still here." },
      none: {
        title: "We can’t find a mic here",
        line: "Type your question instead.",
        scan: "Scan the code to use your phone, or type your question.",
      },
      inUse: { title: "Another app is using your mic", line: "Type it now, or close your call or recorder and try again." },
      insideApp: {
        title: "This window can’t use your mic",
        line: "Open the page in Safari or Chrome, or type your question here.",
      },
      oldBrowser: {
        title: "This browser can’t use the mic",
        line: "Type your question, or open the page in a newer browser.",
      },
      nothingHeard: {
        title: "We didn’t catch anything",
        line: "Your mic might be muted. Give it another go or type it.",
      },
      busy: {
        title: "The mic needs a short break",
        line: (seconds: number) =>
          `Your turn in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
        // The mic won't be free before their turn runs out.
        tooLong: "Typing still works.",
      },
      twoGoes: {
        title: "Let’s type this one",
        line: "The mic had two goes and couldn’t hear you. Type your question and it lands the same way.",
      },
      doneToday: {
        // True for one person who used theirs up, and for the whole site.
        title: "You’re out of mic time for today",
        line: (time: string) => `Typing still works. The mic is back at ${time}.`,
      },
      noAnswer: {
        title: "We can’t hear anyone right now",
        line: "This one’s on us. Typing still works.",
      },
      offline: {
        title: "You’re offline for a moment",
        line: "Keep this page open. We’ve kept what you said so far.",
      },
    },
    onScreen: "On the screen now",
    roomSees: "Here’s what the room sees",
    allOfIt: "All of it, just for a moment.",
    keptOne: "We kept one line",
    kept: "The room sees this",
    editing: { title: "Fix your question", line: "The room keeps the old one until you send this." },
    off: {
      title: "Your question left the screen",
      line: "Your new words are saved. Raise your hand to ask again.",
    },
    down: { title: "It’s off the screen", line: "You can raise your hand again." },
    wrongLine: "The rest is off the screen. Wrong line? Tap the right one.",
    noQuestion: {
      title: "No question in that one",
      line: "Tap a line to leave it on the screen, or let the next person go.",
    },
    along: "Read along",
    same: { title: "Same question?", line: "Tap and the screen counts you in." },
    counted: "You’re counted in",
    keptSpot: "Still have your own? You’ve kept your spot.",
    missed: {
      title: "Time’s up",
      line: "Raise your hand and you’re back in line.",
      saved: "Your words are saved. Raise your hand and you’re back in line.",
    },
    skipped: {
      title: "The host moved to the next person",
      line: "You can raise your hand again.",
    },
    cleared: {
      title: "The host cleared the screen",
      line: "You can raise your hand again.",
      saved: "Your words are saved. You can raise your hand again.",
    },
    elsewhere: {
      title: "You’re already in line",
      line: "It’s open in another tab in this browser.",
    },
    manyHands: {
      title: "Lots of hands just went up",
      line: "Give it a moment and try again. We’ve kept your name.",
    },
    lineFull: {
      title: "The line’s full right now",
      line: "Give it a minute and try again. Spots open up as people ask.",
    },
    ended: {
      title: "This event has ended",
      line: "Louder deletes the words from it. You can still try Louder on your own.",
    },
  },

  app: {
    bigScreen: "Big screen",
    screen: "Screen",
    askAQuestion: "Ask a question",
    ask: "Ask",
    room: "Room",
    newEvent: "New event",
    new: "New",
    backToHome: "Back to home",
    hideSidebar: "Hide the sidebar",
    showSidebar: "Show the sidebar",
    home: "Home",
    inLine: "In line",
    nobodyYet: "Nobody yet",
    joinWith: "Join with",
    nowYouTry: {
      title: "Now you try",
      line: say(
        "Talk the way you normally would.",
        "Type your question and it lands the same way.",
      ),
    },
    scan: "Or scan this and use your phone.",
    talking: say("talking", "asking"),
    upNow: "up now",
    done: "done",
    next: "next",
    placeInLine: (place: number) => `${nth(place)} in line`,
    join: "Join an event",
    fourLetters: "The four letters on the big screen",
    exampleCode: "Example: MAPL",
    whatName: "What should the screen call you?",
    // Too many sample rooms, from this browser and on the whole site.
    lotOfTries: {
      title: "That’s a lot of tries",
      line: (minutes: number) =>
        `You can start again in ${minutes === 1 ? "1 minute" : `${minutes} minutes`}.`,
    },
    busy: {
      title: "Louder’s busy right now",
      line: (seconds: number) =>
        `Try again in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    },
  },

  newEvent: {
    whatName: "What’s your event called?",
    eventName: "Event name",
    exampleName: "Maple Street town hall",
    noName: "Give it a name so people know they’re in the right place.",
    longName: "Keep it under 80 letters.",
    lotOfEvents: {
      title: "That’s a lot of events",
      line: "Give it an hour, or go back to one you’ve made.",
    },
    page: {
      title: "Got an event page?",
      line: say(
        "Paste the link and we’ll learn how to spell the speakers’ names.",
        "Paste the link and we’ll look for the speakers’ names and a picture.",
      ),
    },
    pageLink: "Event page link",
    pasteHere: "Paste the link here",
    notAnAddress: "Copy the whole address from the top of your browser and paste it here.",
    reading: { title: "Reading the page", line: "This can take a few seconds." },
    found: (names: number) => ({
      title: `We found ${names === 1 ? "1 name" : `${names} names`}`,
      line: "Fix any that look wrong.",
    }),
    noNames: { title: "No names on that page", line: "Type them in, or skip this." },
    wontOpen: {
      title: "We couldn’t open that page",
      line: "Some sites keep visitors out. Type the names in, or skip this.",
    },
    dailyLimit: {
      title: "We can’t read more pages today",
      line: "Typing the names in works just as well.",
    },
    addName: "Add a name",
    nameNumber: (number: number) => `Name ${number}`,
    ready: {
      title: "Your event is ready",
      line: "Save this host link. It brings you back to these controls on any device. Your event lasts a day.",
    },
  },

  events: {
    title: "Your events",
    open: "Open",
    past: "Past",
    openNow: (code: string) => `Open now, code ${code}`,
    closes: (day: string, time: string) => `Closes ${day} at ${time}`,
    today: "today",
    tomorrow: "tomorrow",
    /** Friday, December 18, with the year once it's an old one. */
    date: (at: number) =>
      new Date(at).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: new Date(at).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
      }),
    questions: (count: number) =>
      count === 0 ? "No questions" : count === 1 ? "1 question" : `${count} questions`,
    deleteOne: (title: string) => `Delete ${title}`,
    sureDelete: (title: string) =>
      `Delete ${title}? Its questions go too, and you can’t get them back.`,
    sureEnd: (title: string) =>
      `End ${title}? Phones and the big screen will say it’s over. Its questions stay here.`,
    deleted: "Deleted",
    ended: "Event ended",
    noCopy: "Your browser didn’t allow the copy",
    onlyHere:
      "Only this browser remembers them. We don’t save anyone’s name here, and Louder deletes its own copy after a day.",
  },

  picture: {
    add: {
      title: "Add a picture?",
      line: say(
        "It sits next to the code on the big screen when nobody’s talking, and it’s on everyone’s phone.",
        "It sits next to the code on the big screen when nobody’s asking, and it’s on everyone’s phone.",
      ),
    },
    kinds: "JPG, PNG or WebP, up to 15 MB",
    place: {
      title: "Move it into place",
      line: "Drag the picture. Keep the important part near the middle.",
    },
    yours: "Your picture. Drag it, or use the arrow keys.",
    closer: "Closer",
    bigScreen: "Big screen",
    square: "Square projector",
    phone: "Phone",
    adding: { title: "Adding your picture", line: "Keep this page open for a moment." },
    added: { title: "That’s your big screen", line: "You can change it any time in Run the room." },
    removed: "Removed. The town is back on the big screen.",
    tooBig: {
      title: "That picture’s too big",
      line: "Pick one under 15 MB. A screenshot of it usually works.",
    },
    wrongKind: {
      title: "We can’t use that kind of file",
      line: "Pick a photo that ends in JPG, PNG or WebP.",
    },
    wontOpen: {
      title: "We can’t open that photo here",
      line: "Some iPhone photos only open on an iPhone. Add it from your phone, or use a screenshot of it.",
    },
    lost: {
      title: "Your picture didn’t make it",
      line: "The connection dropped. Your event is fine without it.",
    },
    today: "That’s all the pictures for today",
    fiveADay: "You can change it five times a day.",
    staysUp: "The one you have stays up.",
    townForNow: "Your event will use the town for now.",
    fromPage: {
      title: "We couldn’t get that picture",
      line: "Your event page wouldn’t share it. Pick one of your own.",
    },
    looks: "How your event looks",
  },

  room: {
    asked: (name: string, shared: string) => (shared ? `${own(name)} asked, and ${shared}` : `${own(name)} asked`),
    waitingFor: (name: string) => `Waiting for ${own(name)}`,
    moveOn: (seconds: number) =>
      `We’ll move on in ${seconds === 1 ? "1 second" : `${seconds} seconds`}.`,
    nobody: {
      title: "Nobody’s in line yet",
      line: "Put the code on the big screen and give it a minute.",
    },
    clockWaits: "Their minute starts when they type.",
    cleared: { title: "Cleared", line: "The big screen shows how to join until the next person." },
    handsShow: "Hands show up here as they go up.",
    names: { title: "Speakers’ names", line: say("So they’re spelled right when someone says them.", "For talking, coming soon") },
    noEvent: {
      title: "No event to run yet",
      line: "The sample runs itself. Start your own event and the controls show up here.",
    },
    notHost: {
      title: "This page is for the host",
      line: "If that’s you, open the host link you saved.",
    },
    ended: {
      title: "This event has ended",
      line: "Louder deletes the words from it. The questions are under New event, in the browser you made it in.",
    },
    offline: {
      title: "You’re offline",
      line: "The event keeps going. Your controls come back when you do.",
    },
  },

  loading: { title: "Still loading", line: "Slow Wi-Fi, maybe." },
  offline: { title: "You’re offline", line: "This page will load when you’re back." },
  stillWriting: { title: "You’re offline", line: "Your words are saved. Send them when you’re back." },
  broke: {
    title: "Something broke on our side",
    line: "Reload and you’ll be right back where you were.",
  },
  nothingHere: { title: "Nothing here", line: "The link may be old or missing a letter." },
  noEvent: {
    title: "We can’t find that event",
    line: "Check the four letters on the big screen.",
  },

  buttons: {
    tryIt: "Try it",
    tryAgain: "Try again",
    reload: "Reload",
    goToLouder: "Go to Louder",
    watchTheSample: "Watch the sample",
    raiseMyHand: "Raise my hand",
    leaveTheLine: "Leave the line",
    stayInLine: "Stay in line",
    startTalking: "Start talking",
    talkInstead: "Talk instead",
    typeIt: "Type it",
    typeInstead: "Type it instead",
    typeNow: "Type it now",
    copyLink: "Copy the link",
    showMeHow: "Show me how",
    checkMyMic: "Check my mic",
    checkMicFirst: "Check my mic first",
    checkAgain: "Check again",
    backToLine: "Back to the line",
    notMoving: "It’s not moving",
    done: "Done",
    notNow: "Not now",
    putItUp: "Put it on the screen",
    imDone: "I’m done",
    looksGood: "Looks good",
    edit: "Edit",
    takeDown: "Take it down",
    keepOld: "Keep the old one",
    askAnother: "Ask another",
    askAgain: "Ask again",
    skip: "Skip",
    sameQuestion: "Same question",
    readAlong: "Read along",
    join: "Join",
    differentCode: "Use a different code",
    useThisOne: "Use this one",
    next: "Next",
    readThePage: "Read the page",
    copyHostLink: "Copy host link",
    copied: "Copied",
    openBigScreen: "Open the big screen",
    runTheRoom: "Run the room",
    clearTheScreen: "Clear the screen",
    putItBack: "Put it back",
    choosePicture: "Choose a picture",
    chooseAnother: "Choose another",
    useThePages: "Use the one from your event page",
    useThisPicture: "Use this picture",
    keepPicture: "Keep the one you have",
    useTheTown: "Skip, use the town",
    stop: "Stop",
    change: "Change",
    remove: "Remove",
    changePicture: "Change picture",
    addPicture: "Add a picture",
    backToRoom: "Back to Run the room",
    startAnEvent: "Start an event",
    startANewEvent: "Start a new event",
    askInstead: "Ask a question instead",
    endEvent: "End event",
    keepItOpen: "Keep it open",
    delete: "Delete",
    keepIt: "Keep it",
    copyQuestions: "Copy questions",
  },
};

export type Lines = { title: string; line?: string };

/**
 * What to show for each no from the backend. Null means the screen just catches
 * up. A code that isn't here shows the "broke" lines, never the code itself.
 */
const REFUSALS: Record<string, Lines | null> = {
  no_room: WORDS.phone.ended,
  not_your_turn: WORDS.phone.missed,
  line_full: WORDS.phone.lineFull,
  many_hands: WORDS.phone.manyHands,
  too_long: { title: WORDS.phone.longQuestion },
  empty: null,
  wrong_moment: null,
  not_your_question: null,
  no_sentence: null,
  your_own_question: null,
};

export function linesFor(refusal: string) {
  return Object.hasOwn(REFUSALS, refusal) ? REFUSALS[refusal] : WORDS.broke;
}
