import { Chess } from 'chess.js';
import { useState } from 'preact/hooks';
import type { Step } from '#lessons';
import { parseUci, sanOf, tryMove } from '../core/chess';
import { play } from '../core/sound';
import { BackStep } from './BackStep';
import { Board } from './Board';
import { BoardScreen, Button, Feedback } from './common';
import { SpeakButton, Spoken } from './Speak';
import { Terms } from './Terms';

interface Props { step: Extract<Step, { k: 'move' }>; title: string; sub: string; onBack: () => void; onNext: () => void; before?: string[]; onSolved?: () => void; /** To the step before. */ onPrev?: () => void }

/** Find the move. Hint after one miss, the answer after three. */
export function MoveStep({ step, title, sub, onBack, onNext, before, onSolved, onPrev }: Props) {
  const color = step.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const [misses, setMisses] = useState(0);
  const [solved, setSolved] = useState<{ fen: string; last: [string, string] } | null>(null);
  const answer = parseUci(step.best[0]!);

  const onMove = (uci: string) => {
    const c = new Chess(step.fen);
    const m = tryMove(c, uci);
    if (!m) return;
    if (step.best.includes(uci) || c.isCheckmate()) {
      play('success');
      setSolved({ fen: c.fen(), last: [m.from, m.to] });
      onSolved?.();
    } else {
      play('fail');
      setMisses((n) => n + 1);
    }
  };

  const said = solved || misses >= 3 ? step.why : misses > 0 ? `Hint: ${step.hint}` : step.text;
  const body = <Terms key={said} text={said} before={before} />;
  return (
    <BoardScreen title={title} sub={sub} onBack={onBack} right={<SpeakButton />} turn={solved ? undefined : color}
      board={<Board sync={misses} fen={solved?.fen ?? step.fen} lastMove={solved?.last} orientation={color}
        movable={solved ? false : color} onMove={onMove}
        arrows={!solved && misses >= 3 ? [{ from: answer.from, to: answer.to }] : []} />}
      panel={<>
        {solved ? <Feedback tone="good" title="Correct">{body}</Feedback> :
          misses >= 3 ? <Feedback tone="bad" title={`Play ${sanOf(step.fen, step.best[0]!)}`}>{body}</Feedback> :
          misses > 0 ? <Feedback tone="bad" title={misses === 1 ? 'Not that one' : 'Still not it'}>{body}</Feedback> :
          <Feedback>{body}</Feedback>}
        <Spoken text={said} />
      </>}
      actions={<>
        {onPrev && <BackStep onClick={onPrev} />}
        {solved && <Button variant="primary" onClick={onNext}>Continue</Button>}
      </>} />
  );
}
