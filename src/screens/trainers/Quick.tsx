import { Chess } from 'chess.js';
import { useRef, useState } from 'preact/hooks';
import { store } from '../../app';
import { parseUci, sanOf, tryMove } from '../../core/chess';
import { puzzleNear, solvingFen } from '../../core/positions';
import { play } from '../../core/sound';
import { shuffle } from '../../core/vision';
import { whyLine } from '../../core/why';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';
import { useCountdown } from '../../ui/useCountdown';

const SECONDS = [30, 20, 15, 10, 7];

interface Item { fen: string; accept: string[]; best: string; why: string; from: string }

async function load(): Promise<Item[]> {
  const { cards, profile } = store.data;
  // Up to three positions you got wrong in your own games.
  const mine = shuffle(Object.values(cards)).flatMap((c): Item[] => (c.data.kind === 'mistake' && !c.data.source
    ? [{ fen: c.data.fen, accept: c.data.accept, best: c.data.best, why: c.data.note, from: 'From one of your games' }] : [])).slice(0, 3);
  const out = [...mine];
  const seen = new Set<string>();
  while (out.length < 8) {
    const p = await puzzleNear(profile.elo.puzzle - 100, seen);
    const why = whyLine(p.fen, p.moves);
    out.push({ fen: solvingFen(p), accept: [p.moves[1]!], best: p.moves[1]!, from: 'From a puzzle game', why: [why.moves[0], why.result].filter(Boolean).join(' ') });
  }
  return shuffle(out);
}

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<Item>) {
  const [result, setResult] = useState<{ ok: boolean; title: string } | null>(null);
  const [fen, setFen] = useState(item.fen);
  const [rev, setRev] = useState(0);
  const settled = useRef(false);
  const color = item.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const answer = parseUci(item.best);

  const settle = (ok: boolean, heading: string) => {
    if (settled.current) return;
    settled.current = true;
    setResult({ ok, title: heading });
    play(ok ? 'success' : 'fail');
    onScore(Number(ok), 1);
  };
  const left = useCountdown(SECONDS[level - 1]!, !result, () => settle(false, `Out of time. It was ${sanOf(item.fen, item.best)}`));
  const onMove = (uci: string) => {
    const c = new Chess(item.fen);
    const m = tryMove(c, uci);
    if (!m) return;
    const ok = item.accept.includes(uci) || c.isCheckmate();
    if (ok) setFen(c.fen());
    else setRev((n) => n + 1);
    settle(ok, ok ? `Yes, ${m.san}` : `The move was ${sanOf(item.fen, item.best)}`);
  };

  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} right={result ? undefined : `0:${String(left).padStart(2, '0')}`}
      board={<Board key={rev} fen={fen} orientation={color} movable={result ? false : color} onMove={onMove}
        arrows={result && !result.ok ? [{ from: answer.from, to: answer.to }] : []} />}
      panel={result
        ? <Feedback tone={result.ok ? 'good' : 'bad'} title={result.title}>{item.why}</Feedback>
        : <Feedback title={`${color === 'white' ? 'White' : 'Black'} to move`}>Find the best move before the time runs out.<span class="source">{item.from}</span></Feedback>}
      actions={result ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button> : null}
    />
  );
}

export const QuickTrainer = () => (
  <Series id="quick" load={load} Item={Item} about="Eight positions, one move each. Check for checks, captures and threats first, even with the clock running." />
);
