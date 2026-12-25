import { useState } from 'preact/hooks';
import { back, go, useStore } from '../app';
import { pathLevel } from '../core/puzzlePath';
import { attempts, bestRun, ranked, share } from '../core/puzzleStats';
import { streak, themeLabel, themeRates } from '../core/stats';
import { Button, Page, Progress, Segmented } from '../ui/common';
import { EloChart } from '../ui/EloChart';
import { THEMED_NOTE } from '../core/rating';
import { Sure } from '../ui/Sure';
import '../styles/puzzles.css';

const DAY = 86_400_000;

export function PuzzleStats() {
  const { profile: p, log } = useStore().data;
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const since = Date.now() - days * DAY;
  const tries = attempts(log).filter((e) => e.t >= since && e.mode !== 'review');
  const right = tries.filter((e) => e.ok).length;
  const points = tries.filter((e) => e.mode !== 'rush' && e.mode !== 'streak' && e.mode !== 'set');
  const themes = ranked(themeRates(log, since));
  const strong = themes.filter(([, s]) => share(s) >= 60).slice(0, 3);
  const weak = [...themes].reverse().filter(([t, s]) => share(s) < 75 && !strong.some(([x]) => x === t)).slice(0, 3);
  const line = ([t, s]: [string, { n: number; ok: number }]) => `${themeLabel(t)}: ${s.ok} of ${s.n} right first time.`;

  return (
    <Page title="Puzzle stats" back={() => back('/puzzles')}>
      <div class="stats">
        <div class="stat"><b>{p.elo.puzzle}</b><span>Puzzle Elo<Sure p={p} /></span></div>
        <div class="stat"><b>{streak(p.days)}</b><span>Day streak</span></div>
        <div class="stat"><b>{pathLevel(p).level}</b><span>Level</span></div>
        <div class="stat"><b>{p.pathRun ?? 0}</b><span>Clean run now</span></div>
        <div class="stat"><b>{bestRun(log)}</b><span>Best clean run</span></div>
        <div class="stat"><b>{p.rushBest}</b><span>Best Rush</span></div>
      </div>
      <Segmented label="Range" value={days} onChange={setDays} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} />
      <section class="panel">
        <h2>Rating over time</h2>
        <EloChart points={points} />
        <p>{tries.length
          ? `In the last ${days} days you tried ${tries.length} ${tries.length === 1 ? 'puzzle' : 'puzzles'} and got ${right} right first time (${Math.round((100 * right) / tries.length)}%).`
          : `No puzzles in the last ${days} days.`}</p>
      </section>
      <section class="panel">
        <h2>Strengths and weaknesses</h2>
        {!themes.length && <p class="muted">This needs at least 4 tries at one theme in this period.</p>}
        {strong.length > 0 && <><h3>Going well</h3>{strong.map((x) => <p key={x[0]}>{line(x)}</p>)}</>}
        {weak.length > 0 && (
          <>
            <h3>Needs work</h3>
            {weak.map((x) => <p key={x[0]}>{line(x)}</p>)}
            <Button variant="primary" onClick={() => go(`/puzzles/train/${weak[0]![0]}`)}>{`Train ${themeLabel(weak[0]![0]).toLowerCase()}`}</Button>
          </>
        )}
      </section>
      {themes.length > 0 && (
        <section class="panel">
          <h2>By theme</h2>
          {themes.map(([t, s]) => (
            <button type="button" class="bar-row" key={t} onClick={() => go(`/puzzles/train/${t}`)}>
              <span>{themeLabel(t)}</span>
              <Progress value={s.ok / s.n} />
              <b>{share(s)}%</b>
            </button>
          ))}
          <p class="muted small">Tap a theme to practise it. {THEMED_NOTE}</p>
        </section>
      )}
      <Button onClick={() => go('/puzzles/history')}>Puzzle history</Button>
    </Page>
  );
}
