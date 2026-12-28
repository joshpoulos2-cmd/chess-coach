// More: who you are and one chart, then plain groups of rows.
import { useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { newGames } from '../core/autoImport';
import { ratingOf } from '../core/rating';
import { List, Page, Row } from '../ui/common';
import { CoachTip } from '../ui/CoachTip';
import { EloChart } from '../ui/EloChart';
import { Icon } from '../ui/icons';
import { Place, type PlaceName } from '../ui/Place';
import { HabitRows } from '../ui/Habits';
import { MyGamesLinks } from '../ui/MyGamesLinks';
import { WeeklyReport } from '../ui/WeeklyReport';
import '../styles/simple.css';
import '../styles/lean.css';

/** The time, and the day where it was not today. */
const savedWhen = (t: number) => {
  const at = new Date(t);
  return at.toDateString() === new Date().toDateString() ? at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : at.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
};

// Kept while the app is open, so coming back finds a fold as you left it.
let kept = { tools: false, app: false };

export function You() {
  const data = useStore().data;
  const { profile: p, log, games } = data;
  const since = Date.now() - 90 * 86_400_000;
  const points = log.filter((e) => e.k === 'puzzle' && e.t >= since && e.mode !== 'review' && e.mode !== 'rush');
  const incoming = newGames(games);
  const count = Object.keys(games).length;
  const [open, setOpen] = useState(kept);
  const fold = (key: keyof typeof kept, title: string, place: PlaceName, sub: string) => (
    <button type="button" class="row" aria-expanded={open[key]} onClick={() => setOpen((kept = { ...open, [key]: !open[key] }))}>
      <span class="row-lead"><Place name={place} /></span>
      <span class="row-main"><span class="row-title">{title}</span><span class="row-sub">{sub}</span></span>
      <span class="fold-mark"><Icon name="next" size={18} /></span>
    </button>
  );
  const row = (title: string, place: PlaceName, to: string, sub?: string) => (
    <Row title={title} sub={sub} lead={<Place name={place} />} onClick={() => go(to)} />
  );

  return (
    <>
      <Page title="More" class="more-page">
        <dl class="more-ratings">
          {([['Puzzles', p.elo.puzzle], ['Rapid', ratingOf(p, 'rapid').elo], ['Blitz', ratingOf(p, 'blitz').elo],
            ['Bullet', ratingOf(p, 'bullet').elo], ['No clock', ratingOf(p, 'none').elo]] as const).map(([name, elo]) => (
            <div key={name}><dt>{name}</dt><dd>{elo}</dd></div>
          ))}
        </dl>
        <button type="button" class="more-chart" onClick={() => go('/more/stats')}>
          <span>See all your stats<small>Puzzle Elo, 90 days<Icon name="next" size={16} /></small></span>
          <EloChart points={points} />
        </button>

        <section class="section">
          <h3>My games</h3>
          <List>
            {incoming.suggest && row(`${incoming.count} new ${incoming.count === 1 ? 'game' : 'games'} to review`, 'review',
              `/analysis/${incoming.suggest.id}`, `Start with ${incoming.suggest.white} vs ${incoming.suggest.black}`)}
            {row('Game library', 'games', '/games', count ? `${count} ${count === 1 ? 'game' : 'games'}` : 'No games yet')}
            {row('Import games', 'import', '/import')}
            {row('Insights', 'insights', '/insights', 'What your games say to work on')}
            {count > 0 && <MyGamesLinks />}
          </List>
        </section>

        <section class="section">
          <h3>Progress</h3>
          <List>
            {row('Your ratings', 'ratings', '/ratings', 'How sure they are, and your chess.com rating')}
            {row('The ladder', 'ladder', '/roadmap', 'Every step from 900 to 2100')}
            <WeeklyReport />
            {row('Milestones', 'milestones', '/more/milestones')}
          </List>
        </section>

        <section class="section">
          <List>
            {row('Settings', 'settings', '/settings')}
            {fold('tools', 'Training tools', 'trainers', 'Trainers, board editor, analysis')}
            {open.tools && <div class="fold">
              {row('Trainers', 'trainers', '/practice')}
              <HabitRows />
              {row('Board editor', 'editor', '/board/edit', 'Set up any position')}
              {row('Analysis board', 'analysis', '/board', 'Try moves with the engine')}
            </div>}
            {fold('app', 'Backup and about', 'backup', p.savedAt ? `Saved automatically, ${savedWhen(p.savedAt)}` : 'Saved automatically')}
            {open.app && <div class="fold">
              {row('Backup', 'backup', '/backup')}
              {row('About', 'about', '/about')}
            </div>}
          </List>
        </section>
      </Page>
      <CoachTip tab="more" />
    </>
  );
}
