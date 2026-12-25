import type { Color } from '../core/types';

/** A tappable grid laid over the board. `marks` gives squares a class: target, pick, right, wrong, guard. */
export function SquarePicker({ orientation, marks = {}, onPick }: {
  orientation: Color; marks?: Record<string, string | undefined>; onPick?: (square: string) => void;
}) {
  const files = orientation === 'white' ? [...'abcdefgh'] : [...'hgfedcba'];
  const ranks = orientation === 'white' ? [...'87654321'] : [...'12345678'];
  return (
    <div class={`picker${onPick ? '' : ' still'}`}>
      {ranks.map((r) => files.map((f) => (
        <button type="button" key={f + r} data-square={f + r} aria-label={f + r} class={marks[f + r] ?? ''}
          disabled={!onPick} onClick={() => onPick?.(f + r)} />
      )))}
    </div>
  );
}
