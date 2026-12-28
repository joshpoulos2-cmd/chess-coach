import { Chess } from 'chess.js';
import { useRef, useState } from 'preact/hooks';
import { parseUci, sanOf, tryMove } from '../../core/chess';
import { getEngine } from '../../core/engine';
import { isSafeCand, loadSafe, reasonFor, REASON_NAME, safeRound, whySafe, type ReasonCode, type SafeCand, type SafeItem } from '../../core/safety';
import { play } from '../../core/sound';
import { Board, type Arrow } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';

type Miss = ReasonCode | 'alarm';
/** What went wrong this round, for the summary. Cleared when a new round loads. */
let missed: Miss[] = [];

async function load(level: number): Promise<SafeItem[]> {
  const rows = await loadSafe();
  missed = [];
  const items = safeRound(rows, level, level >= 3 ? 8 : 10);
  if (!items.length) throw new Error('No positions were found for this level.');
  return items;
}

function summary() {
  if (!missed.length) return 'Nothing slipped past you.';
  const count = new Map<Miss, number>();
  for (const m of missed) count.set(m, (count.get(m) ?? 0) + 1);
  const danger = [...count].filter(([m]) => m !== 'alarm').map(([m, n]) => `${REASON_NAME[m as ReasonCode]}${n > 1 ? ` (${n})` : ''}`);
  const alarm = count.get('alarm');
  return [
    danger.length ? `You missed: ${danger.join(', ')}.` : '',
    alarm ? `${alarm} safe ${alarm === 1 ? 'move' : 'moves'} you called unsafe.` : '',
  ].filter(Boolean).join(' ');
}

const afterMove = (fen: string, uci: string) => {
  const c = new Chess(fen);
  tryMove(c, uci);
  return c.fen();
};
const arrowOf = (uci: string, color: Arrow['color']): Arrow => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), color });
const moveOf = (uci: string): [string, string] => [uci.slice(0, 2), uci.slice(2, 4)];
const COLORS = ['blue', 'yellow', 'green'] as const;

/** The refutation, or why the move holds. */
function verdict(fen: string, [uci, replies, pv]: SafeCand) {
  return replies ? reasonFor(fen, uci, pv!.split(' ')).text : whySafe(fen, uci);
}

function Item(p: ItemProps<SafeItem>) {
  return p.item.cands.length > 1 ? <Choose {...p} /> : <Judge {...p} />;
}

/** One move: safe or not, and if not, what punishes it. */
function Judge({ item, title, sub, onScore, onNext, nextLabel }: ItemProps<SafeItem>) {
  const cand = item.cands[0]!;
  const [uci, replies, pv = ''] = cand;
  const safe = isSafeCand(cand);
  const [phase, setPhase] = useState<'ask' | 'punish' | 'done'>('ask');
  const [result, setResult] = useState<{ ok: boolean; title: string } | null>(null);
  /** Plies of the refutation shown after the move; null until asked for. */
  const [ply, setPly] = useState<number | null>(null);
  const [rev, setRev] = useState(0);
  const [checking, setChecking] = useState(false);
  const color = item.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const them = color === 'white' ? 'black' : 'white';
  const san = sanOf(item.fen, uci);
  const after = afterMove(item.fen, uci);
  const line = pv ? pv.split(' ') : [];
  const code = () => reasonFor(item.fen, uci, line).code;

  const finish = (score: number, ok: boolean, heading: string) => {
    setResult({ ok, title: heading });
    setPhase('done');
    play(ok ? 'success' : 'fail');
    onScore(score, 2);
  };
  const answer = (saidSafe: boolean) => {
    if (saidSafe === safe) {
      if (safe) return finish(2, true, `Yes, ${san} is safe`);
      play('tick');
      return setPhase('punish');
    }
    missed.push(safe ? 'alarm' : code());
    finish(0, false, safe ? `${san} was safe` : `${san} is not safe`);
  };
  /** Whether an unlisted reply also costs the mover a pawn and a half. */
  const alsoPunishes = async (position: string) => {
    try {
      const sign = color === 'white' ? 1 : -1;
      const before = await getEngine().analyse(item.fen, { depth: 14 });
      const now = await getEngine().analyse(position, { depth: 13 });
      return (before.cp - now.cp) * sign >= 150;
    } catch {
      return false;
    }
  };
  const judging = useRef(false);
  const punish = async (reply: string) => {
    const c = new Chess(after);
    const m = tryMove(c, reply);
    if (!m || judging.current) return;
    judging.current = true;
    // Mating is always a punishment, listed or not. Anything else off the list is put to the engine.
    let ok = replies!.split(' ').includes(reply) || c.isCheckmate();
    if (!ok) {
      setChecking(true);
      ok = !c.isDraw() && await alsoPunishes(c.fen());
    }
    if (ok) return finish(2, true, `Yes, ${m.san} punishes it`);
    missed.push(code());
    setRev((n) => n + 1);
    finish(1, false, `Not ${m.san}. ${sanOf(after, line[0]!)} punishes it`);
  };
  const giveUp = () => {
    missed.push(code());
    finish(1, false, `${sanOf(after, line[0]!)} punishes it`);
  };

  // The position shown: before the question is answered, then after the move and along the line.
  let shown = item.fen;
  let last: [string, string] | null = null;
  if (phase !== 'ask') {
    shown = after;
    last = moveOf(uci);
    const c = new Chess(after);
    for (const u of line.slice(0, ply ?? 0)) { tryMove(c, u); shown = c.fen(); last = moveOf(u); }
  }
  const arrows = phase === 'ask' ? [arrowOf(uci, 'blue')]
    : phase === 'done' && !safe && !ply ? [arrowOf(line[0]!, 'red')] : [];
  const said = ply ? (() => {
    const c = new Chess(after);
    return line.slice(0, ply).map((u) => tryMove(c, u)?.san).join(' ');
  })() : '';

  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} turn={phase === 'ask' ? color : phase === 'punish' ? them : undefined}
      board={<Board sync={rev} fen={shown} orientation={color} lastMove={last} arrows={arrows}
        movable={phase === 'punish' && !checking ? them : false} onMove={(u) => void punish(u)} />}
      panel={phase === 'ask'
        ? <Feedback title={`Is ${san} safe?`}>{color === 'white' ? 'White' : 'Black'} is thinking of this move.<span class="source">{item.from}</span></Feedback>
        : phase === 'punish'
          ? checking ? <Feedback title="Checking">Looking at your reply.</Feedback> : <Feedback tone="good" title="Right, it is not safe">Now play the reply that punishes it.</Feedback>
          : <Feedback tone={result!.ok ? 'good' : 'bad'} title={result!.title}>
            {verdict(item.fen, cand)}{said && ` Line: ${said}.`}
          </Feedback>}
      actions={phase === 'ask' ? <>
        <Button onClick={() => answer(true)}>Safe</Button>
        <Button onClick={() => answer(false)}>Not safe</Button>
      </> : phase === 'punish' ? <Button disabled={checking} onClick={giveUp}>Show me</Button> : <>
        {line.length > 1 && <Button onClick={() => setPly((n) => ((n ?? 0) >= line.length ? null : (n ?? 0) + 1))}>
          {ply === null ? 'See the line' : ply >= line.length ? 'Start again' : 'Next move'}
        </Button>}
        <Button variant="primary" onClick={onNext}>{nextLabel}</Button>
      </>}
    />
  );
}

/** Two or three natural moves, one of them safe. */
function Choose({ item, title, sub, onScore, onNext, nextLabel }: ItemProps<SafeItem>) {
  const [chosen, setChosen] = useState<number | null>(null);
  /** The move whose outcome is on the board after answering. */
  const [look, setLook] = useState(0);
  const done = useRef(false);
  const color = item.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const sans = item.cands.map((c) => sanOf(item.fen, c[0]));
  const safe = item.cands.findIndex(isSafeCand);

  const choose = (i: number) => {
    if (done.current) return;
    done.current = true;
    setChosen(i);
    setLook(i);
    const ok = i === safe;
    if (!ok) {
      const [uci, , pv] = item.cands[i]!;
      missed.push(reasonFor(item.fen, uci, pv!.split(' ')).code);
    }
    play(ok ? 'success' : 'fail');
    onScore(ok ? 2 : 0, 2);
  };

  const cand = item.cands[look]!;
  const reply = cand[2]?.split(' ')[0];
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} turn={chosen === null ? color : undefined}
      board={chosen === null
        ? <Board fen={item.fen} orientation={color} arrows={item.cands.map((c, i) => arrowOf(c[0], COLORS[i]))} />
        : <Board fen={afterMove(item.fen, cand[0])} orientation={color} lastMove={moveOf(cand[0])}
          arrows={reply ? [{ from: parseUci(reply).from, to: parseUci(reply).to, color: 'red' }] : []} />}
      panel={chosen === null
        ? <Feedback title="Which move is safe?">Only one of these holds.<span class="source">{item.from}</span></Feedback>
        : <>
          <Feedback tone={chosen === safe ? 'good' : 'bad'} title={chosen === safe ? `Yes, ${sans[safe]} is safe` : `${sans[safe]} was the safe one`}>
            {sans[look]}: {verdict(item.fen, cand)}
          </Feedback>
          <div class="chips" role="group" aria-label="Show a move">
            {sans.map((s, i) => <button type="button" key={s} class={i === look ? 'on' : ''} aria-pressed={i === look} onClick={() => setLook(i)}>{s}{i === safe ? ' ✓' : ' ✗'}</button>)}
          </div>
        </>}
      actions={chosen === null
        ? sans.map((s, i) => <Button key={s} onClick={() => choose(i)}><i class={`safe-dot ${COLORS[i]}`} />{s}</Button>)
        : <Button variant="primary" onClick={onNext}>{nextLabel}</Button>}
    />
  );
}

export const SafeTrainer = () => (
  <Series id="safe" load={load} Item={Item} summary={summary}
    about="Real positions, checked by the engine in advance. Before you say safe, look at every check, capture and threat they have after the move." />
);
