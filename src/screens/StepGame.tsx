// A step's game: straight to the board, against a bot of the step's rating, rated and with no help.
import { useEffect } from 'preact/hooks';
import { back, go, store } from '../app';
import { START_FEN } from '../core/chess';
import { aRating } from '../core/course';
import { stepBot } from '../core/ladder';
import { Loading, Page } from '../ui/common';
import { useStartGame } from '../ui/setup';

export function StepGame({ to }: { to: number }) {
  const { start, asking } = useStartGame(() => back('/learn'));
  useEffect(() => {
    const c = store.data.current;
    // One already under way that can count is simply carried on with.
    if (c && c.rated && !c.coach && c.startFen === START_FEN && c.botElo >= to) return go('/game', true);
    const bot = stepBot(to);
    start({ kind: 'bot', elo: bot.elo, bot: bot.id, colour: 'random', coach: false, step: true });
  }, []);
  return (
    <Page title={`Beat ${aRating(to)} bot`} back={() => back('/learn')}>
      <Loading />
      {asking}
    </Page>
  );
}
