import { CLASS_NAME } from '../core/classify';
import type { MoveClass } from '../core/types';

/** A move's grade, or a plain right or wrong in puzzles and lessons. */
export type Grade = MoveClass | 'right' | 'wrong';

/** One colour per grade: the badge, the tinted squares, the dots and the words all use it. */
export const GRADE_COLOR: Record<Grade, string> = {
  brilliant: '#14b3ad', great: '#4a86d8', best: '#6fae2e', excellent: '#86b84a', good: '#7f9f78', book: '#b08a63',
  inaccuracy: '#f0b72f', mistake: '#ee8a34', miss: '#f0695e', blunder: '#e0392f', right: '#6fae2e', wrong: '#e0392f',
};

// The marks chess books use where there is one, else a plain shape. 24 by 24 units.
const MARK: Partial<Record<Grade, string>> = { brilliant: '!!', great: '!', inaccuracy: '?!', mistake: '?', blunder: '??' };
const TICK = 'M6.500 12.500l3.700 3.700 7.300-8';
const CROSS = 'M8 8l8 8M16 8l-8 8';
const LINE: Partial<Record<Grade, string>> = {
  excellent: 'M4.500 12.800l3.200 3.200 5.600-6.800M12.300 15.200l.8.8 6.400-7.600', // two ticks
  good: TICK, right: TICK, miss: CROSS, wrong: CROSS,
};
const SOLID: Partial<Record<Grade, string>> = {
  best: 'M12 4.600l2.250 4.700 5.150.7-3.750 3.600.9 5.100L12 16.250 7.450 18.700l.9-5.100L4.600 10l5.150-.7z', // star
  book: 'M5 7.200c2.400-.9 4.700-.6 6.400.7v9.400c-1.700-1.200-4-1.500-6.400-.7zM19 7.200c-2.400-.9-4.700-.6-6.400.7v9.400c1.700-1.200 4-1.500 6.400-.7z', // open book
};

export function ClassGlyph({ cls }: { cls: Grade }) {
  return (
    <>
      <circle cx="12" cy="13" r="11.500" fill="#000" opacity="0.28" />
      <circle cx="12" cy="12" r="11.500" fill={GRADE_COLOR[cls]} />
      {MARK[cls] && <text class="grade-mark" x="12" y="17.600" text-anchor="middle" fill="#fff">{MARK[cls]}</text>}
      {LINE[cls] && <path d={LINE[cls]} style={{ fill: 'none' }} stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" />}
      {SOLID[cls] && <path d={SOLID[cls]} style={{ fill: '#fff' }} stroke="#fff" stroke-width="0.6" stroke-linejoin="round" />}
    </>
  );
}

export function ClassIcon({ cls, size = 20 }: { cls: MoveClass; size?: number }) {
  return (
    <svg class="class-icon" width={size} height={size} viewBox="0 0 24 24.500" role="img" aria-label={CLASS_NAME[cls]}>
      <ClassGlyph cls={cls} />
    </svg>
  );
}
