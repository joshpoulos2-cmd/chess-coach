import type { Color } from '../core/types';

/** What a mark's colour says, for screen readers. */
export const MARK: Record<string, string> = { target: 'the square asked about', pick: 'chosen', right: 'right', wrong: 'wrong', guard: 'guarded' };

/** A tappable grid laid over the board. `marks` gives squares a class: target, pick, right, wrong, guard. */
export function SquarePicker({ orientation, marks = {}, onPick }: {
  orientation: Color; marks?: Record<string, string | undefined>; onPick?: (square: string) => void;
}) {
  const files = orientation === 'white' ? [...'abcdefgh'] : [...'hgfedcba'];
  const ranks = orientation === 'white' ? [...'87654321'] : [...'12345678'];
  return (
    <div class={`picker${onPick ? '' : ' still'}`}>
      {ranks.map((r) => files.map((f) => (
        <button type="button" key={f + r} data-square={f + r} aria-label={marks[f + r] ? `${f + r}, ${MARK[marks[f + r]!] ?? marks[f + r]}` : f + r}
          aria-hidden={!onPick && !marks[f + r] ? true : undefined} class={marks[f + r] ?? ''}
          disabled={!onPick} onClick={() => onPick?.(f + r)} />
      )))}
    </div>
  );
}
