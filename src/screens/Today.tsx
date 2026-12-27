// Home: a short list of what to do, and one green button that does the first of it.
import { useEffect } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { eloText, findBot, opponentName, PLAIN_BOT } from '../core/bots';
import { replay, START_FEN } from '../core/chess';
import { buildCourse } from '../core/course';
import { buildPlan, planStale, topUpPlan } from '../core/daily';
import { backupCardDue, firstUndone, homeCards, newestGame, type HomeCard } from '../core/home';
import { readFriend } from '../core/friendStore';
import { dueCards } from '../core/srs';
import { dayKey, streak } from '../core/stats';
import { loadTracks } from '../core/tracks';
import { doneText } from '../ui/Begun';
import { bossOf, stepsOf, stopTitle } from '../core/ladder';
import { Button } from '../ui/common';
import { Icon } from '../ui/icons';
import { CopyCard } from '../ui/CopyCard';
import { restedYesterday, RestNote } from '../ui/Habits';
import { BotsNote, ResetCard } from '../ui/ResetCard';
import { MiniBoard } from '../ui/MiniBoard';
import { useStrength } from '../ui/setup';
import { useTracks } from '../ui/useTracks';
import '../styles/library.css';
import '../styles/puzzletab.css';
import '../styles/simple.css';
import '../styles/ladder.css';

/** Pictures for cards with no position of their own: a knight fork, and the board before a game. */
const FORK = 'r3k3/2N5/8/8/8/8/5PPP/6K1 w - - 0 1';

const hello = (hour: number) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

interface Shown { title: string; line: string; fen: string; to: string; start: string; /** A line of its own for how far up the step you are. */ where?: string; /** A thin bar along the bottom, 0 to 1. */ share?: number }

export function Today() {
  const s = useStore();
  const { profile: p, cards, current, games } = s.data;
  const tracks = useTracks();
  const { elo: freeElo } = useStrength();
  useEffect(() => {
    // The plan names the next unit on the trail, so the tracks are fetched first.
    void loadTracks().finally(() => {
      const plan = planStale(store.data.profile) ? buildPlan(store.data) : topUpPlan(store.data);
      if (plan) void store.commit((tx) => { tx.profile.plan = plan; });
    });
  }, [p.settings.minutes, !p.plan, new Date().toDateString()]);

  // The day's record says whether it was solved: the plan's tick comes with the first try.
  const solved = !!p.dailies?.[dayKey()]?.solved;
  const course = tracks ? buildCourse(p, tracks) : null;
  const next = course?.next ?? null;
  // How far up its step the next lesson is.
  const step = course && next ? stepsOf(p, course.stops).find((x) => x.n === next.part.n) : undefined;
  const climbed = step ? { n: step.n, done: step.lessons.filter((l) => l.crowns).length, of: step.lessons.length } : null;
  const boss = next?.kind === 'game' ? bossOf(p, Number(next.ref)) : undefined;
  const home = homeCards(s.data);
  const bot = findBot(p.settings.bot);
  const kind = p.settings.lastPlay ?? 'bot';
  const opponent = kind === 'friend' ? 'With a friend'
    : kind === 'coach' ? `Coach, ${eloText(freeElo)}` : !bot ? `${PLAIN_BOT}, ${eloText(freeElo)}` : `${bot.name}, ${eloText(bot.elo)}`;

  const show = (c: HomeCard): Shown => {
    const left = c.step ? c.step.target - c.step.done : 0;
    switch (c.id) {
      case 'resume': {
        const fen = replay(current!.startFen, current!.moves).fens.at(-1)!;
        return { title: 'Resume your game', line: `Against ${opponentName(current!)}`, fen, to: '/game', start: 'Resume your game' };
      }
      case 'lesson': {
        const check = next?.kind === 'test' || next?.kind === 'game';
        const title = next ? stopTitle(p, next) : '';
        const where = climbed && !check && !next!.begun ? `Step ${climbed.n}, ${climbed.done} of ${climbed.of} done` : undefined;
        const short = boss ? `Play ${boss.name}` : next && next.title.length <= 24 ? `Start: ${next.title}` : null;
        return {
          title: next?.kind === 'test' ? 'Step test' : next?.kind === 'game' ? 'Step game' : 'Next lesson', fen: next?.fen || START_FEN, to: next?.to ?? '/learn',
          line: !next ? (tracks ? 'Every lesson passed' : 'One moment')
            : next.begun ? `${title}, ${doneText(next.begun)}` : `${c.done ? 'Next: ' : ''}${title}`,
          where,
          start: next?.begun ? (title.length <= 21 ? `Continue: ${title}` : 'Continue lesson') : short ?? 'Start: next lesson',
          share: climbed && !check ? climbed.done / climbed.of : undefined,
        };
      }
      case 'puzzles': {
        const n = left > 0 ? left : 8;
        return {
          title: 'Puzzles', fen: p.pending?.fen ?? FORK,
          line: c.done ? `Elo ${p.elo.puzzle}, ${c.step!.target} solved today` : `Elo ${p.elo.puzzle}, solve ${n} today`,
          to: c.step?.ref ? `/puzzles/train/${c.step.ref}` : '/puzzles/train', start: `Start: ${plural(n, 'puzzle')}`,
        };
      }
      case 'play': return { title: 'Play', line: opponent, fen: START_FEN, to: '/play', start: 'Start: play a game' };
      case 'last': {
        const g = newestGame(games)!;
        const rival = g.userColor === 'white' ? g.black : g.white;
        return {
          title: 'Review your last game', line: c.done ? 'Reviewed' : `Against ${rival}`, fen: replay(g.startFen, g.moves).fens.at(-1)!,
          to: `/analysis/${g.id}`, start: 'Start: review your game',
        };
      }
      case 'reviews': {
        const due = dueCards(cards);
        const n = c.step && left > 0 ? Math.min(left, due.length) : due.length;
        const first = due[0]?.data;
        return {
          title: c.done ? 'Reviews' : 'Reviews due', line: c.done ? 'Done for today' : `${plural(due.length, 'position')} to go over`,
          fen: first && 'fen' in first ? first.fen : first?.kind === 'puzzle' ? first.puzzle.fen : START_FEN,
          to: '/review', start: `Start: ${plural(n || 1, 'review')}`,
        };
      }
      case 'daily': return {
        title: 'Daily puzzle', line: solved ? 'Solved today' : c.done ? 'Tried today' : 'A new one every day', fen: p.daily?.puzzle.fen ?? FORK,
        to: '/puzzles/daily', start: 'Start: daily puzzle',
      };
    }
  };

  const todo = firstUndone(s.data);
  const action = todo ? show(todo) : null;
  const days = streak(p.days);
  // Swiped away mid-game, the app opens here, and the other player is waiting.
  const friend = readFriend();

  return (
    <>
      <main class="page home">
        <div class="home-head">
          <h1>{hello(new Date().getHours())}{p.friendName ? `, ${p.friendName}` : ''}</h1>
          <span class={`flame${days ? '' : ' cold'}`} role="img" aria-label={`${days} day streak`}><Icon name="flame" size={24} />{days}</span>
        </div>
        <p class="home-done">{home.total ? `${home.done} of ${home.total} done today` : 'Getting today ready'}</p>
        {friend?.game && !friend.game.end && (
          <Button variant="primary" block onClick={() => go('/friend/play')}>Back to your game with {friend.them!.name}</Button>
        )}
        <RestNote />
        <ResetCard />
        <BotsNote />
        {/* One notice at a time: this one waits for the others. */}
        {!restedYesterday(p.days) && !p.offerReset && !p.botsNote && backupCardDue(s.data) && <CopyCard />}
        <div class="home-cards">
          {home.cards.map((c) => {
            const x = show(c);
            return (
              <button type="button" key={c.id} class={`home-card${c.done ? ' done' : ''}`} onClick={() => go(x.to)}>
                <MiniBoard fen={x.fen} />
                <span><b>{x.title}</b><small>{x.line}</small>{x.where && <small>{x.where}</small>}</span>
                <i aria-label={c.done ? 'Done' : undefined}><Icon name={c.done ? 'check' : 'next'} size={18} /></i>
                {x.share !== undefined && <span class="climb" aria-hidden="true"><span style={{ width: `${x.share * 100}%` }} /></span>}
              </button>
            );
          })}
        </div>
        {/* The daily puzzle is always here: a card of its own, or this row while reviews have its place. */}
        {!home.cards.some((c) => c.id === 'daily') && (
          <button type="button" class="home-daily" onClick={() => go('/puzzles/daily')}>
            <b>Daily puzzle</b><span>{solved ? 'Solved today' : 'Not solved yet'}</span><Icon name="next" size={18} />
          </button>
        )}
      </main>
      <div class="home-go">
        <button type="button" class="pz-btn" onClick={() => go(action?.to ?? '/play')}>{action?.start ?? 'Play a game'}</button>
      </div>
    </>
  );
}
