/** The lowest a bar goes. */
export const REST = 0.08;

/** From decibels to how tall a bar is. A quiet room barely moves it. */
export const tall = (loud: number) =>
  Math.min(1, Math.max(REST, ((loud + 50) / 40) ** 2 * Math.sign(loud + 50)));
