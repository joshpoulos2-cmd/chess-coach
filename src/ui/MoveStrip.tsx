import { useEffect, useRef } from 'preact/hooks';

/** A line of moves that scrolls sideways; tap one to go there. `at` counts moves played. */
export function MoveStrip({ startFen, sans, at, from = 0, onPick }: {
  startFen: string; sans: string[]; at: number; from?: number; onPick: (ply: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = el.current?.querySelector<HTMLElement>('.on');
    if (on) el.current!.scrollLeft = on.offsetLeft - el.current!.clientWidth / 2;
  }, [at, sans.length]);
  const field = startFen.split(' ');
  const first = (Number(field[5] ?? 1) - 1) * 2 + (field[1] === 'b' ? 1 : 0);
  return (
    <div class="movestrip" ref={el}>
      {sans.slice(from).map((san, k) => {
        const i = from + k;
        const half = first + i;
        return (
          <>
            {(half % 2 === 0 || k === 0) && <span>{Math.floor(half / 2) + 1}{half % 2 === 0 ? '.' : '...'}</span>}
            <button type="button" class={at === i + 1 ? 'on' : ''} onClick={() => onPick(i + 1)}>{san}</button>
          </>
        );
      })}
    </div>
  );
}
