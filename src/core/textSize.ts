/** The text size choice in Settings: how much bigger than the design the app's words are drawn. */
export const TEXT_SIZES = ['phone', 'standard', 'larger', 'largest'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

const FIXED = { standard: 1, larger: 1.12, largest: 1.25 };
/** iOS draws its body text at this many px when the phone's text size has not been changed. */
const IOS_BODY = 17;

/** The phone's own choice, from the px size of iOS body text. It only ever enlarges, up to Largest. */
export const phoneScale = (bodyPx: number) =>
  Number.isFinite(bodyPx) ? Math.min(FIXED.largest, Math.max(1, Math.round((bodyPx / IOS_BODY) * 1000) / 1000)) : 1;

/** `bodyPx` is NaN where the phone does not say, which leaves "Same as phone" at the designed size. */
export const textScale = (choice: TextSize | undefined, bodyPx: number) =>
  !choice || choice === 'phone' ? phoneScale(bodyPx) : FIXED[choice];
