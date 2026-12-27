// More: who you are and one chart, then plain groups of rows.
import { useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { newGames } from '../core/autoImport';
import { backupDue } from '../core/home';
import { ratingOf } from '../core/rating';
import { List, Page, Row } from '../ui/common';
import { CoachTip } from '../ui/CoachTip';
import { EloChart } from '../ui/EloChart';
import { Icon, type IconName } from '../ui/icons';
import { HabitRows } from '../ui/Habits';
import { MyGamesLinks } from '../ui/MyGamesLinks';
import { WeeklyReport } from '../ui/WeeklyReport';
import '../styles/simple.css';
import '../styles/lean.css';

const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

// Kept while the app is open, so coming back finds a fold as you left it.
let kept = { tools: false, app: false };

export function You() {
  const data = useStore().data;
  const { profile: p, log, games } = data;
  const since = Date.now() - 90 * 86_400_000;
  const points = log.filter((e) => e.k === 'puzzle' && e.t >= since && e.mode !== 'review' && e.mode !== 'rush');
  const incoming = newGames(games);
  const count = Object.keys(games).length;
  const due = backupDue(data);
  const [open, setOpen] = useState(kept);
  const fold = (key: keyof typeof kept, title: string, icon: IconName, sub: string, dot = false) => (
    <button type="button" class="row" aria-expanded={open[key]} onClick={() => setOpen((kept = { ...open, [key]: !open[key] }))}>
      <span class="row-lead"><Icon name={icon} /></span>
      <span class="row-main"><span class="row-title">{title}</span><span class="row-sub">{sub}</span></span>
      {dot && !open[key] && <span class="row-dot" role="img" aria-label="Due" />}
      <span class="fold-mark"><Icon name="next" size={18} /></span>
    </button>
  );
  const row = (title: string, icon: IconName, to: string, sub?: string, dot = false) => (
    <Row title={title} sub={sub} lead={<Icon name={icon} />} trail={dot ? <span class="row-dot" role="img" aria-label="Due" /> : undefined} onClick={() => go(to)} />
  );

  return (
    <>
      <Page title="More" class="more-page">
        <div class="more-who">
          <span class="avatar-me"><Icon name="you" size={30} /></span>
          <h2>{p.friendName || 'Your ratings'}</h2>
        </div>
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
            {incoming.suggest && row(`${incoming.count} new ${incoming.count === 1 ? 'game' : 'games'} to review`, 'eye',
              `/analysis/${incoming.suggest.id}`, `Start with ${incoming.suggest.white} vs ${incoming.suggest.black}`)}
            {row('Game library', 'menu', '/games', count ? `${count} ${count === 1 ? 'game' : 'games'}` : 'No games yet')}
            {row('Import games', 'import', '/import')}
            {row('Insights', 'target', '/insights', 'What your games say to work on')}
            {count > 0 && <MyGamesLinks />}
          </List>
        </section>

        <section class="section">
          <h3>Progress</h3>
          <List>
            {row('Your ratings', 'target', '/ratings', 'How sure they are, and your chess.com rating')}
            {row('The ladder', 'flag', '/roadmap')}
            <WeeklyReport />
            {row('Milestones', 'check', '/more/milestones')}
          </List>
        </section>

        <section class="section">
          <List>
            {row('Settings', 'settings', '/settings')}
            {fold('tools', 'Training tools', 'bolt', 'Trainers, board editor, analysis')}
            {open.tools && <>
              {row('Trainers', 'bolt', '/practice')}
              <HabitRows />
              {row('Board editor', 'plus', '/board/edit', 'Set up any position')}
              {row('Analysis board', 'search', '/board', 'Try moves with the engine')}
            </>}
            {fold('app', 'Backup and about', 'share', p.lastBackup ? `Last saved ${day(p.lastBackup)}` : 'Not saved yet', due)}
            {open.app && <>
              {row('Backup', 'share', '/backup', undefined, due)}
              {row('About', 'info', '/about')}
            </>}
          </List>
        </section>
      </Page>
      <CoachTip tab="more" />
    </>
  );
}
