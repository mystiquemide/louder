// The names of the color sets, and how to tell one from a color somebody picked. The screens read
// this too, so there's no backend code in here.
export const SETS = ["louder", "evergreen", "cherry", "sunflower", "ocean", "ink"] as const;
export type SetName = (typeof SETS)[number];

export const isSet = (colors: string): colors is SetName => SETS.some((name) => name === colors);

/** A # and six letters or numbers that make a color. */
export const isOwn = (colors: string) => /^#[0-9a-f]{6}$/i.test(colors);
