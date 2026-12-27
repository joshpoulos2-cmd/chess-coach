import patterns, { type Pattern } from '#patterns';
import { Chess } from 'chess.js';
import { useEffect, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { tryMove } from '../core/chess';
import { levelFor } from '../core/elo';
import { findPattern, mateIn, patternQueue, patternState, recordPattern } from '../core/patterns';
import { play } from '../core/sound';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback, Page } from '../ui/common';
import { LEVEL_NAME, LEVELS } from '../ui/level';
import { MiniBoard } from '../ui/MiniBoard';
import { PatternSolve } from '../ui/PatternSolve';
import { SpeakButton, Spoken } from '../ui/Speak';
import { Terms } from '../ui/Terms';

const STATE = { new: 'Not tried', learning: 'Learning', known: 'Known' };

export function Patterns() {
  const { data } = useStore();
  const level = levelFor(data.profile.elo.puzzle);
  const known = patterns.filter((p) => patternState(data, p.id) === 'known').length;
  const due = patternQueue(data, level, patterns.length).filter((p) => patternState(data, p.id) !== 'new').length;
  return (
    <Page title="Checkmate patterns" back={() => back('/learn/lessons')}>
      <p class="muted">Learn each mate by name, then solve them from memory. Ones you miss come back sooner.</p>
      <Button variant="primary" onClick={() => go('/patterns/train')}>{due ? `Train, ${due} due` : 'Train from memory'}</Button>
      <p class="muted small">{known} of {patterns.length} known</p>
      {LEVELS.map((n) => {
        const list = patterns.filter((p) => p.level === n);
        if (!list.length) return null;
        return (
          <section class="section" key={n}>
            <h3>{n}. {LEVEL_NAME[n]}</h3>
            <div class="cards">
              {list.map((p) => {
                const st = patternState(data, p.id);
                return (
                  <button type="button" class="pattern-card" key={p.id} onClick={() => go(`/pattern/${p.id}`)}>
                    <MiniBoard fen={p.fen} />
                    <b>{p.name}</b>
                    <span class={`chip${st === 'known' ? ' good' : ''}`}>{STATE[st]}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </Page>
  );
}

/** The longer lesson, below the one-line idea. */
function PatternWords({ pattern }: { pattern: Pattern }) {
  return (
    <>
      {pattern.how && <div class="feedback why"><strong>How it works</strong><p><Terms text={pattern.how} before={[pattern.idea]} /></p></div>}
      {pattern.spot && <div class="feedback why"><strong>Look for it a move or two early</strong>{pattern.spot.map((line) => <p key={line}>{line}</p>)}</div>}
    </>
  );
}

/** One pattern: watch the mate, then try it. */
function Study({ pattern }: { pattern: Pattern }) {
  const [at, setAt] = useState<{ ply: number; fen: string; last: [string, string] | null }>({ ply: 0, fen: pattern.fen, last: null });
  const [playing, setPlaying] = useState(false);
  const [trying, setTrying] = useState(false);
  const color = pattern.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const done = at.ply >= pattern.line.length;

  useEffect(() => {
    if (!playing || done) return;
    const t = setTimeout(() => {
      const c = new Chess(at.fen);
      const m = tryMove(c, pattern.line[at.ply]!);
      if (!m) return setPlaying(false);
      play(m.captured ? 'capture' : 'move');
      setAt({ ply: at.ply + 1, fen: c.fen(), last: [m.from, m.to] });
    }, at.ply ? 900 : 350);
    return () => clearTimeout(t);
  }, [playing, at.ply]);

  if (trying) {
    return (
      <PatternSolve pattern={pattern} title="Checkmate patterns" sub="Solve from memory" onBack={() => setTrying(false)}
        onResult={(a) => void recordPattern(store, pattern.id, a)} onNext={() => setTrying(false)} nextLabel="Done" />
    );
  }
  const watch = () => { setAt({ ply: 0, fen: pattern.fen, last: null }); setPlaying(true); };
  const text = done ? pattern.why : pattern.idea;
  return (
    <BoardScreen title={pattern.name} sub={mateIn(pattern) === 1 ? 'Mate in one' : `Mate in ${mateIn(pattern)}`}
      onBack={() => back('/patterns')} right={<SpeakButton />}
      board={<Board fen={at.fen} lastMove={at.last} orientation={color} />}
      panel={<><Feedback title={done ? 'Why it is mate' : 'The idea'}><Terms key={text} text={text} /></Feedback><Spoken text={text} /><PatternWords pattern={pattern} /></>}
      actions={<>
        <Button onClick={watch}>{playing ? 'Watch again' : 'Show the mate'}</Button>
        <Button variant="primary" onClick={() => setTrying(true)}>Try it</Button>
      </>} />
  );
}

export function PatternPage({ id }: { id: string }) {
  const pattern = findPattern(id);
  if (!pattern) { go('/patterns', true); return null; }
  return <Study key={id} pattern={pattern} />;
}

export function PatternTrainer() {
  const [queue, setQueue] = useState(() => patternQueue(store.data, levelFor(store.data.profile.elo.puzzle)));
  const [i, setI] = useState(0);
  const [clean, setClean] = useState(0);
  const leave = () => back('/patterns');
  const pattern = queue[i];
  const again = () => { setQueue(patternQueue(store.data, levelFor(store.data.profile.elo.puzzle))); setI(0); setClean(0); };

  if (!pattern) {
    const more = patternQueue(store.data, levelFor(store.data.profile.elo.puzzle)).length;
    return (
      <BoardScreen title="Checkmate patterns" onBack={leave} board={<div class="board" />}
        panel={queue.length
          ? <Feedback tone="good" title="Set done">{clean} of {queue.length} solved first time, without a hint.</Feedback>
          : <Feedback title="Nothing due">You have tried every pattern. They come back here when it is time to see them again.</Feedback>}
        actions={<>
          {more > 0 && <Button onClick={again}>Another set</Button>}
          <Button variant="primary" onClick={leave}>Done</Button>
        </>} />
    );
  }
  return (
    <PatternSolve key={pattern.id} pattern={pattern} title="Checkmate patterns" sub={`${i + 1} of ${queue.length}`} onBack={leave}
      onResult={(a) => { if (!a.wrong && !a.hint) setClean((n) => n + 1); void recordPattern(store, pattern.id, a); }}
      onNext={() => setI(i + 1)} />
  );
}
