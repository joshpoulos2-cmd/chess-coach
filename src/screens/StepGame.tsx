// A step's game: straight to the board, against the step's boss or the calm bot of its rating, rated and with no help.
import { useEffect } from 'preact/hooks';
import { back, go, store } from '../app';
import { START_FEN } from '../core/chess';
import { aRating } from '../core/course';
import { bossOf, stepBot } from '../core/ladder';
import { Loading, Page } from '../ui/common';
import { useStartGame } from '../ui/setup';

export function StepGame({ to, calm = false }: { to: number; calm?: boolean }) {
  const { start, asking } = useStartGame(() => back('/learn'));
  const boss = bossOf(store.data.profile, to);
  useEffect(() => {
    const c = store.data.current;
    const bot = (!calm && boss) || stepBot(to);
    // One already under way that can count is simply carried on with, unless the calm one was asked for instead.
    if (c && c.rated && !c.coach && c.startFen === START_FEN && c.botElo >= to && (!calm || c.bot === bot.id)) return go('/game', true);
    start({ kind: 'bot', elo: bot.elo, bot: bot.id, colour: 'random', coach: false, step: to });
  }, []);
  return (
    <Page title={boss && !calm ? `Boss: ${boss.name}` : `Beat ${aRating(to)} bot`} back={() => back('/learn')}>
      <Loading />
      {asking}
    </Page>
  );
}
