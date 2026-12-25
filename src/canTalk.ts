/** Turn it off and every line goes back to typing, the page title too. */
export const CAN_TALK: boolean = true;

/** The line for talking, or the one for typing when it's off. */
export const say = <T>(talking: T, typing: T) => (CAN_TALK ? talking : typing);
