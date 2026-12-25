import type { Evaluation } from './types';

export interface PvLine extends Evaluation { pv: string[] }
export interface Analysis extends Evaluation { best: string; lines: PvLine[] }
export interface AnalyseOptions {
  movetime?: number; depth?: number; multipv?: number;
  /** Node limit: the same strength on fast and slow devices. */
  nodes?: number;
  /** UCI_Elo strength limit. Omit for full strength. */
  elo?: number;
  signal?: AbortSignal;
  /** Forget earlier analysis first, so a bot is not helped by the coach's deep search. */
  fresh?: boolean;
  /** Spare-time work: it waits for a quiet engine and is stopped and started again around anyone else. */
  background?: boolean;
}
export interface WorkerLike {
  postMessage(msg: string): void;
  terminate(): void;
  onmessage: ((e: { data: unknown }) => void) | null;
  onerror: ((e: unknown) => void) | null;
}

export const mateCp = (mate: number) => Math.sign(mate) * (10_000 - Math.min(99, Math.abs(mate)) * 10);

/** Parses one "info ... score ... pv ..." line into white-relative numbers. */
export function parseInfo(line: string, whiteToMove: boolean): { idx: number; line: PvLine } | null {
  const score = / score (cp|mate) (-?\d+)/.exec(line);
  const pv = / pv (.+)$/.exec(line);
  if (!score || !pv || / (lowerbound|upperbound) /.test(line)) return null;
  const sign = whiteToMove ? 1 : -1;
  const n = Number(score[2]) * sign;
  const mate = score[1] === 'mate' ? n : null;
  return {
    idx: Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1,
    line: { cp: mate === null ? n : mateCp(mate), mate, pv: pv[1]!.trim().split(' ') },
  };
}

const aborted = () => new DOMException('Cancelled', 'AbortError');
/** How long the engine must have been unwanted before spare-time work starts. */
const QUIET = 400;

/** One worker, one job at a time. */
export class Engine {
  private worker: WorkerLike | null = null;
  private onLine: ((l: string) => void) | null = null;
  private onCrash: ((e: Error) => void) | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  /** Ordinary jobs waiting or running, and when the last one finished. */
  private wanted = 0;
  private freeSince = 0;
  private cut: AbortController | null = null;
  /** While true, spare-time work does not start. */
  hold: () => boolean = () => false;

  constructor(private spawn: () => WorkerLike) {}

  analyse(fen: string, opts: AnalyseOptions = {}): Promise<Analysis> {
    if (opts.background) return this.spare(fen, opts);
    this.wanted++;
    this.cut?.abort();
    const job = this.queue.then(() => this.run(fen, opts));
    this.queue = job.catch(() => {}).then(() => { if (!--this.wanted) this.freeSince = Date.now(); });
    return job;
  }

  private async spare(fen: string, opts: AnalyseOptions): Promise<Analysis> {
    for (;;) {
      while (this.cut || this.wanted || this.hold() || Date.now() - this.freeSince < QUIET) {
        if (opts.signal?.aborted) throw aborted();
        await new Promise((r) => setTimeout(r, QUIET / 2));
      }
      if (opts.signal?.aborted) throw aborted();
      const cut = (this.cut = new AbortController());
      const stop = () => cut.abort();
      opts.signal?.addEventListener('abort', stop);
      const job = this.queue.then(() => this.run(fen, { ...opts, signal: cut.signal }));
      this.queue = job.catch(() => {});
      try {
        return await job;
      } catch (e) {
        // Stopped for someone else: take the same position again later.
        if (!cut.signal.aborted || opts.signal?.aborted) throw e;
      } finally {
        this.cut = null;
        opts.signal?.removeEventListener('abort', stop);
      }
    }
  }

  /**
   * The phone may have killed the worker while the app was away, with no error to say so.
   * Start afresh: a job in hand is then run again on the new one.
   */
  restart() {
    if (this.onCrash) this.onCrash(new Error('The engine was stopped.'));
    else this.kill();
  }

  private kill() {
    this.worker?.terminate();
    this.worker = null;
  }

  private wait(token: string, start: () => void, ms: number, onLine?: (l: string) => void): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('The engine stopped responding.')), ms);
      const fail = (e: Error) => { done(); this.kill(); reject(e); };
      const done = () => { clearTimeout(timer); this.onLine = null; this.onCrash = null; };
      this.onCrash = fail;
      this.onLine = (l) => {
        if (l.startsWith(token)) { done(); resolve(l); } else onLine?.(l);
      };
      start();
    });
  }

  private send(msg: string) { this.worker?.postMessage(msg); }

  private async boot() {
    if (this.worker) return;
    const w = this.spawn();
    w.onmessage = (e) => { for (const l of String(e.data).split('\n')) this.onLine?.(l); };
    w.onerror = () => this.onCrash?.(new Error('The engine crashed.'));
    this.worker = w;
    await this.wait('uciok', () => this.send('uci'), 30_000);
  }

  /** A worker that crashed or went silent is replaced, and the position gets one more go. */
  private async run(fen: string, o: AnalyseOptions): Promise<Analysis> {
    try {
      return await this.once(fen, o);
    } catch (e) {
      if (o.signal?.aborted) throw e;
      return this.once(fen, o);
    }
  }

  private async once(fen: string, o: AnalyseOptions): Promise<Analysis> {
    if (o.signal?.aborted) throw aborted();
    await this.boot();
    this.send(`setoption name MultiPV value ${o.multipv ?? 1}`);
    this.send(`setoption name UCI_LimitStrength value ${o.elo ? 'true' : 'false'}`);
    if (o.elo) this.send(`setoption name UCI_Elo value ${Math.max(1320, o.elo)}`);
    if (o.fresh) this.send('ucinewgame');
    await this.wait('readyok', () => this.send('isready'), 30_000);
    if (o.signal?.aborted) throw aborted();
    const white = fen.split(' ')[1] === 'w';
    const lines: PvLine[] = [];
    const stop = () => this.send('stop');
    o.signal?.addEventListener('abort', stop);
    try {
      // A depth and a time together stop at whichever comes first.
      const limit = o.depth ? `depth ${o.depth}${o.movetime ? ` movetime ${o.movetime}` : ''}`
        : o.nodes ? `nodes ${o.nodes}` : `movetime ${o.movetime ?? 500}`;
      const best = await this.wait(
        'bestmove',
        () => { this.send(`position fen ${fen}`); this.send(`go ${limit}`); },
        (o.movetime ?? 10_000) + 15_000,
        (l) => {
          const info = l.startsWith('info') ? parseInfo(l, white) : null;
          if (info) lines[info.idx] = info.line;
        },
      );
      if (o.signal?.aborted) throw aborted();
      const move = best.split(' ')[1] ?? '';
      const top = lines[0] ?? { cp: 0, mate: null, pv: [move] };
      return { best: move, cp: top.cp, mate: top.mate, lines: lines.filter(Boolean) };
    } finally {
      o.signal?.removeEventListener('abort', stop);
    }
  }
}

/** An absence longer than this may have cost the worker its life. */
const AWAY = 5000;

let shared: Engine | null = null;
export const getEngine = () => {
  if (shared) return shared;
  const engine = (shared = new Engine(() => new Worker(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`) as unknown as WorkerLike));
  let hidden = 0;
  globalThis.document?.addEventListener('visibilitychange', () => {
    if (document.hidden) hidden = Date.now();
    else if (hidden && Date.now() - hidden > AWAY) engine.restart();
  });
  return engine;
};
