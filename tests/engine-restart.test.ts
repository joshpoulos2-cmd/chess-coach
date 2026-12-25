import { expect, it } from 'vitest';
import { Engine, type WorkerLike } from '../src/core/engine';

/** `mute` workers accept a search and never answer, as one killed by the phone does. */
function fake(mute: (n: number) => boolean) {
  const made: { dead: boolean }[] = [];
  const spawn = (): WorkerLike => {
    const n = made.length;
    const me = { dead: false };
    made.push(me);
    const w: WorkerLike = {
      onmessage: null, onerror: null,
      terminate: () => { me.dead = true; },
      postMessage: (m) => queueMicrotask(() => {
        if (me.dead) return;
        if (m === 'uci') w.onmessage?.({ data: 'uciok' });
        if (m === 'isready') w.onmessage?.({ data: 'readyok' });
        if (m.startsWith('go') && !mute(n)) w.onmessage?.({ data: 'bestmove e2e4' });
      }),
    };
    return w;
  };
  return { spawn, made };
}
const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const soon = () => new Promise((r) => setTimeout(r, 5));

it('runs the search again on a new worker after an absence', async () => {
  const { spawn, made } = fake((n) => n === 0);
  const engine = new Engine(spawn);
  const job = engine.analyse(FEN);
  await soon();
  engine.restart();
  expect((await job).best).toBe('e2e4');
  expect(made.map((w) => w.dead)).toEqual([true, false]);
  // Idle: the old one is simply let go.
  engine.restart();
  expect(made[1]!.dead).toBe(true);
  expect((await engine.analyse(FEN)).best).toBe('e2e4');
});

it('gives up after the second silent worker', async () => {
  const engine = new Engine(fake(() => true).spawn);
  const job = engine.analyse(FEN);
  const failed = expect(job).rejects.toThrow('stopped');
  await soon();
  engine.restart();
  await soon();
  engine.restart();
  await failed;
});
