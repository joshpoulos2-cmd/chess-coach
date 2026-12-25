import { useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { activeDay, formatTime, lastDays, streak, themeLabel } from '../core/stats';
import { List, Page, Progress, Row, Segmented } from '../ui/common';
import { EloChart } from '../ui/EloChart';
import { Icon } from '../ui/icons';

export function You() {
  const { profile: p, log, games } = useStore().data;
  const [range, setRange] = useState<30 | 90 | 0>(30);
  const [series, setSeries] = useState<'puzzle' | 'play'>('puzzle');
  const [all, setAll] = useState(false);
  const since = range ? Date.now() - range * 86_400_000 : 0;
  const points = log.filter((e) => e.t >= since && (series === 'play' ? e.k === 'play'
    : e.k === 'puzzle' && e.mode !== 'review' && e.mode !== 'rush'));

  const recent = log.filter((e) => e.k === 'puzzle' && e.t > Date.now() - 30 * 86_400_000);
  const solveRate = recent.length ? Math.round((100 * recent.filter((e) => e.k === 'puzzle' && e.ok).length) / recent.length) : null;
  const list = Object.values(games).sort((a, b) => b.t - a.t);
  const reviewed = list.filter((g) => g.review).slice(0, 10);
  const accuracy = reviewed.length ? Math.round(reviewed.reduce((s, g) => s + g.review!.accuracy[g.userColor], 0) / reviewed.length) : null;

  const calendar = lastDays(84);
  const total = Object.values(p.days).reduce((s, d) => s + d.sec, 0);
  const week = lastDays(7).reduce((s, k) => s + (p.days[k]?.sec ?? 0), 0);
  const themes = Object.entries(p.themes).filter(([, s]) => s.n >= 5).sort((a, b) => b[1].elo - a[1].elo);
  const lo = Math.min(...themes.map(([, s]) => s.elo)) - 100;
  const hi = Math.max(...themes.map(([, s]) => s.elo));

  return (
    <Page title="You">
      <div class="stats">
        <div class="stat"><b>{p.elo.puzzle}</b><span>Puzzle Elo</span></div>
        <div class="stat"><b>{p.elo.play}</b><span>Play Elo</span></div>
        <div class="stat"><b>{streak(p.days)}</b><span>Day streak</span></div>
        <div class="stat"><b>{solveRate === null ? 'None' : `${solveRate}%`}</b><span>Puzzles right</span></div>
        <div class="stat"><b>{accuracy === null ? 'None' : `${accuracy}%`}</b><span>Accuracy</span></div>
        <div class="stat"><b>{formatTime(week)}</b><span>This week</span></div>
      </div>
      <section class="panel">
        <Segmented label="Rating" value={series} onChange={setSeries} options={[['puzzle', 'Puzzles'], ['play', 'Play']]} />
        <EloChart points={points} />
        <Segmented label="Range" value={range} onChange={setRange} options={[[30, '30 days'], [90, '90 days'], [0, 'All']]} />
        <p class="muted small">Elo here is an in-app estimate. It is not a FIDE or chess.com rating.</p>
      </section>

      <section class="panel">
        <h2>Last 12 weeks</h2>
        <div class="calendar">
          {calendar.map((k) => {
            const d = p.days[k];
            return <i key={k} title={k} class={activeDay(d) ? (d!.puzzles + d!.reviews >= 10 ? 'on more' : 'on') : ''} />;
          })}
        </div>
        <p class="muted small">{formatTime(total)} trained in total.</p>
      </section>

      <section class="panel">
        <h2>Themes</h2>
        {themes.length === 0 && <p class="muted small">Solve at least 5 puzzles of a theme to see how strong you are at it.</p>}
        {themes.map(([name, s]) => (
          <button type="button" class="bar-row" key={name} onClick={() => go(`/puzzles/train/${name}`)}>
            <span>{themeLabel(name)}</span>
            <Progress value={(s.elo - lo) / (hi - lo || 1)} />
            <b>{s.elo}</b>
          </button>
        ))}
        {themes.length > 0 && <p class="muted small">Tap a theme to practise it.</p>}
      </section>

      <section class="section">
        <h3>Games</h3>
        <List>
          {(all ? list : list.slice(0, 5)).map((g) => (
            <Row key={g.id} title={`${g.white} vs ${g.black}`} onClick={() => go(`/analysis/${g.id}`)}
              sub={`${new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${g.opening ? `, ${g.opening}` : ''}`}
              trail={g.result === '1/2-1/2' ? '½-½' : g.result} />
          ))}
          {!all && list.length > 5 && <Row title={`Show all ${list.length} games`} onClick={() => setAll(true)} />}
          <Row title="Import games" lead={<Icon name="import" />} onClick={() => go('/import')} />
        </List>
      </section>

      <List>
        <Row title="Settings" lead={<Icon name="settings" />} onClick={() => go('/settings')} />
        <Row title="Backup" sub="Save or restore your progress" lead={<Icon name="share" />} onClick={() => go('/backup')} />
        <Row title="About" lead={<Icon name="info" />} onClick={() => go('/about')} />
      </List>
    </Page>
  );
}
