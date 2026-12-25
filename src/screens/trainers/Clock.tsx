import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { store } from '../../app';
import { sanOf, tryMove } from '../../core/chess';
import { BUDGET, clockRound, clockScore, DESERVES, loadClock, POSITIONS, timeVerdict, wellSpent, type Answer, type ClockRow } from '../../core/clockDrill';
import { play } from '../../core/sound';
import { recordRound } from '../../core/trainers';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback, List, Loading, Row } from '../../ui/common';
import { leave, Record, useTrainer } from '../../ui/Round';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const sideOf = (fen: string) => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

interface Done extends Answer { row: ClockRow; played: string | null }

export function ClockTrainer() {
  const { level } = useTrainer('clock');
  const [phase, setPhase] = useState<'intro' | 'loading' | 'run' | 'done'>('intro');
  const [rows, setRows] = useState<ClockRow[]>([]);
  const [done, setDone] = useState<Done[]>([]);
  const [left, setLeft] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState('');
  /** When the set runs out and when the position on screen appeared. */
  const times = useRef({ end: 0, shown: 0, level: 1 });
  const answers = useRef<Done[]>([]);

  const finish = (all: Done[]) => {
    setDone(all);
    setPhase('done');
    const score = clockScore(all);
    void recordRound(store, 'clock', score, POSITIONS * 2);
    play(score >= POSITIONS ? 'success' : 'fail');
  };

  const start = () => {
    setPhase('loading');
    setError('');
    loadClock().then((all) => {
      const set = clockRound(all);
      answers.current = [];
      const budget = BUDGET[level - 1]!;
      times.current = { end: Date.now() + budget * 1000, shown: Date.now(), level };
      setRows(set); setDone([]); setOpen(null); setLeft(budget); setPhase('run');
    }, (e: Error) => { setError(e.message); setPhase('intro'); });
  };

  useEffect(() => {
    if (phase !== 'run') return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((times.current.end - Date.now()) / 1000));
      setLeft(s);
      if (s || answers.current.length === rows.length) return;
      // Out of time: what is left counts as not answered.
      clearInterval(t);
      const spent = (Date.now() - times.current.shown) / 1000;
      finish([...answers.current, ...rows.slice(answers.current.length).map((row, i): Done => (
        { row, played: null, critical: !!row[1], right: false, seconds: i ? 0 : spent }))]);
    }, 200);
    return () => clearInterval(t);
  }, [phase]);

  if (phase === 'run') {
    const row = rows[done.length]!;
    const [fen, critical, moves, from] = row;
    const move = (uci: string) => {
      const c = new Chess(fen);
      if (!tryMove(c, uci) || answers.current.length !== done.length) return;
      const now = Date.now();
      answers.current = [...answers.current, {
        row, played: uci, critical: !!critical, right: moves.split(' ').includes(uci) || c.isCheckmate(), seconds: (now - times.current.shown) / 1000,
      }];
      times.current.shown = now;
      play('move');
      if (answers.current.length === rows.length) finish(answers.current);
      else setDone(answers.current);
    };
    return (
      <BoardScreen
        title="Use your clock" sub={`${done.length + 1} of ${rows.length} · Level ${times.current.level}`} onBack={leave} right={mmss(left)}
        board={<Board key={done.length} fen={fen} orientation={sideOf(fen)} movable={sideOf(fen)} onMove={move} />}
        panel={<Feedback title={`${sideOf(fen) === 'white' ? 'White' : 'Black'} to move`}>
          Is this a moment to think, or to get on with it? {rows.length - done.length} {rows.length - done.length === 1 ? 'position' : 'positions'} and {mmss(left)} left.
          <span class="source">{from}</span>
        </Feedback>}
        actions={null}
      />
    );
  }

  if (phase === 'done') {
    const score = clockScore(done);
    const item = open === null ? done[0]! : done[open]!;
    const [fen, critical, moves] = item.row;
    const good = moves.split(' ');
    const describe = (a: Done) => {
      const v = timeVerdict(a);
      const spent = a.seconds ? `${Math.max(1, Math.round(a.seconds))}s` : 'not reached';
      const time = !a.seconds ? '' : v === 'more' ? ', deserved more' : v === 'less' ? ', deserved less' : wellSpent(a) ? ', time well judged' : '';
      return `${spent}, ${a.played ? (a.right ? 'right' : 'wrong') : 'no move'}${time}`;
    };
    const names = good.slice(0, 3).map((u) => sanOf(fen, u)).join(', ');
    const where = (v: 'more' | 'less') => done.flatMap((a, i) => (a.seconds && timeVerdict(a) === v ? [i + 1] : []));
    const more = where('more'), less = where('less');
    const nums = (l: number[]) => `${l.length === 1 ? 'number' : 'numbers'} ${l.join(', ')}`;
    return (
      <BoardScreen
        title="Use your clock" sub={`${score} of ${POSITIONS * 2}`} onBack={leave}
        board={<Board fen={fen} orientation={sideOf(fen)}
          arrows={good.slice(0, critical ? 1 : 3).map((u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), color: 'green' as const }))} />}
        panel={<>
          <Feedback tone={score >= POSITIONS ? 'good' : 'info'} title={`${done.filter((a) => a.right).length} of ${POSITIONS} moves right`}>
            {more.length ? `Deserved more time: ${nums(more)}. ` : ''}{less.length ? `Deserved less: ${nums(less)}. ` : ''}
            {!more.length && !less.length && done.every((a) => a.seconds) ? 'Your time went where it was needed. ' : ''}
            {done.some((a) => !a.seconds) ? 'You ran out of time. ' : ''}
            A quiet position is worth about {DESERVES.quiet} seconds, a critical one about {DESERVES.critical}.
          </Feedback>
          <p class="muted small">
            Position {(open ?? 0) + 1}: {critical ? `only ${names} was good.` : `several moves were fine, ${names} among them.`}
            {item.played && !item.right ? ` You played ${sanOf(fen, item.played)}.` : ''}
          </p>
          <List>
            {done.map((a, i) => (
              <Row key={i} title={`${i + 1}. ${a.critical ? 'Critical' : 'Quiet'}`} sub={describe(a)} chevron={false}
                trail={(open ?? 0) === i ? 'Shown' : 'Show'} onClick={() => setOpen(i)} />
            ))}
          </List>
        </>}
        actions={<>
          <Button onClick={leave}>Practice</Button>
          <Button variant="primary" onClick={start}>Again</Button>
        </>}
      />
    );
  }

  return (
    <BoardScreen
      title="Use your clock" onBack={leave} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
      panel={phase === 'loading' ? <Loading text="Finding positions" /> : <>
        {error ? <Feedback tone="warn" title="Could not start">{error}</Feedback>
          : <Feedback title="Spend time where it matters">
            Six positions, one clock. Some are quiet, where many moves are fine. Some are critical, with only one. A point for the move and a point for the time.
          </Feedback>}
        <Record id="clock" pick />
      </>}
      actions={phase === 'loading' ? null : <Button variant="primary" onClick={start}>Start</Button>}
    />
  );
}
