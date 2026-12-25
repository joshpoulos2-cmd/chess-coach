// How strong are the bots against each other? Games use the app's own botMove, so every setting is the real one.
//   JOBS=jobs.json OUT=results.txt SECS=240 npx vitest run --config scripts/measure-bots.config.ts
// jobs.json: [{ "key", "a": { "elo", "bot"? }, "b": { "elo" }, "gap"?, "games"?, "within"?, "max" }]
// "games" plays that many; "within" stops once a's lead over b, less "gap", is clearly inside or outside it.
// Every finished game appends "key score plies" (score is a's), so a later batch carries on from the file.
import { Chess } from 'chess.js';
import { appendFileSync, existsSync, readFileSync } from 'fs';
import { test } from 'vitest';
import { botMove, WEAK_TABLE, weakParams } from '../src/core/bot';
import { findBot } from '../src/core/bots';
import { nodeEngine } from './engine-node';
import { estimate, finished, type Job } from './measure-bots';

const { JOBS, OUT } = process.env as { JOBS: string; OUT: string };
const SECS = Number(process.env.SECS ?? 240);

// TUNE='{"1150":{"depth":3}}' tries rows of the weak table without editing the app.
for (const [at, row] of Object.entries(JSON.parse(process.env.TUNE ?? '{}') as Record<string, object>)) {
  const elo = Number(at);
  const next = { ...weakParams(elo), ...row };
  const i = WEAK_TABLE.findIndex(([e]) => e >= elo);
  WEAK_TABLE.splice(i < 0 ? WEAK_TABLE.length : i, WEAK_TABLE[i]?.[0] === elo ? 1 : 0, [elo, next]);
}

test.skipIf(!JOBS)('measure', async () => {
  const jobs: Job[] = JSON.parse(readFileSync(JOBS, 'utf8'));
  // What each batch ran with, beside its results.
  appendFileSync(`${OUT}.log`, `${new Date().toISOString()} ${JOBS} ${JSON.stringify(WEAK_TABLE)}\n`);
  const scores = new Map<string, number[]>(jobs.map((j) => [j.key, []]));
  if (existsSync(OUT)) for (const l of readFileSync(OUT, 'utf8').split('\n')) {
    const [key, score] = l.split(' ');
    scores.get(key!)?.push(Number(score));
  }
  const started = new Map(jobs.map((j) => [j.key, scores.get(j.key)!.length]));
  const end = Date.now() + 1000 * SECS;
  const worker = async () => {
    const engine = nodeEngine();
    while (Date.now() < end) {
      const job = jobs.find((j) => !finished(j, scores.get(j.key)!));
      if (!job) break;
      const aWhite = started.get(job.key)! % 2 === 0;
      started.set(job.key, started.get(job.key)! + 1);
      const chess = new Chess();
      const bot = findBot(job.a.bot);
      if (job.a.bot && !bot) throw new Error(`No bot ${job.a.bot}`);
      const strong = Math.max(job.a.elo, job.b.elo) >= 1400;
      let verdict: number | null = null;
      let decided = 0;
      // A game still running well after the batch's end is dropped, not judged.
      while (!chess.isGameOver() && verdict === null && Date.now() < end + 200_000) {
        const a = (chess.turn() === 'w') === aWhite;
        const u = await botMove(engine, chess.fen(), a ? job.a.elo : job.b.elo, undefined, 0, a ? bot : undefined);
        chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        const ply = chess.history().length;
        // Weak bots play to the end: they do not reliably win a won game. Strong ones are judged once it stays decided.
        if (!chess.isGameOver() && ((strong && ply % 10 === 0) || ply >= 300)) {
          const cp = (await engine.analyse(chess.fen(), { depth: 10, fresh: true })).cp * (aWhite ? 1 : -1);
          decided = Math.abs(cp) > 700 ? decided + 1 : 0;
          if (decided >= 2 || ply >= 300) verdict = cp > 300 ? 1 : cp < -300 ? 0 : 0.5;
        }
      }
      if (verdict === null && !chess.isGameOver()) break;
      const score = verdict ?? (chess.isCheckmate() ? Number((chess.turn() === 'w') !== aWhite) : 0.5);
      scores.get(job.key)!.push(score);
      appendFileSync(OUT, `${job.key} ${score} ${chess.history().length}\n`);
    }
  };
  await Promise.all([worker(), worker()]);
  for (const j of jobs) {
    const s = scores.get(j.key)!;
    if (s.length) { const e = estimate(s); console.log(j.key, s.length, Math.round(e.elo), Math.round(e.lo), Math.round(e.hi)); }
  }
}, (SECS + 400) * 1000);
