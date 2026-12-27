import { Sure } from './Sure';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { pathLevel } from '../core/puzzlePath';
import { unlockAudio } from '../core/sound';
import type { Color, Profile } from '../core/types';
import { Button, Segmented, Sheet } from './common';
import { Count } from './Count';
import { cheering, runMilestone } from '../core/cheer';
import { Icon, type IconName } from './icons';
import { pieceUrl } from './piece';
import '../styles/puzzles.css';

export const prefs = (p: Profile) => p.puzzlePrefs ?? { difficulty: 0 as const, side: 'any' as const };

/** A move written with its piece drawn, as in "(queen)h6#". */
export function Figurine({ san, color }: { san: string; color: Color }) {
  const piece = /^[KQRBN]/.test(san) ? san[0]! : '';
  return (
    <span class="fig">
      {piece && <img src={pieceUrl((color === 'white' ? 'w' : 'b') + piece)} alt={{ K: 'King ', Q: 'Queen ', R: 'Rook ', B: 'Bishop ', N: 'Knight ' }[piece as 'K']} />}
      {san.slice(piece.length)}
    </span>
  );
}

/** The line above the board: a round badge, the move and a word about it. */
export function Verdict({ tone, san, color, title }: { tone: 'good' | 'bad' | 'info'; san?: string; color: Color; title: string }) {
  return (
    <div class={`verdict ${tone}`}>
      <i><Icon name={tone === 'good' ? 'check' : tone === 'bad' ? 'close' : 'hint'} size={16} /></i>
      {san && <Figurine san={san} color={color} />}
      <strong>{title}</strong>
    </div>
  );
}

/** The line above the board while it is your turn: a square in your colour and whose move it is. */
export function ToMove({ color, text }: { color: Color; text?: string }) {
  return (
    <div class="to-move">
      <i class={color} aria-hidden="true" />
      <strong>{color === 'white' ? 'White' : 'Black'} to move</strong>{text && <span>{text}</span>}
    </div>
  );
}

export function Act({ icon, label, onClick, disabled }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" class="act" onClick={onClick} disabled={disabled}>
      <Icon name={icon} size={22} /><span>{label}</span>
    </button>
  );
}

const clockText = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** Elo, its change, the current run, the time and the bar towards the next level. */
export function ScoreCard({ delta = 0, ms, runs }: { delta?: number; ms?: number; /** Says when a run of clean solves reaches a round number. */ runs?: boolean }) {
  const p = useStore().data.profile;
  const level = pathLevel(p);
  const run = p.pathRun ?? 0;
  const was = useRef(run);
  const [chip, setChip] = useState(0);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    const before = was.current;
    was.current = run;
    if (run < before) setChip(0);
    else if (runs && run > before && runMilestone(run) && cheering(p.settings)) setChip(run);
  }, [run]);
  useEffect(() => {
    if (!chip) return;
    const t = setTimeout(() => setChip(0), 1500);
    return () => clearTimeout(t);
  }, [chip]);
  return (
    <div class="score">
      <div class="score-row">
        <b><Count to={p.elo.puzzle} /><Sure p={p} /></b>
        {delta !== 0 && <em class={delta > 0 ? 'up' : 'down'}>{delta > 0 ? '+' : ''}{delta}</em>}
        <span class="run-say" role="status">{chip > 0 && <span class="run-chip">{chip} in a row</span>}</span>
        <button type="button" class="run" aria-label={`${run} clean solves in a row. What this means`} onClick={() => setAsked(true)}>
          <Icon name="flame" size={16} />{run}
        </button>
        {ms !== undefined && <span class="time"><Icon name="clock" size={14} />{clockText(ms)}</span>}
      </div>
      <div class="score-row">
        <div class="bar" role="progressbar" aria-label={`Level ${level.level}`} aria-valuemax={level.need} aria-valuenow={level.into}>
          <i style={{ width: `${(100 * level.into) / level.need}%` }} />
        </div>
        <span class="lvl">{level.level + 1}</span>
      </div>
      {asked && (
        <Sheet title={`${run} in a row`} onClose={() => setAsked(false)}>
          <p>Puzzles solved first time without a hint. A miss or a hint starts it again. It carries on from one day to the next.</p>
          <Button variant="primary" onClick={() => setAsked(false)}>Close</Button>
        </Sheet>
      )}
    </div>
  );
}

function PuzzleSettings({ onClose }: { onClose: () => void }) {
  const p = useStore().data.profile;
  const now = prefs(p);
  return (
    <Sheet title="Puzzle settings" onClose={onClose}>
      <Segmented label="Difficulty" value={now.difficulty} options={[[-300, 'Easier'], [0, 'Normal'], [200, 'Harder']]}
        onChange={(difficulty) => void store.commit((tx) => { tx.profile.puzzlePrefs = { ...prefs(tx.profile), difficulty }; })} />
      <Segmented label="Side to play" value={now.side} options={[['any', 'Either side'], ['white', 'White'], ['black', 'Black']]}
        onChange={(side) => void store.commit((tx) => { tx.profile.puzzlePrefs = { ...prefs(tx.profile), side }; })} />
      <Segmented label="Sound" value={p.settings.sound ? 1 : 0} options={[[1, 'Sound on'], [0, 'Sound off']]}
        onChange={(v) => { if (v) unlockAudio(); void store.commit((tx) => { tx.profile.settings.sound = !!v; }); }} />
      <p class="muted small">Difficulty and side apply from the next puzzle. Easier is 300 points below your level, harder 200 above.</p>
      <Button onClick={() => go('/settings')}>Board and pieces</Button>
      <Button variant="primary" onClick={onClose}>Done</Button>
    </Sheet>
  );
}

interface Props {
  title: string; sub?: ComponentChildren; right?: ComponentChildren; onBack: () => void;
  /** Offers difficulty, sound and board settings. */
  gear?: boolean;
  /** Leaves out your trail level beside the title. */
  noLevel?: boolean;
  /** One line above the board. */
  head: ComponentChildren;
  tone?: 'good' | 'bad';
  /** Hints and explanations, under the board. */
  say?: ComponentChildren; board: ComponentChildren; card: ComponentChildren; actions: ComponentChildren;
  /** A tap on the board or the line above it, used to skip a reply. */
  onTap?: () => void;
}

/** Header, one line, board, score and buttons are of fixed size; the text under the score takes what is left. */
export function PuzzleShell(p: Props) {
  const level = pathLevel(useStore().data.profile).level;
  const [open, setOpen] = useState(false);
  return (
    <main class="ps">
      <header class="ps-head">
        <Button variant="ghost" icon="back" label="Back" onClick={p.onBack} />
        <div class="ps-title">
          {!p.noLevel && <span class="ps-level" aria-label={`Level ${level}`}>{level}</span>}
          <div><h1>{p.title}</h1>{p.sub && <p>{p.sub}</p>}</div>
        </div>
        <div class="ps-right">{p.right ?? (p.gear && <Button variant="ghost" icon="settings" label="Puzzle settings" onClick={() => setOpen(true)} />)}</div>
      </header>
      <div class={`ps-line ${p.tone ?? ''}`} aria-live="polite" onPointerDown={p.onTap}>{p.head}</div>
      <div class="ps-board" onPointerDown={p.onTap}>{p.board}</div>
      <div class="ps-card">{p.card}</div>
      <section class="ps-text" aria-live="polite">{p.say}</section>
      <footer class="ps-bar">{p.actions}</footer>
      {open && <PuzzleSettings onClose={() => setOpen(false)} />}
    </main>
  );
}
