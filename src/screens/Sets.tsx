import { useEffect, useRef, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { fetchPuzzle, loadIndex } from '../core/puzzleData';
import { newId, recordPuzzle, recordRetry, seenPuzzles } from '../core/record';
import { targetRating } from '../core/select';
import { addPass, clock, compare, newSet, SET_LIMIT } from '../core/sets';
import { themeLabel } from '../core/stats';
import { THEMES } from '../core/themes';
import type { Puzzle, PuzzleSet } from '../core/types';
import { Board } from '../ui/Board';
import { Button, List, Page, Row, Segmented } from '../ui/common';
import { MissList, MissView } from '../ui/Misses';
import { PuzzleShell, ScoreCard } from '../ui/PuzzleShell';
import { PuzzleSolver } from '../ui/PuzzleSolver';

type Level = -300 | 0 | 200;
const nameOf = (theme: string) => (theme ? themeLabel(theme) : 'Mixed themes');

async function gather(theme: string, level: Level, count: number): Promise<Puzzle[]> {
  const { profile, log } = store.data;
  const seen = seenPuzzles(log);
  const found = new Map<string, Puzzle>();
  for (let i = 0; i < count * 2 && found.size < count; i++) {
    const p = await fetchPuzzle({ target: targetRating(profile.elo.puzzle) + level, themes: theme ? [theme] : undefined, seen });
    seen.add(p.id);
    found.set(p.id, p);
  }
  return [...found.values()].sort((a, b) => a.rating - b.rating);
}

const keep = (set: PuzzleSet) => store.commit((tx) => {
  const sets = tx.profile.sets ?? [];
  tx.profile.sets = sets.some((s) => s.id === set.id) ? sets.map((s) => (s.id === set.id ? set : s)) : [...sets, set].slice(-SET_LIMIT);
});

/** One go through a set. A first go teaches; a timed pass is strict and moves straight on. */
function Run({ set, timed, onDone, onQuit }: { set: PuzzleSet; timed: boolean; onDone: (ok: number, ms: number, missed: Puzzle[]) => void; onQuit: () => void }) {
  // Both kinds of go are kept: the first in setRun, a timed pass with its saved set.
  const [from] = useState(() => (timed ? set.going
    : store.data.profile.setRun?.set.id === set.id ? store.data.profile.setRun : undefined));
  const [i, setI] = useState(from?.next ?? 0);
  const tally = useRef({ ok: from?.ok ?? 0, ms: from?.ms ?? 0, missed: set.puzzles.filter((p) => from?.missed.includes(p.id)) });
  const puzzle = set.puzzles[i]!;
  const last = i + 1 === set.puzzles.length;
  const at = (n: number, spent: number) => ({
    next: n, ok: tally.current.ok, ms: tally.current.ms, spent, missed: tally.current.missed.map((p) => p.id),
  });
  const spentRef = useRef(from?.spent ?? 0);
  const answered = useRef(false);
  const goingTo = (going: PuzzleSet['going']) => store.commit((tx) => {
    tx.profile.sets = tx.profile.sets?.map((s) => (s.id === set.id ? { ...s, going } : s));
  });
  const next = () => {
    if (last) return onDone(tally.current.ok, tally.current.ms, tally.current.missed);
    spentRef.current = 0;
    answered.current = false;
    setI(i + 1);
  };
  return (
    <PuzzleSolver
      key={puzzle.id} puzzle={puzzle} strict={timed} revealTheme={!timed} title={nameOf(set.theme)}
      sub={`${i + 1} of ${set.puzzles.length}${timed ? ', timed' : ''}`} onBack={onQuit}
      spent={timed ? spentRef.current : undefined}
      // The time runs only while the set is open, and what is on this puzzle already is kept.
      onSpent={timed ? (ms) => { if (!answered.current) { spentRef.current = ms; void goingTo(at(i, ms)); } } : undefined}
      onResult={(r) => {
        const ok = !r.wrong && !r.hint;
        const t = tally.current;
        t.ms += r.ms;
        if (ok) t.ok++;
        else t.missed.push(puzzle);
        answered.current = true;
        if (timed) {
          void recordRetry(store, puzzle, ok, r.ms);
          // The last one finishes the pass at once, before "See results".
          if (last) void keep(addPass({ ...set, going: undefined }, { t: Date.now(), ms: t.ms, ok: t.ok }));
          else void goingTo(at(i + 1, 0));
        } else {
          void recordPuzzle(store, puzzle, { ok, ms: r.ms, mode: 'set' });
          void store.commit((tx) => {
            tx.profile.setRun = last ? undefined : { set, ...at(i + 1, 0) };
          });
        }
      }}
      onNext={next} nextLabel={last ? 'See results' : 'Next'}
    />
  );
}

interface Result { set: PuzzleSet; timed: boolean; ok: number; ms: number; missed: Puzzle[] }

export function Sets() {
  const { profile } = useStore().data;
  const sets = profile.sets ?? [];
  const [themes, setThemes] = useState<string[]>([]);
  const [theme, setTheme] = useState('');
  const [level, setLevel] = useState<Level>(0);
  const [count, setCount] = useState(10);
  const [run, setRun] = useState<{ set: PuzzleSet; timed: boolean } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [going, setGoing] = useState<Puzzle | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    loadIndex().then((x) => alive.current && setThemes(Object.keys(THEMES).filter((t) => x.available.includes(t))), () => {});
    return () => { alive.current = false; };
  }, []);

  const start = () => {
    setBusy(true);
    setError('');
    gather(theme, level, count).then(
      (puzzles) => {
        if (!alive.current) return;
        setBusy(false);
        // A new set takes the place of one left part way.
        void store.commit((tx) => { tx.profile.setRun = undefined; });
        setRun({ set: newSet(newId(), theme, puzzles), timed: false });
      },
      (e: Error) => { if (!alive.current) return; setBusy(false); setError(e.message); });
  };

  const done = (ok: number, ms: number, missed: Puzzle[]) => {
    const { set, timed } = run!;
    // A timed pass was recorded with its last answer.
    const after = timed ? store.data.profile.sets?.find((s) => s.id === set.id) ?? set : set;
    setRun(null);
    setResult({ set: after, timed, ok, ms, missed });
  };

  if (going) return <MissView puzzle={going} onDone={() => setGoing(null)} />;
  if (run) return <Run key={`${run.set.id}-${run.set.passes.length}-${run.timed}`} set={run.set} timed={run.timed} onDone={done} onQuit={() => setRun(null)} />;

  if (result) {
    const { set, timed, ok, ms, missed } = result;
    const saved = sets.some((s) => s.id === set.id);
    const again = () => {
      const now = store.data.profile.sets?.find((s) => s.id === set.id) ?? set;
      if (!saved) void keep(now);
      setResult(null);
      setResult(null);
      setRun({ set: now, timed: true });
    };
    const full = !saved && sets.length >= SET_LIMIT;
    return (
      <PuzzleShell
        title={nameOf(set.theme)} sub="Results" onBack={() => setResult(null)}
        board={<Board fen={set.puzzles.at(-1)!.fen} orientation="white" />}
        head={<strong>{ok} of {set.puzzles.length} right first time{timed ? ` in ${clock(ms)}` : ''}</strong>}
        say={<>
          <p>{timed ? compare(set.passes) : full ? `You have ${SET_LIMIT} saved sets. Remove one to time this one.` : 'Time it to save this set and repeat the same puzzles.'}</p>
        </>}
        card={missed.length ? <MissList missed={missed} onOpen={setGoing} /> : <ScoreCard />}
        actions={<>
          <Button onClick={() => setResult(null)}>Done</Button>
          <Button variant="primary" disabled={full} onClick={again}>{timed ? 'Run again' : 'Time it'}</Button>
        </>}
      />
    );
  }

  return (
    <Page title="Custom sets" back={() => back('/puzzles')}>
      {profile.setRun && (
        <section class="panel">
          <h2>{nameOf(profile.setRun.set.theme)}</h2>
          <p class="muted">First go, {profile.setRun.next} of {profile.setRun.set.puzzles.length} done</p>
          <Button variant="primary" block onClick={() => setRun({ set: profile.setRun!.set, timed: false })}>Continue</Button>
        </section>
      )}
      {sets.filter((s) => s.going).map((s) => (
        <section class="panel" key={s.id}>
          <h2>{nameOf(s.theme)}</h2>
          <p class="muted">Timed pass, {s.going!.next} of {s.puzzles.length} done. The clock stops while you are away.</p>
          <Button variant="primary" block onClick={() => setRun({ set: s, timed: true })}>Continue timed pass</Button>
        </section>
      ))}
      <section class="panel">
        <h2>New set</h2>
        <label class="field">
          <span>Theme</span>
          <select value={theme} onChange={(e) => setTheme(e.currentTarget.value)}>
            <option value="">Mixed themes</option>
            {themes.map((t) => <option key={t} value={t}>{themeLabel(t)}</option>)}
          </select>
        </label>
        <Segmented label="Difficulty" value={level} onChange={setLevel} options={[[-300, 'Easier'], [0, 'Normal'], [200, 'Harder']]} />
        <Segmented label="Number of puzzles" value={count} onChange={setCount} options={[[5, '5'], [10, '10'], [20, '20']]} />
        {error && <p class="muted">{error}</p>}
        <Button variant="primary" block disabled={busy} onClick={start}>{busy ? 'Finding puzzles' : 'Start set'}</Button>
        <p class="muted small">This does not change your Elo. Solve it once with help, then repeat the same puzzles against the clock.</p>
      </section>
      {sets.length > 0 && (
        <section class="panel">
          <h2>Saved sets</h2>
          {[...sets].reverse().map((s) => {
            const latest = s.passes.at(-1);
            const best = s.passes.filter((p) => p.ok === s.puzzles.length).reduce((b, p) => Math.min(b, p.ms), Infinity);
            return (
              <div class="saved-set" key={s.id}>
                <List>
                  <Row
                    title={`${nameOf(s.theme)}, ${s.puzzles.length} puzzles`}
                    sub={s.going ? `Continue timed pass, ${s.going.next} of ${s.puzzles.length} done` : latest ? `Last: ${latest.ok} right in ${clock(latest.ms)}${best < Infinity ? `. Best clean: ${clock(best)}` : ''}` : 'Not timed yet'}
                    onClick={() => setRun({ set: s, timed: true })}
                  />
                </List>
                <Button variant="ghost" icon="close" label={`Remove ${nameOf(s.theme)} set`}
                  onClick={() => confirm('Remove this set and its times?') && void store.commit((tx) => { tx.profile.sets = tx.profile.sets?.filter((x) => x.id !== s.id); })} />
              </div>
            );
          })}
        </section>
      )}
    </Page>
  );
}
