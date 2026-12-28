import type { Game } from '../core/types';
import { Button, Sheet } from './common';

/** What the game rating is, and what was counted towards this one. */
export function GameRatingSheet({ game, none, onClose }: { game: Game | undefined; /** There is none for this game. */ none: boolean; onClose: () => void }) {
  const back = game?.tries?.length ?? 0;
  return (
    <Sheet title="Game rating" onClose={onClose}>
      {none && <p>Too few moves were played while the game was still open.</p>}
      <p class="muted">About how strongly you played in this one game, judged by your moves. One game is a rough guide, so your Play rating is the one to trust.</p>
      {back > 0 && <p class="muted">You took back {back} {back === 1 ? 'move. It counts' : 'moves. They count'} as you first played {back === 1 ? 'it' : 'them'}.</p>}
      {!!game?.helped?.length && <p class="muted">Moves the app showed you are left out.</p>}
      <Button onClick={onClose}>Done</Button>
    </Sheet>
  );
}
