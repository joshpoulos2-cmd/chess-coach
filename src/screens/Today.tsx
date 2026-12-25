import { useEffect } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { newGames } from '../core/autoImport';
import { makeBackup, shareBackup } from '../core/backup';
import { buildPlan, nextStep, planStale, stepRoute, topUpPlan } from '../core/daily';
import { ratingOf, uncertainty } from '../core/rating';
import { roadmap } from '../core/roadmap';
import { dueCards } from '../core/srs';
import { streak } from '../core/stats';
import { loadTracks } from '../core/tracks';
import { Button, List, Page, Progress, Row } from '../ui/common';
import { Icon } from '../ui/icons';
import { ResetCard } from '../ui/ResetCard';
import { Sure } from '../ui/Sure';
import { WeeklyReport } from '../ui/WeeklyReport';

const WEEK = 7 * 86_400_000;
const FOURTEEN_DAYS = 14 * 86_400_000;

export function Today() {
  const s = useStore();
  const { profile: p, cards, current, log } = s.data;
  useEffect(() => {
    // The plan can name a track unit, so the tracks are fetched first.
    void loadTracks().finally(() => {
      const plan = planStale(store.data.profile) ? buildPlan(store.data) : topUpPlan(store.data);
      if (plan) void store.commit((tx) => { tx.profile.plan = plan; });
    });
  }, [p.settings.minutes, !p.plan, new Date().toDateString()]);

  const steps = p.plan?.steps ?? [];
  const next = nextStep(p);
  const due = dueCards(cards).length;
  const started = steps.some((x) => x.done > 0);
  const days = streak(p.days);
  const map = roadmap(s.data);
  const playSure = uncertainty(ratingOf(p, 'none'));
  const incoming = newGames(s.data.games);
  // After a finished plan, once a week. Otherwise only when it has been a long time.
  const weekly = !next && steps.length > 0 && Date.now() - p.lastBackup > WEEK;
  const needsBackup = !weekly && log.length >= 20 && Date.now() - (p.lastBackup || p.created) > FOURTEEN_DAYS;
  const backUp = async () => {
    if (await shareBackup(makeBackup(store.data))) await store.commit((tx) => { tx.profile.lastBackup = Date.now(); });
  };

  return (
    <Page title="Today" class="today" right={<Button variant="ghost" icon="flame" label={`${days} day streak`} onClick={() => go('/you')}>{String(days)}</Button>}>
      <ResetCard />
      <button type="button" class="road-card" onClick={() => go('/roadmap')}>
        <span class="road-head">
          <b>Stage {map.current.n} of {map.stages.length}: {map.current.name}</b>
          <Icon name="next" size={18} />
        </span>
        <Progress value={map.current.progress} />
        <span class="road-next">{map.next ? map.next.next : 'Every goal is met. Keep your skills sharp.'}</span>
        {map.next && <span class="road-why">{map.next.reason}</span>}
      </button>

      {incoming.suggest && (
        <List>
          <Row title={`${incoming.count} new ${incoming.count === 1 ? 'game' : 'games'} to review`} lead={<Icon name="import" />}
            sub={`Start with ${incoming.suggest.white} vs ${incoming.suggest.black}`} onClick={() => go(`/analysis/${incoming.suggest!.id}`)} />
        </List>
      )}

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

      <WeeklyReport />

      <div class="stat-line">
        <span>Puzzle <b>{p.elo.puzzle}</b><Sure p={p} /></span>
        <span>Play <b>{p.elo.play}</b>{playSure && <small class="sure"> ± {playSure}</small>}</span>
        <span>To review <b>{due}</b></span>
      </div>

      {current && (
        <List>
          <Row title="Resume your game" sub={`Against Coach ${current.botElo}`} lead={<Icon name="play" />} onClick={() => go('/game')} />
        </List>
      )}
      {weekly && (
        <div class="banner">
          <p>Plan done. Save this week's backup.</p>
          <Button onClick={() => void backUp()}>Back up</Button>
        </div>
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
