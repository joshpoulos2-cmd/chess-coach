import { Chess, type PieceSymbol } from 'chess.js';
import { material, replay, VALUE } from '../core/chess';
import { formatClock } from '../core/clock';
import type { Color } from '../core/types';

const BASE = `${import.meta.env.BASE_URL}pieces/staunty/`;

/** What each side has taken over these moves, and who is ahead on the board. */
export function captures(startFen: string, moves: string[]) {
  const c = new Chess(startFen);
  const taken: Record<Color, PieceSymbol[]> = { white: [], black: [] };
  for (const m of replay(startFen, moves).chess.history({ verbose: true }))
    if (m.captured) taken[m.color === 'w' ? 'white' : 'black'].push(m.captured);
  for (const list of Object.values(taken)) list.sort((a, b) => VALUE[a] - VALUE[b]);
  const end = moves.length ? replay(startFen, moves).chess : c;
  const lead = material(end, 'w');
  return { taken, lead: { white: lead, black: -lead } };
}

export function PlayerRow({ name, color, taken, lead, ms, active }: {
  name: string; color: Color; taken: PieceSymbol[]; lead: number; ms?: number; active?: boolean;
}) {
  const theirs = color === 'white' ? 'b' : 'w';
  return (
    <div class={`player-row${active ? ' active' : ''}${ms !== undefined && ms < 20_000 ? ' low' : ''}`}>
      <span class="name">{name}</span>
      <span class="taken" aria-label={`Captured: ${taken.length}`}>
        {taken.map((t, i) => <img key={i} src={`${BASE}${theirs}${t.toUpperCase()}.svg`} alt="" />)}
        {lead > 0 && <em>+{lead}</em>}
      </span>
      {ms !== undefined && <time>{formatClock(ms)}</time>}
    </div>
  );
}
