/** The pieces the setup screens share: clock, colour, help, opening and the start of a game. */
import openings from '#openings';
import { useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { botAids, setBotAids } from '../core/aids';
import { nearestLevel } from '../core/bot';
import { coachElo } from '../core/coach';
import { category, CLASSICAL, controlKey, controlLabel, parseControl, PRESETS } from '../core/clock';
import { newGame, type ColourChoice, type GameChoice } from '../core/newGame';
import { buildLine } from '../core/pgn';
import { ratingOf } from '../core/rating';
import { abandonGame, lossOnAbandon, newId, worthAsking } from '../core/record';
import type { Aids } from '../core/types';
import { AID_NAMES } from './AidsSheet';
import { Button, Sheet } from './common';
import { Icon } from './icons';
import { pieceUrl } from './piece';
import '../styles/playtab.css';

const CATEGORY_NAME = { none: 'untimed', bullet: 'bullet', blitz: 'blitz', rapid: 'rapid' };

export const coachOn = () => {
  const p = store.data.profile;
  return p.settings.coach ?? p.elo.play < 1200;
};

export const timeText = (key: string) => {
  const c = parseControl(key);
  if (!c) return 'No clock';
  const group = key === CLASSICAL ? 'Classical' : PRESETS.find((g) => g.items.includes(key))?.name ?? 'Custom';
  return `${controlLabel(key)} ${group}`;
};

/** Your rating for the chosen clock, and the strength matched to it unless you have set your own. */
export function useStrength() {
  const p = useStore().data.profile;
  const cat = category(parseControl(p.settings.time));
  const rating = ratingOf(p, cat);
  const matched = nearestLevel(rating.elo);
  return { matched, rating, ratingName: CATEGORY_NAME[cat], elo: p.settings.strength ?? matched };
}

export const matchText = (elo: number, matched: number) =>
  (elo === matched ? 'Matched to you' : elo > matched ? 'Stronger than you' : 'Easier than you');

export const setStrength = (elo: number, matched: number) =>
  void store.commit((tx) => { tx.profile.settings.strength = elo === matched ? undefined : elo; });

export function TimeButton({ value, onPick, custom = true }: { value: string; onPick: (key: string) => void; custom?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" class="time-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon name="clock" size={20} /><b>{timeText(value)}</b><Icon name="next" size={16} />
      </button>
      {open && <TimeSheet value={value} custom={custom} onPick={onPick} onClose={() => setOpen(false)} />}
    </>
  );
}

function TimeSheet({ value, onPick, onClose, custom }: { value: string; onPick: (key: string) => void; onClose: () => void; custom: boolean }) {
  const listed = PRESETS.some((g) => g.items.includes(value)) || value === CLASSICAL || value === 'none';
  const [own, setOwn] = useState(custom && !listed);
  const control = parseControl(value);
  const tile = (key: string, label: string = controlLabel(key)) => (
    <button type="button" key={key} class={!own && value === key ? 'on' : ''} aria-pressed={!own && value === key}
      onClick={() => { onPick(key); onClose(); }}>{label}</button>
  );
  const slide = (base: number, inc: number) => onPick(controlKey({ base, inc }));
  return (
    <Sheet title="Time control" onClose={onClose}>
      <div class="times">
        {PRESETS.map((g) => (
          <div key={g.name} class="time-group">
            <h3>{g.name}</h3>
            <div class="tiles">{g.items.map((k) => tile(k))}</div>
          </div>
        ))}
        <div class="time-rest">
          <div class="time-group"><h3>Classical</h3><div class="tiles">{tile(CLASSICAL)}</div></div>
          <div class="time-group"><h3>No clock</h3><div class="tiles">{tile('none', 'None')}</div></div>
          {custom && (
            <div class="time-group">
              <h3>Custom</h3>
              <div class="tiles">
                <button type="button" class={own ? 'on' : ''} aria-pressed={own}
                  onClick={() => { setOwn(true); if (!control) slide(600, 5); }}>Set</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {own && control && (
        <>
          <label class="setting">
            <h3>Minutes each: {control.base / 60}</h3>
            <input type="range" min={1} max={90} value={control.base / 60} onInput={(e) => slide(Number(e.currentTarget.value) * 60, control.inc)} />
          </label>
          <label class="setting">
            <h3>Seconds added per move: {control.inc}</h3>
            <input type="range" min={0} max={30} value={control.inc} onInput={(e) => slide(control.base, Number(e.currentTarget.value))} />
          </label>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </>
      )}
      <p class="muted small">In games against bots and the coach, the clock pauses when you leave the game or the app.</p>
    </Sheet>
  );
}

export const pickTime = (key: string) => void store.commit((tx) => { tx.profile.settings.time = key; });

export function ColourPick({ value, onChange }: { value: ColourChoice; onChange: (c: ColourChoice) => void }) {
  return (
    <div class="colour-pick" role="group" aria-label="Your colour">
      {(['white', 'random', 'black'] as const).map((c) => (
        <button type="button" key={c} class={value === c ? 'on' : ''} aria-pressed={value === c}
          aria-label={c === 'random' ? 'Random colour' : c === 'white' ? 'Play White' : 'Play Black'} onClick={() => onChange(c)}>
          {c === 'random'
            ? <span class="half"><img src={pieceUrl('wK')} alt="" /><img src={pieceUrl('bK')} alt="" /></span>
            : <img src={pieceUrl(c === 'white' ? 'wK' : 'bK')} alt="" />}
        </button>
      ))}
    </div>
  );
}

export const pickColour = (c: ColourChoice) => void store.commit((tx) => { tx.profile.settings.playColour = c; });

/** Coach mode and the four board aids as switches. */
export function HelpChips({ coach, onCoach, aids }: { coach: boolean; onCoach: (on: boolean) => void; aids: Aids }) {
  const chip = (label: string, on: boolean, set: () => void) => (
    <button type="button" key={label} class={on ? 'on' : ''} aria-pressed={on} onClick={set}>
      {on && <Icon name="check" size={16} />}{label}
    </button>
  );
  return (
    <div class="help-chips">
      {chip('Stop me after mistakes', coach, () => onCoach(!coach))}
      {AID_NAMES.map(([key, label]) => chip(label, aids[key], () => void store.commit((tx) => {
        setBotAids(tx.profile.settings, { ...aids, [key]: !aids[key] });
      })))}
    </div>
  );
}

/** The repertoire line chosen as a start, "id/line", or nothing. */
export function openingStart(key: string) {
  const [id, line] = key.split('/');
  const o = openings.find((x) => x.id === id);
  return o && { side: o.side, moves: buildLine(o.lines[Number(line)]!.pgn).slice(0, 6).map((m) => m.uci) };
}

export function RepertoirePick({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const repertoire = useStore().data.profile.repertoire;
  const mine = openings.filter((o) => repertoire.includes(o.id));
  if (!mine.length) return null;
  return (
    <label class="setting">
      <h3>Start from my openings (does not change your Elo)</h3>
      <select value={value} onChange={(e) => onChange(e.currentTarget.value)}>
        <option value="">Normal start</option>
        {mine.flatMap((o) => o.lines.map((l, i) => <option key={o.id + i} value={`${o.id}/${i}`}>{o.name}: {l.name}</option>))}
      </select>
    </label>
  );
}

export interface Start extends Omit<GameChoice, 'aided' | 'control'> {
  kind: 'bot' | 'coach';
  /** Set when coach mode was chosen by hand; remembered for untimed games. */
  coachChoice?: boolean | null;
  /** A step's game: no aids whatever is switched on, the setup's memory is left alone, and it takes this screen's place. */
  step?: number;
}

/** Starts the game, asking first if that would lose a rated one. Render `asking` somewhere on the screen. */
export function useStartGame(onKeep?: () => void) {
  const [held, setHeld] = useState<Start | null>(null);
  const begin = ({ kind, coachChoice, step, ...choice }: Start) => {
    void store.commit((tx) => {
      const s = tx.profile.settings;
      const control = parseControl(s.time);
      if (!step) s.lastPlay = kind;
      if (!control && coachChoice != null) s.coach = coachChoice === (tx.profile.elo.play < 1200) ? null : coachChoice;
      const lesson = kind === 'coach' && !s.quietCoach;
      // The coach plays at your level, moved by your recent results unless you set the strength.
      const elo = lesson && s.strength === undefined ? coachElo(ratingOf(tx.profile, 'none').elo, tx.profile.coachRun) : choice.elo;
      // A quiet coach game has no aids on the board, so none of them can unrate it.
      const aided = kind === 'coach' || step ? false : Object.values(botAids(s)).some(Boolean);
      const game = newGame({ ...choice, elo, ...(kind === 'coach' ? { coach: true } : {}), ...(lesson ? { lesson } : {}), control, aided }, newId(), Date.now());
      tx.current(step ? { ...game, step } : game);
    });
    go('/game', !!step);
  };
  const start = (s: Start) => {
    const current = store.data.current;
    if (current && worthAsking(current)) return setHeld(s);
    begin(s);
  };
  const keep = () => { setHeld(null); onKeep?.(); };
  const asking = held && (
    <Sheet title="Abandon the current game?" onClose={keep}>
      <p class="muted">{store.data.current && lossOnAbandon(store.data.current) ? 'It is rated and under way, so it counts as a loss.'
        : 'It is still under way. Starting a new game ends it.'}</p>
      <Button variant="danger" onClick={() => { setHeld(null); void abandonGame(store); begin(held); }}>
        {store.data.current && lossOnAbandon(store.data.current) ? 'Take the loss and start' : 'End it and start'}</Button>
      <Button onClick={keep}>Keep the game</Button>
    </Sheet>
  );
  return { start, asking };
}
