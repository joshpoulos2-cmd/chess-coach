import { winPercent } from '../../core/review';
import type { Evaluation, MoveClass } from '../../core/types';
import { GRADE_COLOR } from '../badges';

export interface Dot { ply: number; cls: MoveClass }

/** White's share of the game, pale on dark, with a dot on each move worth one. A tap picks a position. */
export function Graph({ evals, dots, at, onPick }: { evals: Evaluation[]; dots: Dot[]; /** Marked when given. */ at?: number; onPick: (ply: number) => void }) {
  const n = Math.max(1, evals.length - 1);
  const x = (i: number) => (i / n) * 300;
  const y = (i: number) => 100 - winPercent(evals[i]!.cp);
  const pts = evals.map((_, i) => `${x(i)},${y(i)}`).join(' ');
  return (
    <svg class="rv-line" viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="Evaluation through the game"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onPick(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * n));
      }}>
      <polygon class="share" points={`0,100 ${pts} 300,100`} />
      <line class="level" x1="0" x2="300" y1="50" y2="50" />
      {at !== undefined && <line class="here" x1={x(at)} x2={x(at)} y1="0" y2="100" />}
      {/* A line of no length with round ends stays a circle however the graph is stretched. */}
      {dots.map((d) => <path key={d.ply} class="rv-dot" d={`M${x(d.ply)} ${Math.max(6, Math.min(94, y(d.ply)))}h0.001`} stroke={GRADE_COLOR[d.cls]} />)}
    </svg>
  );
}

/** The grades of yours that get a dot, or of both sides in a game that was not yours. */
export function gradeDots(moves: { cls: MoveClass }[], fens: string[], side: string | null): Dot[] {
  const marked: MoveClass[] = ['brilliant', 'great', 'mistake', 'miss', 'blunder'];
  return moves.flatMap((m, i) => (marked.includes(m.cls) && (!side || fens[i]!.split(' ')[1] === side) ? [{ ply: i + 1, cls: m.cls }] : []));
}
