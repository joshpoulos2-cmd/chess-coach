/** The unhinged opponents in a game: decides when to ask core/banter for a remark, and shows it. */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { loadTalk, type Rant } from '../content/unhinged';
import {
  fixes, gradeReaction, greet, hear, hearPooled, hot, isUnhinged, labelOf, rantOf, react, reading, reasons, remark, remember, situation, withLabel,
  type Context, type Entry, type Fix, type Voice,
} from '../core/banter';
import { findBot } from '../core/bots';
import { replay } from '../core/chess';
import { remaining } from '../core/clock';
import { heardIds, loadPool, poolOf, POOLS, type PoolItem, type PoolKey } from '../core/pools';
import type { CurrentGame, Game, MoveClass, Result } from '../core/types';
import { Button, Loading, Sheet } from './common';
import { Bubble, Portrait } from './GameFrame';
import { reviewJob } from './reviewJob';
import { Spoken } from './Speak';
import '../styles/banter.css';

/** Seconds on one move before they mention it. */
const SLOW = 45;

function useVoice(id: string | undefined): Voice | null {
  const [voice, set] = useState<Voice | null>(null);
  useEffect(() => {
    const bot = findBot(id);
    let live = true;
    if (bot) void loadTalk(bot.id)?.then((talk) => { if (live) set({ ...talk, id: bot.id, lines: bot.lines }); }, () => {});
    return () => { live = false; };
  }, [id]);
  return id && voice?.id === id ? voice : null;
}

/** What has been said and heard, read fresh so that effects in one pass see each other. */
type Items = Partial<Record<PoolKey, PoolItem[]>>;

function contextOf(voice: Voice, game: string, items: Items = {}): Context {
  const m = store.data.profile.banter;
  const { facts, theories } = store.data.profile.settings;
  const on = (kind: Rant['kind']) => (kind === 'true' ? facts : theories) !== false;
  const rants = voice.rants.filter((r) => on(r.kind));
  return { voice: { ...voice, rants }, said: m?.game?.id === game ? m.game.said : [], heard: m?.heard[voice.id] ?? [], told: m?.rants?.[voice.id],
    pools: POOLS.filter((p) => on(p.kind)).map((p) => ({ key: p.key, items: items[p.key] ?? [], bits: m?.pools?.[p.key]?.bits })) };
}

function keep(voice: Voice, game: string, e: Entry | null) {
  if (e) void store.commit((tx) => remember((tx.profile.banter ??= { heard: {} }), voice.id, game, e));
}

/** Sits wherever a rant is on screen: that is when it counts as heard. */
function Heard({ bot, id }: { bot: string; id: string }) {
  useEffect(() => {
    void store.commit((tx) => {
      const m = (tx.profile.banter ??= { heard: {} });
      // A piece from a pool is "f.12"; a written rant's id has no dot.
      const pool = poolOf(id);
      if (pool) hearPooled(m, pool.key, Number(id.slice(id.indexOf('.') + 1)));
      else hear(m, bot, id);
    });
  }, [bot, id]);
  return null;
}

/** A bubble that opens the sheet. It says so when the line did not all fit. */
function Tap({ onTap, children }: { onTap: () => void; children: ComponentChildren }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const p = el.current!.querySelector('.bubble-say p');
    el.current!.classList.toggle('cut', !!p && p.scrollHeight > p.clientHeight + 1);
  });
  return (
    <div class="taunt" ref={el} role="button" tabIndex={0} onClick={onTap}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}>{children}</div>
  );
}

const Label = ({ rant }: { rant: Rant }) => <b class={`rant-label ${rant.kind}`}>{labelOf(rant.kind)}</b>;

interface State {
  /** Your turn, with nothing else going on. */
  ready: boolean;
  visible: boolean;
  feedback: boolean;
  graded: { ply: number; cls: MoveClass } | null;
  ended: boolean;
}

/** Null unless this is a game against an unhinged bot with swearing allowed. */
export function useBanter(game: CurrentGame, { ready, visible, feedback, graded, ended }: State) {
  const { profile } = useStore().data;
  const bot = findBot(game.bot);
  // Never in a lesson with the coach.
  const on = isUnhinged(bot) && profile.settings.swear !== false && !game.lesson;
  const voice = useVoice(on ? bot!.id : undefined);
  /** The sheet, and the line picked from the list in it ('' for the latest). */
  const [open, setOpen] = useState<string | null>(null);
  const chat = profile.settings.botChat !== false;
  const { facts, theories } = profile.settings;
  const ply = game.moves.length;
  const me = game.userColor === 'white' ? 'w' : 'b';
  const said = profile.banter?.game?.id === game.id ? profile.banter.game.said : [];
  const context = () => contextOf(voice!, game.id, items.current);
  const say = (e: Entry | null) => keep(voice!, game.id, e);
  /** The file in use from each big pool. Another is loaded once everything in it has been heard. */
  const items = useRef<Items>({});
  const loading = useRef(new Set<PoolKey>());
  useEffect(() => {
    if (!voice || !chat || ended) return;
    for (const p of POOLS) {
      if ((p.kind === 'true' ? facts : theories) === false || loading.current.has(p.key)) continue;
      const kept = store.data.profile.banter?.pools?.[p.key];
      const heard = heardIds(kept?.bits);
      if (items.current[p.key]?.some((f) => !heard(f.id))) continue;
      loading.current.add(p.key);
      void loadPool(p.dir, kept?.bits, kept?.at).then((found) => {
        loading.current.delete(p.key);
        items.current[p.key] = found.items;
        if (!found.items.length) return;
        void store.commit((tx) => {
          const pools = ((tx.profile.banter ??= { heard: {} }).pools ??= {});
          // Everything in it has been heard: start the round again.
          if (found.exhausted) delete pools[p.key];
          else pools[p.key] = { ...pools[p.key], at: found.at };
        });
      });
    }
  }, [!!voice, chat, facts, theories, ply, ended]);

  const before = useRef(ply);
  useEffect(() => {
    const taken = ply < before.current;
    before.current = ply;
    if (voice && chat && taken && !ended) say(react(context(), 'undo', ply));
  }, [ply, !!voice]);

  useEffect(() => {
    if (!voice || !chat || ended) return;
    if (!context().said.length) return say(greet(context(), ply));
    if (!ready || context().said.some((e) => !e.move && e.ply === ply)) return;
    const clock = game.clock;
    say(remark(context(), {
      ply,
      reasons: reasons(game.startFen, game.moves, me, context().said, feedback),
      tags: situation(replay(game.startFen, game.moves).chess.fen(), me, {
        rated: game.rated, lowTime: !!clock && remaining(clock, game.userColor) < clock.base / 4,
      }),
      hot: hot(game.startFen, game.moves),
    }));
  }, [!!voice, chat, ply, ready, ended]);

  useEffect(() => {
    const uci = graded && game.moves[graded.ply];
    if (!voice || !chat || !feedback || !graded || !uci || ended) return;
    if (context().said.some((e) => e.move === uci && e.ply === graded.ply + 1)) return;
    say(gradeReaction(context(), graded.cls, game.startFen, game.moves, graded.ply));
  }, [!!voice, graded?.ply, graded?.cls, ended]);

  useEffect(() => {
    if (!voice || !chat || !ready || !visible || ended || open !== null) return;
    const t = setTimeout(() => {
      const { said } = context();
      if (!reading(voice, said, ply) && !said.some((e) => e.key.startsWith('youAreSlow.'))) say(react(context(), 'youAreSlow', ply));
    }, SLOW * 1000);
    return () => clearTimeout(t);
  }, [!!voice, chat, ready, visible, ply, ended, open]);

  if (!voice || !bot) return null;
  /** A kind that has just been switched off disappears from the bubble and the list at once. */
  const listed = said.filter((e) => { const r = rantOf(voice, e); return !r || (r.kind === 'true' ? facts : theories) !== false; });
  const latest = listed.at(-1);
  const onGrade = graded && said.find((e) => e.move && e.ply === graded.ply + 1 && e.move === game.moves[graded.ply]);
  const show = () => setOpen('');
  const tap = (bubble: ComponentChildren) => <Tap onTap={show}>{bubble}</Tap>;
  const rant = latest && rantOf(voice, latest);
  const shown = listed.find((e) => e.key === open) ?? latest;
  const full = shown && rantOf(voice, shown);

  return {
    /** Off: they say nothing during the game; the result card still has their part. */
    chat,
    /** There is something new on this move that is not about a move grade. */
    fresh: chat && !!latest && !latest.move && latest.ply === ply,
    /** A quip about a move that is long past. Rants stay up until the next one, to be read. */
    stale: !!latest && !rant && latest.ply < ply - 2,
    /** The clock waits while you read, but only in a game that is not rated. */
    paused: chat && open !== null && !game.rated,
    tap,
    /** Their reaction to your move. The app's explanation follows only when something went wrong. */
    graded: (text: string, slip: boolean) => (!onGrade ? text : slip ? `${onGrade.say} ${text}` : onGrade.say),
    bubble: (action?: ComponentChildren) => tap(
      <Bubble who={bot.id} title={rant ? <><Label rant={rant} /><span class={`tell-more${rant.more ? '' : ' cut-only'}`}>{rant.more ? 'Tell me more' : 'Read it all'}</span></> : undefined}
        // Its own button, not a way into the sheet.
        action={action && <span class="banter-act" onClick={(e) => e.stopPropagation()}>{action}</span>}>
        {latest?.say ?? voice.lines.start}
        {rant && open === null && <Heard bot={bot.id} id={rant.id} />}
      </Bubble>,
    ),
    speech: <Spoken text={ended || !latest ? '' : withLabel(voice, latest)} />,
    sheet: chat && open !== null && (
      <Sheet title={bot.name} onClose={() => setOpen(null)}>
        <div class="banter-head">
          <Portrait id={bot.id} />
          {full && <><Label rant={full} /><Heard bot={bot.id} id={full.id} /></>}
        </div>
        {shown && <p>{shown.say}</p>}
        {full?.more && <><p class="banter-full">{full.more}</p><Spoken text={`${labelOf(full.kind)}. ${full.more}`} /></>}
        {listed.length > 1 && (
          <>
            <h3>This game</h3>
            <ul class="banter-log">
              {[...listed].reverse().map((e) => {
                const r = rantOf(voice, e);
                // A pool fact is all there already.
                if (!r?.more) return <li key={e.key}>{r && <Label rant={r} />}{e.say}</li>;
                return (
                  <li key={e.key}>
                    <button type="button" aria-pressed={e === shown} onClick={(x) => {
                      setOpen(e.key);
                      x.currentTarget.closest('.sheet')!.scrollTop = 0;
                    }}><Label rant={r} />{e.say}<span class="tell-more">Tell me more</span></button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <Button onClick={() => setOpen(null)}>Close</Button>
      </Sheet>
    ),
    /** Their part of the result card. */
    card: (result: Result, how: string, saved: Game | undefined) => <Verdict voice={voice} name={bot.name} game={game} result={result} how={how} saved={saved} />,
  };
}

function Verdict({ voice, name, game, result, how, saved }: {
  voice: Voice; name: string; game: CurrentGame; result: Result; how: string; saved: Game | undefined;
}) {
  const me = game.userColor === 'white' ? 'w' : 'b';
  const [verdict] = useState(() => {
    const what = how === 'by resignation' ? 'youResign' : result === '1/2-1/2' ? 'draw'
      : (result === '1-0') === (me === 'w') ? 'youWin' : 'youLose';
    // Said once, even if the card is closed and opened again.
    const old = contextOf(voice, game.id).said.find((e) => e.key.startsWith(`${what}.`));
    if (old) return old.say;
    const e = react(contextOf(voice, game.id), what, game.moves.length);
    keep(voice, game.id, e);
    return e?.say ?? '';
  });
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Fix[] | null>(null);
  useEffect(() => {
    if (!open || !saved) return;
    let live = true;
    const found = saved.review ? Promise.resolve(saved.review) : reviewJob(saved).done;
    found.then((r) => { if (live) setList(fixes(contextOf(voice, game.id), r, saved.startFen, me)); }, () => {});
    return () => { live = false; };
  }, [open, saved?.id]);
  return (
    <>
      {verdict && <p class="verdict">{verdict}</p>}
      <Spoken text={verdict} />
      {saved && saved.moves.length >= 2 && <div class="fix-btn"><Button block onClick={() => setOpen(true)}>What {name} thinks you should fix</Button></div>}
      {open && (
        <Sheet title={`What ${name} thinks you should fix`} onClose={() => setOpen(false)}>
          {!list ? <Loading text="Reading your game" />
            : !list.length ? <p class="muted">The review found no big mistakes of yours in this one.</p>
              : (
                <ul class="banter-log fixes">
                  {list.map((f) => <li key={f.move}>{f.opener && <p>{f.opener}</p>}<p><b>{f.move}.</b> {f.text}</p></li>)}
                </ul>
              )}
          <Button onClick={() => setOpen(false)}>Close</Button>
        </Sheet>
      )}
    </>
  );
}
