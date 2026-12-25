import type { Square } from 'chess.js';
import { useState } from 'preact/hooks';
import { NAME } from '../../core/chess';
import { boardFen, type Pieces } from '../../core/memory';
import { play } from '../../core/sound';
import { knightJumps, knightPath, knightTask, type KnightTask } from '../../core/vision';
import { Board, type Arrow } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';
import { SquarePicker } from '../../ui/SquarePicker';

const load = async (level: number): Promise<KnightTask[]> => Array.from({ length: 6 }, () => knightTask(level));

function Item({ item, title, sub, onScore, onNext, nextLabel }: ItemProps<KnightTask>) {
  const [route, setRoute] = useState<Square[]>([item.from]);
  const [mistakes, setMistakes] = useState(0);
  const [note, setNote] = useState('');
  const [end, setEnd] = useState<'reached' | 'shown' | null>(null);
  const at = route.at(-1)!;
  const used = route.length - 1;
  const best = knightPath(item.from, item.to, new Set(item.blocked))!;
  const clean = end === 'reached' && used === item.moves && !mistakes;

  const finish = (how: 'reached' | 'shown', path: Square[], wrong: number) => {
    const ok = how === 'reached' && path.length - 1 === item.moves && !wrong;
    setEnd(how);
    play(ok ? 'success' : 'fail');
    onScore(Number(ok), 1);
  };
  const tap = (s: string) => {
    const square = s as Square;
    if (square === at) return;
    const jumps = knightJumps(at).includes(square);
    if (!jumps || item.blocked.includes(square)) {
      setMistakes(mistakes + 1);
      setNote(!jumps ? `A knight on ${at} cannot jump to ${square}.` : `${square} is guarded by a black piece.`);
      return play('fail');
    }
    const next = [...route, square];
    setRoute(next);
    setNote('');
    play('move');
    if (square === item.to) finish('reached', next, mistakes);
  };

  const pieces: Pieces = Object.fromEntries(item.guards.map((g) => [g.square, `b${g.type.toUpperCase()}`]));
  pieces[at] = 'wN';
  const path = (p: Square[], color: Arrow['color']): Arrow[] => p.slice(1).map((to, i) => ({ from: p[i]!, to, color }));
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} right={`${used} ${used === 1 ? 'jump' : 'jumps'}`}
      board={
        <Board fen={boardFen(pieces)} orientation="white" arrows={end && !clean ? path(best, 'green') : path(route, 'blue')}>
          <SquarePicker orientation="white" marks={{ [item.to]: 'target' }} onPick={end ? undefined : tap} />
        </Board>
      }
      panel={end ? (
        <Feedback tone={clean ? 'good' : 'bad'} title={clean ? `Shortest: ${item.moves} jumps` : `Shortest is ${item.moves}: ${best.join(' ')}`}>
          {clean ? `${route.join(' ')}. A knight changes square colour every jump.`
            : end === 'shown' ? 'The green arrows show one shortest route.'
              : used > item.moves ? `You took ${used}. The green arrows show a shorter route.` : 'Right length, after a wrong tap.'}
        </Feedback>
      ) : (
        <Feedback tone={note ? 'bad' : 'info'} title={`Knight from ${at} to ${item.to}`}>
          {note || (item.guards.length
            ? `Fewest jumps, never landing where the black ${item.guards.map((g) => `${NAME[g.type]} on ${g.square}`).join(' or ')} could take you.`
            : 'Tap each square it lands on. Use as few jumps as you can.')}
        </Feedback>
      )}
      actions={end ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button> : <>
        <Button icon="refresh" disabled={used === 0} onClick={() => setRoute([item.from])}>Start over</Button>
        <Button onClick={() => finish('shown', route, mistakes)}>Show me</Button>
      </>}
    />
  );
}

export const KnightTrainer = () => (
  <Series id="knight" load={load} Item={Item} about="Six routes. A point for each one done in the fewest jumps with no wrong taps." />
);
