// Every line people read. Change it here and it changes everywhere.

/** 1st, 2nd, 3rd, 11th, 21st. */
export function nth(place: number) {
  const teen = place % 100 > 10 && place % 100 < 14;
  const ending = teen ? "th" : (["th", "st", "nd", "rd"][place % 10] ?? "th");
  return `${place}${ending}`;
}

export const WORDS = {
  louder: "Louder",
  headline: "Ask out loud. The whole room reads your question.",
  underHeadline:
    "Talk into your phone the way you normally would. Louder puts your words on the big screen, then drops everything except the question.",
  holiday: "Holiday look",
  codeToScan: "Code to scan",
  you: "You",

  stage: {
    gotAQuestion: "Got a question?",
    scan: (address: string) => `Scan this. Or go to ${address} and type`,
    upNext: (name: string) => `${name}’s up next`,
    asking: (name: string) => `${name} is asking`,
    youreAsking: "You’re asking",
    nudge: "Is there a question in there?",
    thanks: (name: string) => `Thanks, ${name}`,
    same: (people: number) =>
      people === 1
        ? "1 person has the same question"
        : `${people >= 500 ? "500+" : people} people have the same question`,
    sample: "Sample event",
    lost: { title: "Reconnecting", line: "This screen will catch up on its own." },
    ended: {
      title: "That’s a wrap",
      line: "This event has ended. Its words are deleted.",
    },
    lightsDown: "Lights down",
    lightsUp: "Lights up",
    fullScreen: "Full screen",
  },

  phone: {
    up: "You’re up!",
  },

  loading: { title: "Still loading", line: "Slow Wi-Fi, maybe." },
  offline: { title: "You’re offline", line: "This page will load when you’re back." },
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
  },
};

export type Lines = { title: string; line?: string };
