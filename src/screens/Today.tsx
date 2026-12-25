import { useEffect } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { buildPlan, nextStep, planStale, stepRoute } from '../core/daily';
import { dueCards } from '../core/srs';
import { streak } from '../core/stats';
import { Button, List, Page, Row } from '../ui/common';
import { Icon } from '../ui/icons';

const FOURTEEN_DAYS = 14 * 86_400_000;

export function Today() {
  const s = useStore();
  const { profile: p, cards, current, log } = s.data;
  useEffect(() => {
    if (planStale(store.data.profile)) void store.commit((tx) => { tx.profile.plan = buildPlan(tx.data); });
  }, [p.settings.minutes, new Date().toDateString()]);

  const steps = p.plan?.steps ?? [];
  const next = nextStep(p);
  const due = dueCards(cards).length;
  const started = steps.some((x) => x.done > 0);
  const days = streak(p.days);
  const needsBackup = log.length >= 20 && Date.now() - (p.lastBackup || p.created) > FOURTEEN_DAYS;

  return (
    <Page title="Today" right={<Button variant="ghost" icon="flame" label={`${days} day streak`} onClick={() => go('/you')}>{String(days)}</Button>}>
      <div class="stats">
        <div class="stat"><b>{p.elo.puzzle}</b><span>Puzzle Elo</span></div>
        <div class="stat"><b>{p.elo.play}</b><span>Play Elo</span></div>
        <div class="stat"><b>{due}</b><span>To review</span></div>
      </div>

      <section class="hero">
        <h2>{next || !steps.length ? `Your ${p.settings.minutes} minute plan` : 'Plan complete'}</h2>
        <div class="steps">
          {steps.map((x, i) => {
            const done = x.done >= x.target;
            return (
              <button type="button" key={i} class={`step${done ? ' done' : x === next ? ' current' : ''}`} onClick={() => go(stepRoute(x))}>
                <i>{done && <Icon name="check" size={15} />}</i>
                <span>
                  <b>{x.title}{!done && x.target > 1 && x.done > 0 ? ` (${x.done} of ${x.target})` : ''}</b>
                  {x === next && <small>{x.reason}</small>}
                </span>
              </button>
            );
          })}
        </div>
        {next
          ? <Button variant="primary" block onClick={() => go(stepRoute(next))}>{started ? 'Continue' : 'Start'}</Button>
          : steps.length > 0 && <>
            <p>Good work. Come back tomorrow, or keep going.</p>
            <Button variant="primary" block onClick={() => go('/puzzles/train')}>Solve more puzzles</Button>
          </>}
      </section>

      {current && (
        <List>
          <Row title="Resume your game" sub={`Against Coach ${current.botElo}`} lead={<Icon name="play" />} onClick={() => go('/game')} />
        </List>
      )}
      {needsBackup && (
        <div class="banner">
          <p>It has been a while since your last backup. Your progress lives only on this device.</p>
          <Button onClick={() => go('/backup')}>Back up</Button>
        </div>
      )}
    </Page>
  );
}
