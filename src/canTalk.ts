/** Off until talking works. Turn it on and every line about talking comes back, the page title too. */
export const CAN_TALK: boolean = false;

/** The line for talking, or the one for typing until then. */
export const say = <T>(talking: T, typing: T) => (CAN_TALK ? talking : typing);
