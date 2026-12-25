/** Playing a real person in the same room on one phone: the setup and the game. No engine here. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { replay, START_FEN } from '../core/chess';
import { controlLabel, formatClock } from '../core/clock';
import { loadEco, openingName } from '../core/eco';
import type { End } from '../core/friend';
import {
  addScore, answer, ask, BOARD_MODES, checkFlag, clearTable, move, nameOf, NEW_TOGETHER, newTable, playerAt, readTable,
  rematch, remainingMs, resign, running, scoreLine, setPaused, tableRecord, tidyName, timed, turnOf, writeTable,
  type Table as State,
} from '../core/local';
import { moveSound, play } from '../core/sound';
import type { Color } from '../core/types';
import { Board } from '../ui/Board';
import { Button, Page, Sheet } from '../ui/common';
import { BarButton, GameBar, GameFrame, Status, Strip, useOpening } from '../ui/GameFrame';
import { GameOptions } from '../ui/GameOptions';
import { GameOver } from '../ui/GameOver';
import { Icon } from '../ui/icons';
import { captures } from '../ui/PlayerRow';
import { dropReview } from '../ui/reviewJob';
import { TimeButton } from '../ui/setup';
import '../styles/library.css';
import '../styles/together.css';

export function Together({ playing }: { playing: boolean }) {
  return playing ? <Game /> : <Setup />;
}

function Setup() {
  const prefs = useStore().data.profile.together ?? NEW_TOGETHER;
  const [names, setNames] = useState(prefs.names);
  const [times, setTimes] = useState(prefs.times);
  const [apart, setApart] = useState(prefs.times[0] !== prefs.times[1]);
  const [board, setBoard] = useState(prefs.board);
  const [waiting, setWaiting] = useState(() => { const t = readTable(); return t && !t.end ? t : null; });

  const start = () => {
    const tidy: [string, string] = [tidyName(names[0]), tidyName(names[1])];
    if (tidy[0] && tidy[0].toLowerCase() === tidy[1].toLowerCase()) tidy[1] = `${tidy[1].slice(0, 18)} 2`;
    const both: [string, string] = apart ? times : [times[0], times[0]];
    void store.commit((tx) => { tx.profile.together = { ...tx.profile.together, names: tidy, times: both, board }; });
    writeTable(newTable([{ name: tidy[0], time: both[0] }, { name: tidy[1], time: both[1] }], 0, board));
    go('/play/together/game');
  };
  const swap = () => { setNames([names[1], names[0]]); setTimes([times[1], times[0]]); };
  const field = (i: 0 | 1) => {
    const colour = i ? 'Black' : 'White';
    return (
      <label class="tg-name">
        <span>{colour}</span>
        <input type="text" value={names[i]} maxLength={20} placeholder={colour} autocomplete="off" aria-label={`Name of the player with ${colour}`}
          onInput={(e) => { const v = e.currentTarget.value; setNames(i ? [names[0], v] : [v, names[1]]); }} />
      </label>
    );
  };

  return (
    <Page title="On one phone" class="lobby tg-setup" back={() => back('/play')}>
      <div class="lobby-scroll">
        {waiting && (
          <section class="tg-waiting">
            <p><b>{nameOf(waiting, 'white')} and {nameOf(waiting, 'black')}</b> have a game under way.</p>
            <Button variant="primary" onClick={() => go('/play/together/game')}>Resume</Button>
            <Button onClick={() => { clearTable(); setWaiting(null); }}>Close it</Button>
          </section>
        )}
        <div class="tg-names">
          <div>{field(0)}{field(1)}</div>
          <button type="button" class="tg-swap" aria-label="Swap colours" onClick={swap}><Icon name="flip" /></button>
        </div>
        <div class="setting">
          <h3>Clock</h3>
          {apart ? ([0, 1] as const).map((i) => (
            <div key={i} class="tg-clock">
              <span>{tidyName(names[i]) || (i ? 'Black' : 'White')}</span>
              <TimeButton value={times[i]} onPick={(k) => setTimes((t) => (i ? [t[0], k] : [k, t[1]]))} />
            </div>
          )) : <div class="tg-clock"><TimeButton value={times[0]} onPick={(k) => setTimes([k, k])} /></div>}
          <button type="button" role="switch" aria-checked={apart} class="opt-row tg-apart" onClick={() => setApart(!apart)}>
            <span>Different time for each</span><i class={apart ? 'switch on' : 'switch'} />
          </button>
        </div>
        <div class="setting" role="group" aria-label="Board">
          <h3>Board</h3>
          {BOARD_MODES.map(([mode, title, sub]) => (
            <button type="button" key={mode} class={`tg-mode${board === mode ? ' on' : ''}`} aria-pressed={board === mode} onClick={() => setBoard(mode)}>
              <b>{title}</b><small>{sub}</small>
            </button>
          ))}
        </div>
        <p class="muted small">No hints and no engine while you play. These games never change your Elo.</p>
      </div>
      <div class="lobby-dock">
        <Button variant="primary" block onClick={start}>Start</Button>
      </div>
    </Page>
  );
}

/** The stored game. Every change is written at once, so a reload or a call loses nothing. */
function useTable() {
  const ref = useRef<State | null | undefined>(undefined);
  const [, redraw] = useState(0);
  if (ref.current === undefined) ref.current = readTable();
  const set = (change: (t: State) => State) => {
    const was = ref.current!;
    const next = change(was);
    ref.current = next;
    if (next !== was) writeTable(next);
    redraw((n) => n + 1);
    // The score is counted once, the moment the game ends.
    if (next.end && !next.scored) {
      set((t) => ({ ...t, scored: true }));
      void store.commit((tx) => {
        const p = tx.profile.together ?? NEW_TOGETHER;
        tx.profile.together = { ...p, scores: addScore(p.scores, next) };
      });
    }
  };
  useEffect(() => {
    const tick = setInterval(() => {
      const t = ref.current;
      if (!t || !running(t)) return;
      writeTable(t);
      set(checkFlag);
    }, 100);
    // A call, the lock button or another app: the clock waits.
    const away = () => {
      const t = ref.current;
      if (document.visibilityState === 'hidden' && t && timed(t) && t.moves.length >= 2) set((s) => setPaused(s, true));
    };
    document.addEventListener('visibilitychange', away);
    addEventListener('pagehide', away);
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', away);
      removeEventListener('pagehide', away);
      // Leaving the screen stops the clock too.
      const t = ref.current;
      if (t && running(t)) writeTable(setPaused(t, true));
    };
  }, []);
  return { table: ref.current, set };
}

/** Keeps the screen on while a clock runs, where the phone allows it. */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    navigator.wakeLock?.request('screen').then((l) => { if (done) void l.release(); else lock = l; }, () => {});
    return () => { done = true; void lock?.release(); };
  }, [on]);
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Which way the board faces. When it follows the player, it turns half a second after the move, and
 * nothing can be picked up until it has finished, so it never turns under a finger.
 */
function useFacing(follow: boolean, turn: Color, over: boolean) {
  const [facing, setFacing] = useState<Color>(turn);
  const [spinning, setSpinning] = useState(false);
  const due = follow && !over && facing !== turn;
  useEffect(() => {
    if (!due) return;
    const t = setTimeout(() => { setFacing(turn); setSpinning(!reduced()); }, 500);
    return () => clearTimeout(t);
  }, [due, turn]);
  useEffect(() => {
    if (!spinning) return;
    const t = setTimeout(() => setSpinning(false), 350);
    return () => clearTimeout(t);
  }, [spinning]);
  return { facing: follow ? facing : ('white' as Color), spinning, busy: due || spinning };
}

const HOW: Partial<Record<End['reason'], string>> = {
  mate: 'by checkmate', stalemate: 'by stalemate', repetition: 'by threefold repetition', material: 'not enough material to mate',
  fifty: 'by the fifty move rule', agreed: 'by agreement', resign: 'by resignation',
};
const howItEnded = (end: End) => (end.reason !== 'flag' ? HOW[end.reason]!
  : end.result === '1/2-1/2' ? 'time ran out, but there is not enough material to mate' : 'on time');

/** Writes the finished game to the library, keeping any review it already has. */
async function save(t: State) {
  const record = tableRecord(t);
  await store.commit((tx) => {
    const old = tx.data.games[t.id];
    const { mine: _, ...kept } = old ?? record;
    tx.game(old ? { ...kept, userColor: record.userColor, ...(record.mine ? { mine: true } : {}) } : record);
    // No longer yours: its mistakes leave your reviews.
    if (!record.mine) for (const id of Object.keys(tx.data.cards)) if (id.startsWith(`m:${t.id}:`)) tx.uncard(id);
  });
  const name = openingName(await loadEco(), replay(START_FEN, t.moves).fens);
  const game = store.data.games[t.id];
  if (name && game && !game.opening) await store.commit((tx) => tx.game({ ...game, opening: name }));
}

function Game() {
  const { table, set } = useTable();
  useEffect(() => { if (!table) go('/play/together', true); }, []);
  if (!table) return null;
  return <Play key={table.id} t={table} set={set} />;
}

function Play({ t, set }: { t: State; set: (change: (t: State) => State) => void }) {
  const { games, profile } = useStore().data;
  const sound = profile.settings.sound;
  const { chess, fens, sans } = replay(START_FEN, t.moves);
  const ply = t.moves.length;
  const turn = turnOf(t);
  const end = t.end;
  const flat = t.board === 'flat';
  const [view, setView] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'options' | 'resign' | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [card, setCard] = useState(true);
  const at = view === null ? ply : Math.min(view, ply);
  const look = (n: number) => setView(n >= ply ? null : Math.max(0, n));
  const { facing, spinning, busy } = useFacing(t.board === 'turn', turn, !!end);
  const orientation: Color = flipped ? (facing === 'white' ? 'black' : 'white') : facing;
  const top: Color = orientation === 'white' ? 'black' : 'white';

  const heard = useRef({ ply, ended: !!end });
  useEffect(() => {
    const was = heard.current;
    heard.current = { ply, ended: !!end };
    if (ply > was.ply) play(moveSound(sans[ply - 1]!));
    if (ply !== was.ply) setView(null);
    if (end && !was.ended) { setSheet(null); setView(null); play('end'); }
  }, [ply, !!end]);
  useEffect(() => () => { if (!location.hash.startsWith('#/analysis/')) dropReview(); }, []);
  useAwake(running(t));
  const ms = remainingMs(t, turn);
  const low = running(t) && ms !== null && ms <= 10_000;
  useEffect(() => { if (low) play('tick'); }, [low, turn]);

  const material = captures(START_FEN, t.moves.slice(0, at));
  const openingHere = useOpening(fens.slice(0, at + 1));
  const row = (side: Color, far: boolean) => (
    <div class={`tg-row${far && flat ? ' tg-far' : ''}`}>
      <GameBar who={`p:${nameOf(t, side)}`} name={nameOf(t, side)} rating={playerAt(t, side).name ? (side === 'white' ? 'White' : 'Black') : undefined}
        color={side} taken={material.taken[side]} lead={material.lead[side]}
        ms={remainingMs(t, side) ?? undefined} active={!end && turn === side} />
    </div>
  );

  const asked: Color = t.asking === 'undo' ? turn : turn === 'white' ? 'black' : 'white';
  const message = () => {
    if (end) {
      return (
        <div class="gf-offer plain">
          <Status title={end.result === '1/2-1/2' ? `Draw ${howItEnded(end)}` : `${nameOf(t, end.result === '1-0' ? 'white' : 'black')} wins ${howItEnded(end)}`}
            text={scoreLine(profile.together?.scores, t)} />
          <Button onClick={() => setCard(true)}>Result</Button>
        </div>
      );
    }
    if (t.asking) {
      return (
        <div class="gf-offer" role="alert">
          <p>{t.asking === 'undo' ? `${nameOf(t, asked)}, allow undo?` : 'Agree a draw? Both players need to say yes.'}</p>
          <Button onClick={() => set((s) => answer(s, false))}>No</Button>
          <Button variant="primary" onClick={() => set((s) => answer(s, true))}>{t.asking === 'undo' ? 'Allow' : 'Agree'}</Button>
        </div>
      );
    }
    return <Status title={`${nameOf(t, turn)} to move${chess.inCheck() ? ', in check' : ''}`}
      text={ply < 2 && timed(t) ? 'Clocks start after both first moves.' : openingHere} />;
  };
  // Lying flat, words meant for Black read from Black's side.
  const messageFaces: Color = t.asking === 'undo' ? asked : turn;

  const record = end ? tableRecord(t) : null;
  const saved = games[t.id];
  const tick = (c: Color) => {
    const next = { ...t, mine: t.mine === c ? null : c };
    set(() => next);
    if (next.mine || saved) void save(next);
  };
  const review = () => void save(t).then(() => go(`/analysis/${t.id}`));
  const again = () => { dropReview(); setView(null); set((s) => rematch(s)); };
  const done = () => { dropReview(); clearTable(); go('/play/together', true); };

  const options = <BarButton icon="menu" label="Options" onClick={() => setSheet('options')} />;
  const steps = <>
    <BarButton icon="back" label="Back" name="Previous move" disabled={at === 0} onClick={() => look(at - 1)} />
    <BarButton icon="next" label="Forward" name="Next move" disabled={at === ply} onClick={() => look(at + 1)} />
  </>;
  const bar = end ? <>
    <BarButton icon="search" label="Review" accent disabled={!ply} onClick={review} />
    <BarButton icon="refresh" label="Rematch" onClick={again} />
    <BarButton icon="plus" label="New game" onClick={done} />
    {steps}
  </> : <>
    {options}
    <BarButton icon="undo" label="Undo" disabled={!ply || !!t.asking || t.paused} onClick={() => set((s) => ask(s, 'undo'))} />
    {timed(t) && <BarButton icon="clock" label={t.paused ? 'Resume' : 'Pause'} onClick={() => { setView(null); set((s) => setPaused(s, !s.paused)); }} />}
    {steps}
  </>;

  const canMove = !end && !t.paused && !busy && t.asking !== 'undo' && at === ply;
  const last = at ? t.moves[at - 1]! : null;
  const lead = captures(START_FEN, t.moves).lead.white;
  const face = (c: Color) => ({ who: `p:${nameOf(t, c)}`, name: nameOf(t, c) });
  const timeFacts: [string, string][] = (['white', 'black'] as const).flatMap((c) => {
    const left = remainingMs(t, c);
    return left === null ? [] : [[`${c === 'white' ? 'White' : 'Black'} time left`, formatClock(left)] as [string, string]];
  });
  const handicap = playerAt(t, 'white').time !== playerAt(t, 'black').time;
  const times = `${controlLabel(playerAt(t, 'white').time)} and ${controlLabel(playerAt(t, 'black').time)}`;

  return (
    <div class={`tg${flat ? ' tg-flat' : ''}${turn === 'black' ? ' tg-black' : ''}`}>
      <GameFrame
        title={`${nameOf(t, 'white')} v ${nameOf(t, 'black')}`} sub={handicap ? `Unrated, ${times}` : 'Unrated game'} onBack={() => back('/play')}
        right={<Button variant="ghost" icon={sound ? 'speaker' : 'mute'} label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => void store.commit((tx) => { tx.profile.settings.sound = !sound; })} />}
        strip={<Strip startFen={START_FEN} sans={sans} at={at} onPick={look} opening={openingHere} />}
        top={row(top, true)}
        board={<>
          <div class={`tg-turn${spinning ? ' spin' : ''}`}>
            <Board fen={fens[at]!} orientation={orientation} lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null}
              movable={canMove ? turn : false} onMove={(u) => set((s) => move(s, u))} />
          </div>
          {t.paused && !end && (
            <div class="tg-paused">
              <strong>Paused</strong>
              <p>Both clocks are stopped.</p>
              <Button variant="primary" onClick={() => set((s) => setPaused(s, false))}>Resume</Button>
            </div>
          )}
        </>}
        bottom={row(orientation, false)}
        message={<div class={`tg-say${flat && messageFaces === 'black' && !end ? ' tg-far' : ''}`}>{message()}</div>}
        bar={bar}
        over={end && card && record && (
          <GameOver game={saved ?? record} onClose={() => setCard(false)}
            title={end.result === '1/2-1/2' ? 'Draw' : `${nameOf(t, end.result === '1-0' ? 'white' : 'black')} wins`}
            over={{
              result: end.result, me: 'white', how: howItEnded(end), rating: null,
              facts: [['Moves', String(Math.ceil(ply / 2))], ...(timeFacts.length === 2 ? timeFacts
                : [['Material', lead > 0 ? `White +${lead}` : lead < 0 ? `Black +${-lead}` : 'Level'] as [string, string],
                  ['Pieces taken', String(captures(START_FEN, t.moves).taken.white.length + captures(START_FEN, t.moves).taken.black.length)] as [string, string]])],
              note: scoreLine(profile.together?.scores, t),
            }}
            me={face('white')} them={face('black')} onReview={review} onRematch={again} onNew={done}
          >
            <div class="tg-keep">
              <div class="help-chips" role="group" aria-label="Did you play?">
                {(['white', 'black'] as const).map((c) => (
                  <button type="button" key={c} class={t.mine === c ? 'on' : ''} aria-pressed={t.mine === c} disabled={!ply} onClick={() => tick(c)}>
                    {t.mine === c && <Icon name="check" size={16} />}I played {c === 'white' ? 'White' : 'Black'}
                  </button>
                ))}
                <button type="button" disabled={!ply || !!saved} onClick={() => void save(t)}>{saved ? 'Saved' : 'Save'}</button>
              </div>
              <p class="muted small center">{t.mine ? 'Saved, and counted in your statistics.' : 'Tick your colour to count it in your statistics.'}</p>
            </div>
          </GameOver>
        )}
      />
      {sheet === 'options' && (
        <GameOptions onClose={() => setSheet(null)} onFlip={() => setFlipped(!flipped)}
          draw={end ? undefined : { off: !!t.asking || t.paused, go: () => set((s) => ask(s, 'draw')) }}
          end={end ? undefined : { label: 'Resign', go: () => setSheet('resign') }}
          onNew={end ? done : undefined} />
      )}
      {sheet === 'resign' && !end && (
        <Sheet title="Who resigns?" onClose={() => setSheet(null)}>
          {(['white', 'black'] as const).map((c) => (
            <Button key={c} variant="danger" onClick={() => { setSheet(null); set((s) => resign(s, c)); }}>
              {playerAt(t, c).name ? `${nameOf(t, c)} (${c === 'white' ? 'White' : 'Black'}) resigns` : `${nameOf(t, c)} resigns`}
            </Button>
          ))}
          <Button onClick={() => setSheet(null)}>Keep playing</Button>
        </Sheet>
      )}
    </div>
  );
}

