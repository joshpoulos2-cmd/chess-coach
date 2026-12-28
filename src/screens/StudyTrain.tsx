/** Play a chapter's lines. New positions are shown first; known ones are played from memory and reviewed later. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, store } from '../app';
import { listPlace, pause, pausedAt, unpause } from '../core/paused';
import { recordPosition } from '../core/record';
import { play } from '../core/sound';
import { fenAt, movesTo, nodeAt, positions, trainLines, yourPly, type Chapter, type Study } from '../core/study';
import { cardData, cardId, countTraining } from '../core/studyStore';
import { posKey } from '../core/chess';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback } from '../ui/common';
import { turnIn } from '../ui/TurnChip';

function Trainer({ study, chapter, onAgain }: { study: Study; chapter: Chapter; onAgain: () => void }) {
  const lines = useMemo(() => trainLines(chapter), []);
  const known = useMemo(() => positions(chapter), []);
  const keepAs = `study:${study.id}/${chapter.id}`;
  // Names each line by its moves, so that a chapter since edited starts afresh.
  const names = useMemo(() => lines.map((l) => movesTo(chapter, l).map((m) => m.uci).join(' ')), []);
  // All lines finished is never kept.
  const [from] = useState(() => listPlace(pausedAt(store.data.profile, keepAs), names.slice(0, -1)));
  const [line, setLine] = useState(from?.n ?? 0);
  const [ply, setPly] = useState(0);
  const [missed, setMissed] = useState('');
  const [hinted, setHinted] = useState(false);
  const [rev, setRev] = useState(0);
  const [score, setScore] = useState({ asked: from?.asked ?? 0, right: from?.found ?? 0 });
  const shownAt = useRef(Date.now());
  const counted = useRef(false);
  const leave = () => back(`/studies/${study.id}/${chapter.id}`);

  const path = lines[line] ?? [];
  const done = ply >= path.length;
  const here = path.slice(0, ply);
  const fen = fenAt(chapter, here);
  const mine = !done && yourPly(chapter, ply);
  const next = done ? null : nodeAt(chapter, path.slice(0, ply + 1)) as ReturnType<typeof movesTo>[number];
  const previous = movesTo(chapter, here).at(-1);
  const id = cardId(chapter.id, fen);
  // Decided on arrival: a position with no card yet is shown before it is asked.
  const isNew = useMemo(() => !store.data.cards[id], [line, ply]);
  const finished = done && line === lines.length - 1;

  const advance = () => {
    play(next!.san.includes('x') ? 'capture' : 'move');
    setPly(ply + 1);
    setMissed('');
    setHinted(false);
    shownAt.current = Date.now();
  };

  useEffect(() => {
    if (done || mine) return;
    const t = setTimeout(advance, previous?.comment ? 1200 : 350);
    return () => clearTimeout(t);
  }, [line, ply]);

  useEffect(() => {
    if (!finished || counted.current) return;
    counted.current = true;
    play('success');
    void countTraining(store);
    void unpause(store, keepAs);
  }, [finished]);

  useEffect(() => {
    if (done && !finished) void pause(store, keepAs, { fen: chapter.start, moves: names.slice(0, line + 1), n: line + 1, found: score.right, asked: score.asked });
  }, [done]);

  const onMove = (uci: string) => {
    const data = cardData(study.id, chapter.id, known.get(posKey(fen))!);
    const attempt = (wrong: boolean) => ({ wrong, hint: hinted, ms: Date.now() - shownAt.current });
    if (uci !== next!.uci) {
      setRev(rev + 1);
      // A move from another of your lines is not a mistake.
      if (data.accept.includes(uci)) return setMissed(`You have that move too. This line plays ${next!.san}.`);
      play('fail');
      if (!isNew && !missed) {
        void recordPosition(store, id, data, attempt(true));
        setScore((s) => ({ ...s, asked: s.asked + 1 }));
      }
      return setMissed(`Play ${next!.san}.`);
    }
    if (isNew) void recordPosition(store, id, data, null);
    else if (!missed.startsWith('Play ')) {
      void recordPosition(store, id, data, attempt(false));
      setScore((s) => ({ asked: s.asked + 1, right: s.right + 1 }));
    }
    advance();
  };

  const note = previous?.comment ?? (ply === 0 ? chapter.root.comment ?? '' : '');
  const show = mine && (isNew || missed.startsWith('Play '));
  const panel = finished
    ? <Feedback tone="good" title="Chapter done">
      {score.asked ? `${score.right} of ${score.asked} moves from memory. ` : 'You have seen every move once. Run it again to play it from memory. '}
      {note}
    </Feedback>
    : done ? <Feedback tone="good" title="Line done">{note}</Feedback>
    : missed ? <Feedback tone={missed.startsWith('Play ') ? 'bad' : 'warn'} title={missed}>{show ? next!.comment : ''}</Feedback>
    : mine && isNew ? <Feedback title={`New: play ${next!.san}`}>{next!.comment || note}</Feedback>
    : <Feedback>{note}</Feedback>;

  return (
    <BoardScreen
      title={chapter.name} sub={lines.length > 1 ? `Line ${line + 1} of ${lines.length}` : 'Train'} onBack={leave} turn={done ? undefined : turnIn(fen)}
      board={<Board scene={line} sync={rev} fen={fen} orientation={chapter.side} movable={mine ? chapter.side : false} onMove={onMove}
        lastMove={previous ? [previous.uci.slice(0, 2), previous.uci.slice(2, 4)] : null}
        arrows={show ? [{ from: next!.uci.slice(0, 2), to: next!.uci.slice(2, 4) }]
          : hinted && mine ? [{ from: next!.uci.slice(0, 2), color: 'blue' }]
          : nodeAt(chapter, here).shapes && !mine ? nodeAt(chapter, here).shapes : []} />}
      panel={panel}
      actions={finished ? <>
        <Button onClick={leave}>Done</Button>
        <Button variant="primary" onClick={onAgain}>Again</Button>
      </> : done ? <Button variant="primary" onClick={() => { setLine(line + 1); setPly(0); }}>Next line</Button>
        : <Button icon="hint" disabled={!mine || hinted || show} onClick={() => setHinted(true)}>Hint</Button>}
    />
  );
}

export function StudyTrain({ study, chapter }: { study: Study; chapter: Chapter }) {
  const [run, setRun] = useState(0);
  if (!trainLines(chapter).length) {
    return (
      <BoardScreen title={chapter.name} onBack={() => back(`/studies/${study.id}/${chapter.id}`)} board={<div class="board" />}
        panel={<Feedback title="Nothing to train">Add at least one move for {chapter.side === 'white' ? 'White' : 'Black'} first.</Feedback>}
        actions={<Button onClick={() => back(`/studies/${study.id}/${chapter.id}`)}>Back</Button>} />
    );
  }
  const again = () => { void unpause(store, `study:${study.id}/${chapter.id}`); setRun(run + 1); };
  return <Trainer key={run} study={study} chapter={chapter} onAgain={again} />;
}
