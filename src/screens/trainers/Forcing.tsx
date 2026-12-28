import type { Square } from 'chess.js';
import { useMemo, useState } from 'preact/hooks';
import { store } from '../../app';
import { collect } from '../../core/positions';
import { nullMove } from '../../core/live';
import { play } from '../../core/sound';
import { forcingMoves, notForcing, type Forcing, type ForcingKind } from '../../core/vision';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';

interface Item { fen: string; /** The position whose moves are asked for. */ ask: string; from: string; answers: Forcing[] }

const KINDS: ForcingKind[][] = [['check'], ['check', 'capture'], ['check', 'capture', 'threat'], ['check', 'capture', 'threat']];
const RANGE: [number, number][] = [[1, 4], [2, 8], [3, 12], [3, 12]];

async function load(level: number): Promise<Item[]> {
  const kinds = KINDS[level - 1]!;
  const [lo, hi] = RANGE[level - 1]!;
  const made = new Map<string, Omit<Item, 'fen' | 'from'>>();
  const found = await collect(store.data, 3, (fen) => {
    const ask = level === 4 ? nullMove(fen) : fen;
    if (!ask) return false;
    const answers = forcingMoves(ask, kinds);
    if (answers.length < lo || answers.length > hi) return false;
    made.set(fen, { ask, answers });
    return true;
  });
  return found.map((f) => ({ ...f, ...made.get(f.fen)! }));
}

const describe = (a: Forcing) => `${a.san}: ${a.kinds.join(' and ')}.${a.why ? ` ${a.why}` : ''}`;
const listed = (k: ForcingKind[]) => (k.length === 1 ? 'check' : k.length === 2 ? 'check and capture' : 'check, capture and threat');

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<Item>) {
  const kinds = KINDS[level - 1]!;
  const [found, setFound] = useState<Forcing[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState(false);
  const [shown, setShown] = useState<Forcing | null>(null);
  const [rev, setRev] = useState(0);
  const user = item.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const mover = item.ask.split(' ')[1] as 'w' | 'b';
  const missed = useMemo(() => item.answers.filter((a) => !found.includes(a)), [found]);

  const finish = (all: Forcing[], mistakes: number) => {
    setDone(true);
    onScore(all.length, item.answers.length + mistakes);
  };
  const onMove = (uci: string) => {
    setRev((n) => n + 1);
    const from = uci.slice(0, 2) as Square, to = uci.slice(2, 4) as Square;
    const hit = item.answers.find((a) => a.from === from && a.to === to);
    if (hit && found.includes(hit)) return setNote({ ok: true, text: `You already have ${hit.san}.` });
    if (hit) {
      const all = [...found, hit];
      setFound(all);
      setNote({ ok: true, text: describe(hit) });
      play('tick');
      if (all.length === item.answers.length) finish(all, wrong.length);
      return;
    }
    if (!wrong.includes(from + to)) setWrong([...wrong, from + to]);
    setNote({ ok: false, text: notForcing(item.ask, from, to, kinds) });
    play('fail');
  };

  const arrows = done && shown ? [{ from: shown.from, to: shown.to, color: 'blue' as const }] : [
    ...found.map((a) => ({ from: a.from, to: a.to, color: 'green' as const })),
    ...(done ? missed.map((a) => ({ from: a.from, to: a.to, color: 'red' as const })) : []),
  ];
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} turn={done ? undefined : mover === 'w' ? 'white' : 'black'}
      board={<Board sync={rev} fen={item.ask} orientation={user} arrows={arrows}
        movable={done ? false : mover === 'w' ? 'white' : 'black'} onMove={onMove} />}
      panel={done ? <>
        <Feedback tone={missed.length ? 'info' : 'good'} title={missed.length ? `Found ${found.length} of ${item.answers.length}` : `All ${item.answers.length} found`}>
          {shown ? describe(shown) : missed.length ? 'Missed moves are in red. Tap one to see why it counts.' : note?.text}
        </Feedback>
        <div class="chips">{missed.map((a) => (
          <button type="button" key={a.san} class={shown === a ? 'on' : ''} onClick={() => setShown(a)}>{a.san}</button>
        ))}</div>
      </> : note
        ? <Feedback tone={note.ok ? 'good' : 'bad'} title={`${found.length} of ${item.answers.length}`}>{note.text}</Feedback>
        : <Feedback title={`Every ${listed(kinds)}`}>
          {level === 4 && 'What could your opponent do if it were their turn? '}
          {item.answers.length} to find. Play each one on the board.
          {kinds.includes('threat') && ' A threat is a quiet move that would let you mate or win material next turn.'}
          <span class="source">{item.from}</span>
        </Feedback>}
      actions={done ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button>
        : <Button onClick={() => finish(found, wrong.length)}>Show the rest</Button>}
    />
  );
}

export const ForcingTrainer = () => (
  <Series id="checks" load={load} Item={Item}
    about="Before every move, look at all the forcing moves. Three positions. A wrong try costs a point." />
);
