import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import openings, { type Opening } from '#openings';
import { back, go, store } from '../app';
import { posKey, START_FEN } from '../core/chess';
import { lineKey } from '../core/daily';
import { MOVE_SECONDS, pickReply, weakLines } from '../core/openingPractice';
import { buildLine, buildTree, type LineMove } from '../core/pgn';
import { pause, pausedAt, unpause } from '../core/paused';
import { recordLine, recordPosition } from '../core/record';
import { play } from '../core/sound';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback } from '../ui/common';
import { turnIn } from '../ui/TurnChip';
import { usePlanStep } from '../ui/PlanNext';
import '../styles/habits.css';

interface Props {
  opening: Opening;
  line: number | null;
  /** Practise mode: the line the opponent steers towards. */
  focus?: number;
  onRestart: () => void;
}

function Trainer({ opening, line, focus, onRestart }: Props) {
  const lines = useMemo(() => opening.lines.map((l) => buildLine(l.pgn)), [opening]);
  const tree = useMemo(() => buildTree(lines), [lines]);
  // Practice stays inside the lines already learned. With none learned it covers them all.
  const learnedTree = useMemo(() => {
    const known = lines.filter((_, i) => store.data.profile.lines[lineKey(opening.id, i)]?.learned);
    return known.length ? buildTree(known) : tree;
  }, [lines]);
  const focusTree = useMemo(() => (focus !== undefined && lines[focus] ? buildTree([lines[focus]]) : null), [lines, focus]);
  const learning = line !== null;
  // Asked once, after learning a line of an opening that is not saved yet.
  const [offer, setOffer] = useState(() => learning && !store.data.profile.repertoire.includes(opening.id));
  // The line left part way, taken up where it stood. Moves no longer in the lines are dropped.
  const keepAs = trainKey(opening.id, line, focus);
  const [from] = useState(() => {
    const kept = pausedAt(store.data.profile, keepAs);
    const at: LineMove[] = [];
    for (const u of kept?.moves ?? []) {
      const here = posKey(at.at(-1)?.after ?? START_FEN);
      const m = (learning ? [lines[line]![at.length]] : tree.get(here) ?? []).find((x) => x?.uci === u);
      if (!m) break;
      at.push(m);
    }
    return { path: at, flawless: kept?.flawless ?? true, missed: !!kept?.missed && at.length === kept.moves.length };
  });
  const [path, setPath] = useState<LineMove[]>(from.path);
  const [missed, setMissed] = useState(from.missed);
  const [hinted, setHinted] = useState(false);
  const [rev, setRev] = useState(0);
  const [note, setNote] = useState(() => from.path.findLast((m) => m.comment)?.comment ?? '');
  const [timedOut, setTimedOut] = useState(false);
  const flawless = useRef(from.flawless);
  const shownAt = useRef(Date.now());
  const saved = useRef(false);
  const plan = usePlanStep('opening');
  const drill = store.data.profile.openingDrill;
  const timed = !learning && !!drill?.timed;
  const [left, setLeft] = useState(MOVE_SECONDS);
  // With weak lines only, the opponent steers towards the lines not yet mastered.
  const weakTree = useMemo(() => {
    if (learning || focus !== undefined || !drill?.weak) return null;
    const weak = weakLines(store.data.profile, opening);
    return weak.length ? buildTree(weak.map((i) => lines[i]!)) : null;
  }, [lines]);

  const fen = path.length ? path[path.length - 1]!.after : START_FEN;
  const side = opening.side === 'white' ? 'w' : 'b';
  const mine = fen.split(' ')[1] === side;
  const options = learning ? (lines[line]![path.length] ? [lines[line]![path.length]!] : []) : (focusTree?.get(posKey(fen)) ?? weakTree?.get(posKey(fen)) ?? learnedTree.get(posKey(fen)) ?? []);
  const done = options.length === 0;
  const main = options[0];
  const cardId = `o:${opening.id}:${posKey(fen)}`;
  const data = () => {
    const known = tree.get(posKey(fen))!;
    return { kind: 'opening' as const, openingId: opening.id, fen, accept: known.map((m) => m.uci), main: main!.uci, comment: main!.comment };
  };

  const advance = (m: LineMove) => {
    play(m.san.includes('x') ? 'capture' : 'move');
    if (m.comment) setNote(m.comment);
    setPath((p) => [...p, m]);
    setMissed(false);
    setHinted(false);
    setTimedOut(false);
    shownAt.current = Date.now();
  };

  // Each move played is kept, and a miss with it.
  useEffect(() => {
    if (done) void unpause(store, keepAs);
    else if (path.length || missed) {
      void pause(store, keepAs, { fen: START_FEN, moves: path.map((m) => m.uci), flawless: flawless.current, missed });
    }
  }, [path.length, missed]);

  // The opponent replies on its own, choosing among known lines when practising.
  useEffect(() => {
    if (done || mine) return;
    const t = setTimeout(() => advance(pickReply(options, fen)), learning ? 650 : 300);
    return () => clearTimeout(t);
  }, [path.length]);

  useEffect(() => {
    if (!done || saved.current) return;
    saved.current = true;
    play('success');
    if (learning) {
      void recordLine(store, lineKey(opening.id, line), 'learned');
      return;
    }
    let matched = lines.map((l, i) => ({ i, l })).filter(({ l }) => posKey(l[l.length - 1]!.after) === posKey(fen));
    if (!matched.length) {
      const shared = (l: LineMove[]) => { let n = 0; while (n < path.length && l[n]?.uci === path[n]!.uci) n++; return n; };
      const best = Math.max(...lines.map(shared));
      matched = lines.map((l, i) => ({ i, l })).filter(({ l }) => shared(l) === best).slice(0, 1);
    }
    for (const { i } of matched) void recordLine(store, lineKey(opening.id, i), flawless.current ? 'clean' : 'missed');
  }, [done]);

  /** A wrong move, or in timed practice no move in time. */
  const miss = () => {
    play('fail');
    setRev((n) => n + 1);
    if (!learning && !missed) {
      flawless.current = false;
      void recordPosition(store, cardId, data(), { wrong: true, hint: hinted, ms: Date.now() - shownAt.current });
    }
    setMissed(true);
  };
  const missRef = useRef(miss);
  missRef.current = miss;

  const running = timed && mine && !done && !missed;
  useEffect(() => {
    if (!running) return;
    setLeft(MOVE_SECONDS);
    const tick = () => {
      const s = Math.ceil(MOVE_SECONDS - (Date.now() - shownAt.current) / 1000);
      setLeft(Math.max(0, s));
      if (s <= 0 && !document.hidden) { setTimedOut(true); missRef.current(); }
    };
    // Time away from the app does not count.
    const resume = () => { if (!document.hidden) shownAt.current = Date.now(); };
    const t = setInterval(tick, 200);
    document.addEventListener('visibilitychange', resume);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', resume); };
  }, [running, path.length]);

  const onMove = (uci: string) => {
    const hit = missed || learning ? (main!.uci === uci ? main : undefined) : (options.find((m) => m.uci === uci) ?? (tree.get(posKey(fen)) ?? []).find((m) => m.uci === uci));
    if (!hit) {
      setTimedOut(false);
      miss();
      return;
    }
    if (learning) void recordPosition(store, cardId, data(), null);
    else if (!missed) void recordPosition(store, cardId, data(), { wrong: false, hint: hinted, ms: Date.now() - shownAt.current });
    advance(hit);
  };

  const showArrow = !done && main && (learning || missed);
  const arrows = showArrow ? [{ from: main.from, to: main.to }]
    : hinted && mine && main ? [{ from: main.from, color: 'blue' as const }] : [];
  const unlearned = opening.lines.findIndex((_, i) => !store.data.profile.lines[lineKey(opening.id, i)]?.learned);
  const last = path[path.length - 1];

  const answer = (add: boolean) => {
    setOffer(false);
    if (add) void store.commit((tx) => {
      if (!tx.profile.repertoire.includes(opening.id)) tx.profile.repertoire = [...tx.profile.repertoire, opening.id];
    });
  };

  let panel;
  if (done && offer) {
    panel = <Feedback tone="good" title="Line learned">Add the {opening.name} to your repertoire? Your daily plan will build on it.</Feedback>;
  } else if (done) {
    panel = <Feedback tone="good" title={learning ? 'Line learned' : flawless.current ? 'Clean run' : 'Line finished'}>
      {learning ? 'Now play it from memory to lock it in.' : flawless.current ? 'Every move from memory.' : 'The moves you missed will come back in your reviews.'}
    </Feedback>;
  } else if (missed) {
    panel = <Feedback tone="bad" title={timedOut ? `Time ran out. Play ${main!.san}` : `Play ${main!.san}`}>{main!.comment || 'That is the move in your line.'}</Feedback>;
  } else if (learning) {
    panel = <Feedback title={mine ? `Play ${main!.san}` : undefined}>{mine ? main!.comment || note : note}</Feedback>;
  } else {
    panel = <Feedback>{note || 'Play your opening from memory.'}</Feedback>;
  }

  return (
    <BoardScreen
      title={opening.name} sub={learning ? `Learn: ${opening.lines[line]!.name}` : weakTree ? 'Practise weak lines' : 'Practise'}
      right={running ? <span class={`timer${left <= 3 ? ' timer-low' : ''}`} role="timer">{left} s</span> : undefined}
      onBack={() => back(`/opening/${opening.id}`)} turn={done ? undefined : turnIn(fen)}
      board={<Board sync={rev} fen={fen} orientation={opening.side} lastMove={last ? [last.from, last.to] : null}
        movable={!done && mine ? opening.side : false} onMove={onMove} arrows={arrows} />}
      panel={panel}
      actions={done && offer ? <>
        <Button onClick={() => answer(false)}>Not now</Button>
        <Button variant="primary" onClick={() => answer(true)}>Add to My openings</Button>
      </> : done ? <>
        {plan.complete ? <Button variant="primary" onClick={plan.next}>Continue plan</Button>
          : learning ? <>
            {unlearned >= 0 && <Button onClick={() => go(`/opening/${opening.id}/learn/${unlearned}`, true)}>Next line</Button>}
            <Button variant="primary" onClick={() => go(`/opening/${opening.id}/practise`, true)}>Practise</Button>
          </> : <>
            <Button onClick={() => back(`/opening/${opening.id}`)}>Done</Button>
            <Button variant="primary" onClick={onRestart}>Again</Button>
          </>}
      </> : <>
        <Button icon="refresh" onClick={onRestart}>Restart</Button>
        {!learning && <Button icon="hint" disabled={!mine || hinted || missed} onClick={() => setHinted(true)}>Hint</Button>}
      </>}
    />
  );
}

export const trainKey = (id: string, line: number | null, focus?: number) =>
  `open:${id}:${line === null ? `practise${focus === undefined ? '' : `:${focus}`}` : `learn:${line}`}`;

export function OpeningTrain({ id, line, focus }: { id: string; line: number | null; focus?: number }) {
  const [run, setRun] = useState(0);
  const opening = openings.find((o) => o.id === id);
  if (!opening || (line !== null && !opening.lines[line])) { go('/learn/openings', true); return null; }
  return <Trainer key={`${id}/${line}/${focus}/${run}`} opening={opening} line={line} focus={focus} onRestart={() => { void unpause(store, trainKey(id, line, focus)); setRun(run + 1); }} />;
}
