import type { Square } from 'chess.js';
import { useState } from 'preact/hooks';
import { store } from '../../app';
import { NAME } from '../../core/chess';
import { collect } from '../../core/positions';
import { play } from '../../core/sound';
import { Chess } from 'chess.js';
import { COUNT_RULE, fights, other, pick, SIDE_NAME, type Fight } from '../../core/vision';
import { Board, type Arrow } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';
import { SquarePicker } from '../../ui/SquarePicker';

interface Item { fen: string; from: string; fight: Fight }

async function load(level: number): Promise<Item[]> {
  const ok = (f: Fight) => f.attackers.length <= 6 && f.defenders.length <= 6;
  const found = await collect(store.data, 6, (fen) => fights(fen, level).some(ok));
  return found.map((f) => {
    const all = fights(f.fen, level).filter(ok);
    // Prefer the squares that teach something: a pin, a piece in line, or a capture that pays.
    const rich = all.filter((x) => x.gain > 0 || x.pinned.length || x.behind.length);
    return { ...f, fight: pick(level > 1 && rich.length ? rich : all) };
  });
}

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<Item>) {
  const f = item.fight;
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [said, setSaid] = useState('');
  const steps = level >= 3 ? 3 : 2;
  const step = answers.length;
  const done = step === steps;
  const side = item.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const chess = new Chess(item.fen);
  const named = (squares: Square[]) => (squares.length ? squares.map((s) => `${NAME[chess.get(s)!.type]} ${s}`).join(', ') : 'none');
  const them = SIDE_NAME[other(f.owner)], us = SIDE_NAME[f.owner];
  const target = `the ${us.toLowerCase()} ${NAME[f.piece]} on ${f.square}`;

  const answer = (value: number | boolean) => {
    const truth = step === 0 ? f.attackers.length : step === 1 ? f.defenders.length : f.gain > 0;
    const ok = value === truth;
    const next = [...answers, ok];
    setAnswers(next);
    setSaid(step === 0 ? `Attackers: ${named(f.attackers)}.` : step === 1 ? `Defenders: ${named(f.defenders)}.` : '');
    play(ok ? 'tick' : 'fail');
    if (next.length === steps) onScore(next.filter(Boolean).length, steps);
  };

  const arrows: Arrow[] = [
    ...(step >= 1 ? f.attackers.map((from) => ({ from, to: f.square, color: 'red' as const })) : []),
    ...(step >= 2 ? f.defenders.map((from) => ({ from, to: f.square, color: 'green' as const })) : []),
  ];
  const last = answers.at(-1);
  const notes = [
    ...f.pinned.map((s) => `The ${NAME[chess.get(s)!.type]} on ${s} is pinned but still counts.`),
    ...f.behind.map((s) => `The ${NAME[chess.get(s)!.type]} on ${s} waits behind and does not count yet.`),
  ];
  const verdict = level >= 3 && f.attackers.length > 0 && (f.gain > 0
    ? `Taking on ${f.square} wins ${f.gain} ${f.gain === 1 ? 'point' : 'points'} for ${them}.`
    : `Taking on ${f.square} wins nothing for ${them}.`);
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave}
      board={<Board fen={item.fen} orientation={side} arrows={arrows}><SquarePicker orientation={side} marks={{ [f.square]: 'target' }} /></Board>}
      panel={done ? (
        <Feedback tone={answers.every(Boolean) ? 'good' : 'bad'} title={`${answers.filter(Boolean).length} of ${steps} right`}>
          {`Attackers: ${named(f.attackers)}. Defenders: ${named(f.defenders)}. `}
          {verdict}{level >= 3 && ' This plays the captures out, so pins and pieces behind matter here. '}{notes.join(' ')}
        </Feedback>
      ) : <>
        <Feedback title={step === 0 ? `How many ${them} pieces attack ${target}?`
          : step === 1 ? `How many ${us} pieces defend it?` : `Can ${them} win material by taking it?`}>
          {step === 0 ? COUNT_RULE : `${last ? 'Right. ' : 'Not quite. '}${said}`}
        </Feedback>
        {step < 2
          ? <div class="numbers">{[0, 1, 2, 3, 4, 5, 6].map((n) => <Button key={n} onClick={() => answer(n)}>{`${n}`}</Button>)}</div>
          : <div class="numbers two"><Button onClick={() => answer(true)}>Yes</Button><Button onClick={() => answer(false)}>No</Button></div>}
      </>}
      actions={done ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button> : null}
    />
  );
}

export const CountTrainer = () => (
  <Series id="count" load={load} Item={Item} about={`Six squares. ${COUNT_RULE}`} />
);

