// All your stats: figures, ratings, the chart, training days and puzzle patterns.
import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { SOURCE_NAME } from '../core/autoImport';
import { describeRating, ratingOf, seedRatings, uncertainty } from '../core/rating';
import type { ImportSource } from '../core/types';
import { activeDay, formatTime, lastDays, streak, streakRun, themeLabel } from '../core/stats';
import { yours } from '../core/yours';
import { Button, Page, Progress, Segmented, Sheet } from '../ui/common';
import { EloChart } from '../ui/EloChart';
import { Icon } from '../ui/icons';
import '../styles/simple.css';

const RATINGS = [['bullet', 'Bullet'], ['blitz', 'Blitz'], ['rapid', 'Rapid'], ['none', 'No clock']] as const;

export function Stats() {
  const { profile: p, log, games } = useStore().data;
  const [range, setRange] = useState<30 | 90 | 0>(30);
  const [series, setSeries] = useState<'puzzle' | 'none' | 'bullet' | 'blitz' | 'rapid'>('puzzle');
  const [info, setInfo] = useState(false);
  const since = range ? Date.now() - range * 86_400_000 : 0;
  const points = log.filter((e) => e.t >= since && (series === 'puzzle'
    ? e.k === 'puzzle' && e.mode !== 'review' && e.mode !== 'rush'
    : e.k === 'play' && (e.tc ?? 'none') === series));
  const outside = Object.entries(p.external ?? {}).map(([key, v]) => {
    const [source, cat] = key.split(':') as [ImportSource, 'bullet' | 'blitz' | 'rapid'];
    return { key, source, cat, ...v! };
  }).sort((a, b) => b.t - a.t);
  const match = (cat: 'bullet' | 'blitz' | 'rapid', elo: number) => void store.commit((tx) => {
    const tc = (tx.profile.tc ??= seedRatings(tx.profile));
    // A borrowed number is a starting point, so stay ready to move from it.
    tc[cat] = { elo, n: tc[cat].n, rd: 150, t: Date.now() };
  });

  const recent = log.filter((e) => e.k === 'puzzle' && e.t > Date.now() - 30 * 86_400_000);
  const solveRate = recent.length ? Math.round((100 * recent.filter((e) => e.k === 'puzzle' && e.ok).length) / recent.length) : null;
  const reviewed = Object.values(games).filter((g) => g.review && yours(g)).sort((a, b) => b.t - a.t).slice(0, 10);
  const accuracy = reviewed.length ? Math.round(reviewed.reduce((s, g) => s + g.review!.accuracy[g.userColor], 0) / reviewed.length) : null;

  const calendar = lastDays(84);
  const { rest } = streakRun(p.days);
  const total = Object.values(p.days).reduce((s, d) => s + d.sec, 0);
  const week = lastDays(7).reduce((s, k) => s + (p.days[k]?.sec ?? 0), 0);
  const themes = Object.entries(p.themes).filter(([, s]) => s.n >= 5).sort((a, b) => b[1].elo - a[1].elo);
  const lo = Math.min(...themes.map(([, s]) => s.elo)) - 100;
  const hi = Math.max(...themes.map(([, s]) => s.elo));

  return (
    <Page title="Your stats" back={() => back('/more')}>
      <div class="stats">
        <div class="stat"><b>{p.elo.puzzle}</b><span>Puzzle Elo</span></div>
        <div class="stat"><b>{streak(p.days)}</b><span>Day streak</span></div>
        <div class="stat"><b>{solveRate === null ? 'Not yet' : `${solveRate}%`}</b><span>Puzzles right</span></div>
        <div class="stat"><b>{accuracy === null ? 'Not yet' : `${accuracy}%`}</b>
          <span>Accuracy <button type="button" class="info-btn" aria-label="What accuracy means" onClick={() => setInfo(true)}><Icon name="info" size={18} /></button></span>
        </div>
        <div class="stat"><b>{formatTime(week)}</b><span>This week</span></div>
      </div>
      <section class="panel">
        <h2>Play ratings</h2>
        <dl class="ratings">
          {RATINGS.map(([cat, name]) => (
            <div key={cat}><dt>{name}</dt><dd>{describeRating(ratingOf(p, cat))}{uncertainty(ratingOf(p, cat)) ? <small>provisional</small> : null}</dd></div>
          ))}
        </dl>
        {outside.map((o) => (
          <div class="outside" key={o.key}>
            <span>{SOURCE_NAME[o.source]} {o.cat} {o.elo}, {new Date(o.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
            {ratingOf(p, o.cat).elo !== o.elo && <Button onClick={() => match(o.cat, o.elo)}>{`Match my ${SOURCE_NAME[o.source]} rating`}</Button>}
          </div>
        ))}
      </section>
      <section class="panel">
        <Segmented label="Rating" value={series} onChange={setSeries}
          options={[['puzzle', 'Puzzles'], ['bullet', 'Bullet'], ['blitz', 'Blitz'], ['rapid', 'Rapid'], ['none', 'No clock']]} />
        <EloChart points={points} />
        <Segmented label="Range" value={range} onChange={setRange} options={[[30, '30 days'], [90, '90 days'], [0, 'All']]} />
        <p class="muted small">Elo here is an in-app estimate. It is not a FIDE or chess.com rating.</p>
      </section>

      <section class="panel">
        <h2>Last 12 weeks</h2>
        <div class="calendar">
          {calendar.map((k) => {
            const d = p.days[k];
            return <i key={k} title={rest.has(k) ? `${k}, rest day` : k} class={activeDay(d) ? (d!.puzzles + d!.reviews >= 10 ? 'on more' : 'on') : rest.has(k) ? 'rest' : ''} />;
          })}
        </div>
        <p class="muted small">Outlined days are rest days. One missed day in any seven does not end your streak.</p>
        <p class="muted small">{formatTime(total)} trained in total.</p>
      </section>

      <section class="panel">
        <h2>Puzzle patterns</h2>
        {themes.length === 0 && <p class="muted small">Solve at least 5 puzzles of a pattern to see how strong you are at it.</p>}
        {themes.map(([name, s]) => (
          <button type="button" class="bar-row" key={name} onClick={() => go(`/puzzles/train/${name}`)}>
            <span>{themeLabel(name)}</span>
            <Progress value={(s.elo - lo) / (hi - lo || 1)} />
            <b>{s.elo}</b>
          </button>
        ))}
        {themes.length > 0 && <p class="muted small">Tap a pattern to practise it.</p>}
      </section>
      {info && (
        <Sheet title="Accuracy" onClose={() => setInfo(false)}>
          <p>How close your moves came to the engine’s best, out of 100. The figure here is the average of your last ten reviewed games.</p>
          <Button variant="primary" block onClick={() => setInfo(false)}>Close</Button>
        </Sheet>
      )}
    </Page>
  );
}
