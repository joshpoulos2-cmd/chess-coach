import { Chess, type Square } from 'chess.js';
import type { Threat } from '../core/live';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Color } from '../core/types';
import { ClassGlyph, GRADE_COLOR, type Grade } from './badges';

export interface Suggestion { from: string; to: string; rank: number }
export interface Badge { square: string; cls: Grade }

const at = (sq: string, o: Color): [number, number] => {
  const f = sq.charCodeAt(0) - 97;
  const r = Number(sq[1]) - 1;
  return o === 'white' ? [f + 0.5, 7.5 - r] : [7.5 - f, r + 0.5];
};

/** Your pieces that are attacked and have no defender. */
export function looseSquares(fen: string, side: Color): string[] {
  const c = new Chess(fen, { skipValidation: true });
  const me = side === 'white' ? 'w' : 'b';
  return c.board().flat().flatMap((p) => (p && p.color === me && p.type !== 'k'
    && c.attackers(p.square as Square, me === 'w' ? 'b' : 'w').length && !c.attackers(p.square as Square, me).length ? [p.square] : []));
}

export function Arrow({ from, to, o, width, head, cls }: { from: string; to: string; o: Color; width: number; head: number; cls: string }) {
  const [x1, y1] = at(from, o);
  const [x2, y2] = at(to, o);
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const bx = x2 - ux * head, by = y2 - uy * head;
  const line = `M${x1 + ux * 0.3} ${y1 + uy * 0.3}L${bx} ${by}`;
  const tip = `M${x2} ${y2}L${bx - uy * head * 0.62} ${by + ux * head * 0.62}L${bx + uy * head * 0.62} ${by - ux * head * 0.62}Z`;
  return (
    <g class={cls}>
      <path class="under" d={line} stroke-width={width + 0.07} />
      <path class="over" d={line} stroke-width={width} />
      <path class="tip" d={tip} />
    </g>
  );
}

interface Props { orientation: Color; suggestions?: Suggestion[]; threat?: Threat | null; loose?: string[]; badge?: Badge | null }

/** Arrows, rings and the move badge, drawn over the board without touching it. */
export function Overlay({ orientation: o, suggestions = [], threat, loose = [], badge }: Props) {
  const corner = badge && at(badge.square, o);
  const svg = useRef<SVGSVGElement>(null);
  // The squares of the graded move take its colour, on the board underneath.
  useLayoutEffect(() => {
    const board = svg.current?.parentElement;
    if (!board || !badge) return;
    board.dataset.graded = '';
    board.style.setProperty('--grade', GRADE_COLOR[badge.cls]);
    return () => { delete board.dataset.graded; };
  }, [badge?.square, badge?.cls]);
  return (
    <svg class="overlay" ref={svg} viewBox="0 0 8 8" aria-hidden="true">
      {loose.map((sq) => <circle key={sq} class="ring" cx={at(sq, o)[0]} cy={at(sq, o)[1]} r={0.46} />)}
      {[...suggestions.slice(0, 3)].reverse().map((s) => (
        <Arrow key={s.from + s.to} from={s.from} to={s.to} o={o} width={[0.2, 0.13, 0.08][s.rank]!} head={[0.42, 0.34, 0.28][s.rank]!}
          cls={`suggest rank${s.rank}`} />
      ))}
      {/* Dashed, so it differs from a suggestion without relying on colour. */}
      {threat && <Arrow from={threat.from} to={threat.to} o={o} width={0.13} head={0.4} cls="threat" />}
      {corner && (
        <g transform={`translate(${Math.min(7.72, corner[0] + 0.37)} ${Math.max(0.28, corner[1] - 0.37)})`}>
          <g class="pop" key={badge.square + badge.cls}><g transform="scale(0.0245) translate(-12 -12)"><ClassGlyph cls={badge.cls} /></g></g>
        </g>
      )}
    </svg>
  );
}
