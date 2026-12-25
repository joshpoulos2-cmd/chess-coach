import { Chess } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { parseUci, sanOf, tryMove } from '../core/chess';
import { play } from '../core/sound';
import type { Color } from '../core/types';
import { Board } from './Board';
import { BoardScreen, Button, Feedback } from './common';
import { Spoken } from './Speak';

interface Props {
  title: string; sub?: string; onBack: () => void;
  fen: string; accept: string[]; best: string;
  prompt: string; explain: string;
  onResult: (r: { wrong: boolean; hint: boolean; ms: number }) => void;
  onNext: () => void;
  extra?: ComponentChildren;
}

/** One position, find the move. A miss shows the answer, then you play it. */
export function PositionDrill(p: Props) {
  const color: Color = p.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const [state, setState] = useState<'ask' | 'miss' | 'done'>('ask');
  const [fen, setFen] = useState(p.fen);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [hinted, setHinted] = useState(false);
  const [rev, setRev] = useState(0);
  const started = useRef(Date.now());
  const reported = useRef(false);
  const missed = useRef(false);
  const report = (wrong: boolean) => {
    if (reported.current) return;
    reported.current = true;
    p.onResult({ wrong, hint: hinted, ms: Date.now() - started.current });
  };
  const answer = parseUci(p.best);

  const onMove = (uci: string) => {
    const c = new Chess(p.fen);
    const m = tryMove(c, uci);
    if (!m) return;
    const mates = c.isCheckmate();
    const right = state === 'miss' ? uci === p.best : p.accept.includes(uci) || mates;
    if (right) {
      report(false);
      play('success');
      setFen(c.fen());
      setLast([m.from, m.to]);
      setState('done');
    } else {
      report(true);
      missed.current = true;
      play('fail');
      setState('miss');
      setRev((n) => n + 1);
    }
  };

  return (
    <BoardScreen
      title={p.title} sub={p.sub} onBack={p.onBack}
      board={<Board key={rev} fen={fen} lastMove={last} orientation={color} movable={state === 'done' ? false : color} onMove={onMove}
        arrows={state === 'miss' ? [{ from: answer.from, to: answer.to }] : hinted && state === 'ask' ? [{ from: answer.from, color: 'blue' }] : []} />}
      panel={<>
        <Spoken text={state === 'ask' ? p.prompt : p.explain} />
        {state === 'done' ? <Feedback tone="good" title={missed.current ? 'Now you have it' : 'Correct'}>{p.explain}</Feedback> :
        state === 'miss' ? <Feedback tone="bad" title={`Play ${sanOf(p.fen, p.best)}`}>{p.explain}</Feedback> :
        <Feedback title={`${color === 'white' ? 'White' : 'Black'} to move`}>{p.prompt}</Feedback>}
      </>}
      actions={state === 'done'
        ? <>{p.extra}<Button variant="primary" onClick={p.onNext}>Next</Button></>
        : <Button icon="hint" onClick={() => setHinted(true)} disabled={hinted || state === 'miss'}>Hint</Button>}
    />
  );
}
