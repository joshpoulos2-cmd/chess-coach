import type { ComponentChildren, JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { recordRound, setLevel, statOf, trainerDef, type TrainerId } from '../core/trainers';
import type { RoundResult } from '../core/types';
import { play } from '../core/sound';
import { Board } from './Board';
import { BoardScreen, Button, Feedback, Loading } from './common';

export const leave = () => back('/practice');

export function useTrainer(id: TrainerId) {
  const def = trainerDef(id)!;
  const stat = statOf(useStore().data.profile.trainers?.[id]);
  return { def, stat, level: Math.min(stat.level, def.max) };
}

const passed = (r: RoundResult) => r.total > 0 && r.score * 2 >= r.total;
export const resultText = (r: RoundResult, holdout = false) =>
  `${holdout ? (r.score ? 'Held' : 'Lost') : `${r.score}/${r.total}`} at level ${r.level}`;

/** Level, best and recent results, under the board before and after a round. */
export function Record({ id, pick, holdout }: { id: TrainerId; pick?: boolean; holdout?: boolean }) {
  const { def, stat, level } = useTrainer(id);
  return (
    <div class="record">
      {pick && (
        <div class="levelpick">
          <Button label="Easier" disabled={level <= 1} onClick={() => void setLevel(store, id, level - 1)}>−</Button>
          <p><strong>Level {level} of {def.max}</strong><span>{def.levels[level - 1]}</span></p>
          <Button label="Harder" disabled={level >= def.max} onClick={() => void setLevel(store, id, level + 1)}>+</Button>
        </div>
      )}
      {stat.best && (!holdout || stat.best.score > 0) && <p class="muted">Best: {resultText(stat.best, holdout)}.</p>}
      {stat.recent.length > 1 && (
        <ol class="recent" aria-label="Recent results, newest first">
          {stat.recent.slice(0, 8).map((r) => (
            <li key={r.t} class={passed(r) ? 'good' : ''} title={resultText(r, holdout)}>
              {holdout ? (r.score ? '✓' : '✗') : `${r.score}/${r.total}`}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export interface ItemProps<T> {
  item: T; level: number; title: string; sub: string;
  /** Once, when the answer is in: points won and points there were. */
  onScore: (score: number, total: number) => void;
  onNext: () => void; nextLabel: string;
}

/** A round of several questions: an intro, one screen per question, then the result. */
export function Series<T>({ id, about, load, Item, summary }: {
  id: TrainerId; about: ComponentChildren;
  /** Said under the score, about the round just played. */
  summary?: () => ComponentChildren;
  load: (level: number) => Promise<T[]>;
  Item: (p: ItemProps<T>) => JSX.Element;
}) {
  const { def, level } = useTrainer(id);
  const [state, set] = useState<{ phase: 'intro' | 'loading' | 'run' | 'done'; items: T[]; at: number; level: number; round: number }>(
    { phase: 'intro', items: [], at: 0, level, round: 0 });
  // A ref, so a screen that moves on by itself cannot read a stale total.
  const tally = useRef({ score: 0, total: 0 });
  const [error, setError] = useState('');

  const start = () => {
    setError('');
    tally.current = { score: 0, total: 0 };
    set((s) => ({ ...s, phase: 'loading', level, round: s.round + 1 }));
    load(level).then(
      (items) => set((s) => ({ ...s, phase: 'run', items, at: 0 })),
      (e: Error) => { setError(e.message); set((s) => ({ ...s, phase: 'intro' })); });
  };
  const next = () => {
    if (state.at + 1 < state.items.length) return set((s) => ({ ...s, at: s.at + 1 }));
    const { score, total } = tally.current;
    void recordRound(store, id, score, total);
    play(score * 2 >= total ? 'success' : 'fail');
    set((s) => ({ ...s, phase: 'done' }));
  };

  if (state.phase === 'run') {
    const item = state.items[state.at]!;
    return (
      <Item key={`${state.round}-${state.at}`} item={item} level={state.level} title={def.title}
        sub={`${state.at + 1} of ${state.items.length} · Level ${state.level}`}
        onScore={(score, total) => { tally.current.score += score; tally.current.total += total; }}
        onNext={next} nextLabel={state.at + 1 < state.items.length ? 'Next' : 'See result'} />
    );
  }
  const { score, total } = tally.current;
  const share = total ? score / total : 0;
  return (
    <BoardScreen
      title={def.title} onBack={leave} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
      panel={state.phase === 'loading' ? <Loading text="Finding positions" /> : <>
        {error ? <Feedback tone="warn" title="Could not start">{error}</Feedback>
          : state.phase === 'done'
            ? <Feedback tone={share >= 0.5 ? 'good' : 'info'} title={`${score} of ${total}`}>
              {level > state.level ? `Up to level ${level}.` : level < state.level ? `Back to level ${level}.` : `Staying at level ${level}.`}
              {summary && <> {summary()}</>}
            </Feedback>
            : <Feedback title={def.sub}>{about}</Feedback>}
        <Record id={id} pick={!error} />
      </>}
      actions={state.phase === 'loading' ? null : <>
        {state.phase === 'done' && <Button onClick={leave}>Trainers</Button>}
        <Button variant="primary" onClick={start}>{state.phase === 'done' ? 'Again' : 'Start'}</Button>
      </>}
    />
  );
}
