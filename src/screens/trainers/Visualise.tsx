import { Chess, type Square } from 'chess.js';
import { useState } from 'preact/hooks';
import { store } from '../../app';
import { NAME, parseUci, replay, sanOf, tryMove } from '../../core/chess';
import { puzzleNear } from '../../core/positions';
import { play } from '../../core/sound';
import type { Puzzle } from '../../core/types';
import { pick, SIDE_NAME } from '../../core/vision';
import { whyLine } from '../../core/why';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';
import { SquarePicker } from '../../ui/SquarePicker';

async function load(level: number): Promise<Puzzle[]> {
  const shown = 2 * level - 1;
  const out: Puzzle[] = [];
  const seen = new Set<string>();
  const elo = store.data.profile.elo.puzzle;
  // Long lines are rarer among easy puzzles, so look higher for them.
  for (let i = 0; out.length < 3 && i < 80; i++) {
    const p = await puzzleNear(elo + (level - 1) * 200 + Math.floor(i / 20) * 200, seen);
    if (p.moves.length > shown) out.push(p);
  }
  if (!out.length) throw new Error('No long enough lines were found. Try a lower level.');
  return out;
}

/** "12. Nxf7 Kxf7 13. Qf3+" */
function moveText(fen: string, sans: string[]): string {
  const f = fen.split(' ');
  let n = Number(f[5]), white = f[1] === 'w';
  return sans.map((san, i) => {
    const prefix = white ? `${n}. ` : i === 0 ? `${n}... ` : '';
    if (!white) n++;
    white = !white;
    return prefix + san;
  }).join(' ');
}

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<Puzzle>) {
  const shown = 2 * level - 1;
  const [line] = useState(() => {
    const { fens, sans } = replay(item.fen, item.moves.slice(0, shown));
    // A piece that moved in the line and is still on the board.
    const last = new Map<string, Square>();
    for (const u of item.moves.slice(0, shown)) {
      const { from, to } = parseUci(u);
      last.delete(from);
      last.set(to, to);
    }
    const end = new Chess(fens.at(-1)!);
    const moved = [...last.keys()] as Square[];
    // Pieces make a better question than pawns.
    const pieces = moved.filter((s) => end.get(s)!.type !== 'p');
    const piece = end.get(pick(pieces.length ? pieces : moved))!;
    // Only pieces that moved count, or an untouched twin would answer for free.
    const homes = moved.filter((s) => end.get(s)!.type === piece.type && end.get(s)!.color === piece.color);
    return { end: fens.at(-1)!, sans, piece, homes };
  });
  const side = line.end.split(' ')[1] === 'w' ? 'white' : 'black';
  const [located, setLocated] = useState<{ square: string; ok: boolean } | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; played: string } | null>(null);
  const best = item.moves[shown]!;
  const answer = parseUci(best);
  const colour = SIDE_NAME[line.piece.color];
  const { homes } = line;

  const tap = (square: string) => {
    if (result) return;
    if (!located) {
      const ok = homes.includes(square as Square);
      setLocated({ square, ok });
      play(ok ? 'tick' : 'fail');
      return;
    }
    if (!from || from === square) return setFrom(from === square ? null : square);
    const c = new Chess(line.end);
    const m = tryMove(c, from + square + (best[4] ?? 'q'));
    // Not a legal move in the imagined position: let them try again.
    if (!m) return setFrom(square);
    const ok = (from === answer.from && square === answer.to) || c.isCheckmate();
    setResult({ ok, played: m.san });
    setFrom(null);
    play(ok ? 'success' : 'fail');
    onScore(Number(located.ok) + Number(ok), 2);
  };

  const marks: Record<string, string> = {};
  if (located && !result) { marks[located.square] = located.ok ? 'right' : 'wrong'; if (!located.ok) for (const s of homes) marks[s] = 'right'; }
  if (from) marks[from] = 'pick';
  const why = whyLine(item.fen, item.moves);
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave}
      above={<p class="line">{moveText(item.fen, line.sans)}</p>}
      board={result
        ? <Board fen={line.end} orientation={side} arrows={[{ from: answer.from, to: answer.to }]} />
        : <Board fen={item.fen} orientation={side}><SquarePicker orientation={side} marks={marks} onPick={tap} /></Board>}
      panel={result ? (
        <Feedback tone={result.ok ? 'good' : 'bad'} title={result.ok ? `Yes, ${result.played}` : `The move was ${sanOf(line.end, best)}`}>
          The board now shows the position after the line. {why.result ?? (why.moves.length ? why.moves.at(-1) : '')}
        </Feedback>
      ) : !located ? (
        <Feedback title={`Where did a ${colour.toLowerCase()} ${NAME[line.piece.type]} end up?`}>
          One that moved in the line above. The board is frozen before those moves.
        </Feedback>
      ) : (
        <Feedback tone={located.ok ? 'good' : 'bad'} title={`${side === 'white' ? 'White' : 'Black'} to move. Find the best move`}>
          {located.ok ? 'Right square. ' : `It ended on ${homes.join(' or ')}. `}
          Tap the piece's square, then where it goes. {from ? `From ${from}.` : ''}
        </Feedback>
      )}
      actions={result ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button> : null}
    />
  );
}

export const VisualiseTrainer = () => (
  <Series id="visualise" load={load} Item={Item}
    about="Moves are written out while the board stays still. Picture them, say where a piece ended up, then find the next move. Three lines." />
);
