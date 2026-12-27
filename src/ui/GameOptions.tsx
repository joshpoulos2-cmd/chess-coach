import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { setTakebacks, takebacksOf, type GameKind } from '../core/aids';
import type { Settings } from '../core/types';
import { Button, Segmented, Sheet } from './common';
import type { Talk } from '../core/coach';
import { canSpeak } from '../core/speech';
import { setReadAloud } from './Speak';
import type { Aids } from '../core/types';
import { pieceUrl } from './piece';

const BOARDS: Settings['board'][] = ['wood', 'moss', 'walnut', 'slate', 'sand', 'ocean', 'plum', 'graphite', 'cherry'];
export const AID_LABELS: Record<keyof Aids, string> = { bar: 'Evaluation bar', threats: 'Threat arrows', suggest: 'Suggestions', feedback: 'Move feedback' };
export const AID_ORDER: (keyof Aids)[] = ['bar', 'threats', 'suggest', 'feedback'];

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} class="opt-row" onClick={() => onChange(!on)}>
      <span>{label}</span><i class={on ? 'switch on' : 'switch'} />
    </button>
  );
}

/** The sheet behind Options. Only what is passed in appears. */
export function GameOptions({ onClose, onFlip, draw, end, aids, rated, onUnrate, onAid, blind, onBlind, onNew, coach, chat, defaults, takebacks }: {
  onClose: () => void; onFlip: () => void;
  draw?: { off: boolean; go: () => void };
  end?: { label: 'Resign' | 'Abort'; go: () => void };
  aids?: Aids;
  /** Turning an aid on in a rated game asks first. */
  rated?: boolean; onUnrate?: () => void; onAid?: (key: keyof Aids, on: boolean) => void;
  blind?: boolean; onBlind?: () => void; onNew?: () => void;
  /** A game with the coach: how often it speaks, and whether aloud. */
  coach?: { talk: Talk; options: [Talk, string][]; onTalk: (v: Talk) => void };
  /** A bot opponent: what it may say. Facts and theories only matter for the unhinged ones. */
  chat?: { unhinged: boolean };
  /** Offer the page of game defaults. Left out where leaving the game for a moment would lose something. */
  defaults?: boolean;
  /** The kind of game whose takebacks can be switched here. */
  takebacks?: GameKind;
}) {
  const settings = useStore().data.profile.settings;
  const [asking, setAsking] = useState<keyof Aids | null>(null);
  const [looks, setLooks] = useState(false);
  const set = (change: (s: Settings) => void) => void store.commit((tx) => change(tx.profile.settings));
  const close = (then: () => void) => () => { onClose(); then(); };

  if (asking) return (
    <Sheet title="Make this game unrated?" onClose={() => setAsking(null)}>
      <p class="muted">With any aid on, this game will not change your rating.</p>
      <Button variant="primary" onClick={() => { onUnrate?.(); onAid?.(asking, true); setAsking(null); }}>Turn on, unrated</Button>
      <Button onClick={() => setAsking(null)}>Stay rated</Button>
    </Sheet>
  );
  const group = (children: ComponentChildren) => <div class="opt-group">{children}</div>;
  return (
    <Sheet title="Options" onClose={onClose}>
      <div class="opt-top">
        <Button icon="flip" onClick={close(onFlip)}>Flip board</Button>
        {draw && <Button onClick={close(draw.go)} disabled={draw.off}>Offer draw</Button>}
        {end && <Button variant="danger" icon="flag" onClick={close(end.go)}>{end.label}</Button>}
        {onNew && <Button icon="plus" onClick={close(onNew)}>New game</Button>}
      </div>
      {coach && <>
        <Segmented label="How often the coach speaks" value={coach.talk} onChange={coach.onTalk} options={coach.options} />
        {canSpeak() && group(<Switch label="Read aloud" on={!!settings.readAloud} onChange={setReadAloud} />)}
      </>}
      {chat && group(<>
        <Switch label="Bot chat" on={settings.botChat !== false} onChange={(v) => set((s) => { s.botChat = v; })} />
        {chat.unhinged && settings.botChat !== false && <>
          <Switch label="Facts" on={settings.facts !== false} onChange={(v) => set((s) => { s.facts = v; })} />
          <Switch label="Conspiracy theories" on={settings.theories !== false} onChange={(v) => set((s) => { s.theories = v; })} />
        </>}
      </>)}
      {group(<>
        <Switch label="Sound" on={settings.sound} onChange={(v) => set((s) => { s.sound = v; })} />
        {takebacks && <Switch label="Takebacks" on={takebacksOf(settings)[takebacks]} onChange={(v) => set((s) => setTakebacks(s, takebacks, v))} />}
        {aids && AID_ORDER.map((k) => (
          <Switch key={k} label={AID_LABELS[k]} on={aids[k]} onChange={(v) => (v && rated ? setAsking(k) : onAid?.(k, v))} />
        ))}
      </>)}
      <p class="muted small">Kept for your next game.</p>
      {onBlind && group(<Switch label={blind || !rated ? 'Blindfold' : 'Blindfold (unrated)'} on={!!blind} onChange={close(onBlind)} />)}
      {defaults && (
        <button type="button" class="opt-row opt-more" onClick={close(() => go('/settings/games'))}><span>All game defaults</span></button>
      )}
      <button type="button" class="opt-row opt-more" aria-expanded={looks} onClick={() => setLooks(!looks)}>
        <span>Board and pieces</span><em>{looks ? 'Hide' : 'Change'}</em>
      </button>
      {looks && <>
        <div class="swatches" role="group" aria-label="Board colours">
          {BOARDS.map((b) => (
            <button type="button" key={b} data-board={b} class={settings.board === b ? 'on' : ''} aria-label={b} aria-pressed={settings.board === b}
              onClick={() => set((s) => { s.board = b; })}><i /></button>
          ))}
        </div>
        <Segmented label="Pieces" value={settings.pieces} onChange={(v) => set((s) => { s.pieces = v; })}
          options={[['wood', 'Wood'], ['cburnett', 'Classic']]} />
        <div class="piece-peek" aria-hidden="true">
          {['wK', 'wQ', 'wN', 'bN', 'bQ', 'bK'].map((p) => <img key={p + settings.pieces} src={pieceUrl(p)} alt="" />)}
        </div>
        {group(<>
          <Switch label="Always promote to a queen" on={!!settings.autoQueen} onChange={(v) => set((s) => { s.autoQueen = v; })} />
          <Switch label="Confirm each move" on={!!settings.confirmMove} onChange={(v) => set((s) => { s.confirmMove = v; })} />
        </>)}
      </>}
    </Sheet>
  );
}
