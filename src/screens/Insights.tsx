import { useMemo, useState } from 'preact/hooks';
import { back, go, useStore } from '../app';
import { charts, insights, MIN_GAMES } from '../core/insights';
import { milestones } from '../core/milestones';
import { CONTENT } from '../core/roadmap';
import { Backfill } from '../ui/Backfill';
import { Button, List, Page, Progress, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { gameRow } from './Library';
import '../styles/insights.css';

export function Insights() {
  const { data, version } = useStore();
  const { facts, enough, findings } = useMemo(() => insights(data), [version]);
  const [shown, setShown] = useState<string[] | null>(null);
  const top = findings.slice(0, 3);
  const n = facts.length;
  const reached = milestones(data, CONTENT);
  const waiting = Object.values(data.games).some((g) => !g.review);
  if (!enough) {
    return (
      <Page title="Insights" back={() => back('/you')} class="insights">
        <section class="panel">
          <h2>Your first report</h2>
          <Progress value={n / MIN_GAMES} />
          <p>{n} of {MIN_GAMES} games reviewed</p>
          <Button variant="primary" onClick={() => go(waiting ? '/games' : '/play')}>{waiting ? 'Review your games' : 'Play a game'}</Button>
        </section>
        <section class="section">
          <h3>Next milestones</h3>
          <List>
            {reached.filter((m) => m.next).slice(0, 3).map((m) => (
              <div class="row milestone" key={m.id}><span class="row-main"><span class="row-title">{m.next}</span></span></div>
            ))}
          </List>
        </section>
      </Page>
    );
  }

  return (
    <Page title="Insights" back={() => back('/you')} class="insights">
      <p class="muted small">
        From your last {n} reviewed games. Pasted games and games under ten of your moves are left out.
        {' '}Accuracy is how close your moves came to the engine’s best, out of 100.
      </p>
      {!top.length && (
        <section class="panel">
          <h2>Nothing stands out</h2>
          <p>No pattern in your games is clear enough to single out. More reviewed games may show one.</p>
          <Button variant="primary" onClick={() => go('/puzzles/train')}>Solve puzzles</Button>
        </section>
      )}
      {top.map((f) => (
        <section class="panel finding" key={f.id}>
          <h2>{f.title}</h2>
          <p class="muted">{f.numbers}</p>
          <Button variant="primary" onClick={() => (f.button.route ? go(f.button.route) : setShown(f.games))}>{f.button.label}</Button>
        </section>
      ))}
      <Backfill />
      {charts(facts).map((c) => (
        <section class="panel" key={c.title}>
          <h2>{c.title}</h2>
          {c.bars.map((b) => (
            <div class="ins-bar" key={b.label}>
              <span>{b.label}<small>{b.games} {b.games === 1 ? 'game' : 'games'}</small></span>
              <i><i style={{ width: `${b.value ?? 0}%` }} /></i>
              <b>{b.text}</b>
            </div>
          ))}
          {c.note && <p class="muted small">{c.note}</p>}
        </section>
      ))}
      <section class="section">
        <h3>Milestones</h3>
        <List>
          {reached.map((m) => (
            <div class="row milestone" key={m.id}>
              <span class="row-lead">{m.done && <Icon name="check" size={18} />}</span>
              <span class="row-main">
                <span class="row-title">{m.done ?? `Next: ${m.next}`}</span>
                {m.done && m.next && <span class="row-sub">Next: {m.next}</span>}
              </span>
            </div>
          ))}
        </List>
      </section>
      {shown && (
        <Sheet title="The games" onClose={() => setShown(null)}>
          <div class="sheet-games">
            <List>{shown.slice(0, 20).flatMap((id) => (data.games[id] ? [gameRow(data.games[id]!)] : []))}</List>
          </div>
          <Button block onClick={() => setShown(null)}>Close</Button>
        </Sheet>
      )}
    </Page>
  );
}
