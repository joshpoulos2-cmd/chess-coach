// A unit's words: the page before its first question, the sheet behind "?", and what the end page repeats.
import { useEffect, useState } from 'preact/hooks';
import type { Bite } from '../core/bites';
import { loadedIntros, loadIntros, type Intro, type Intros } from '../core/intros';
import type { Color } from '../core/types';
import { Board, type Arrow } from './Board';
import { Button, Sheet } from './common';
import '../styles/intro.css';

/** null while the words are on their way. */
export function useIntros(): Intros | null {
  const [all, set] = useState<Intros | null>(loadedIntros);
  useEffect(() => { if (!all) void loadIntros().then(set); }, []);
  return all;
}

export function Words({ intro, can }: { intro: Intro; can: string }) {
  const lesson = intro.line && <><h3>In this lesson</h3><p>{intro.line}</p></>;
  const whole = (
    <>
      <h3>The idea</h3>
      <p>{intro.idea}</p>
      {!intro.later && lesson}
      <h3>Why it matters</h3>
      <p>{intro.why}</p>
      <h3>How to spot it</h3>
      <ul>{intro.spot.map((s) => <li key={s}>{s}</li>)}</ul>
      <h3>Watch out for</h3>
      <p>{intro.slip}</p>
    </>
  );
  return (
    <div class="words">
      <p class="words-can">You will learn to {can}.</p>
      {intro.later ? <>
        {lesson}
        <h3>Watch out for</h3>
        <p>{intro.slip}</p>
        <details class="words-more"><summary>About the whole opening</summary>{whole}</details>
      </> : whole}
    </div>
  );
}

const move = (u: string): Arrow => ({ from: u.slice(0, 2), to: u.slice(2, 4) });

/** The position that pictures a unit: its first worked example, else its first position. */
export function example(bites: Bite[]): { fen: string; arrows: Arrow[] } | null {
  const show = bites.find((b) => b.k === 'show');
  if (show?.k === 'show') {
    return { fen: show.fen, arrows: [...show.arrows.map(move), ...show.marks.map((from) => ({ from, color: 'yellow' as const }))] };
  }
  const b = bites[0];
  if (!b) return null;
  if (b.k === 'watch') return { fen: b.fen, arrows: [move(b.uci)] };
  const fen = b.k === 'two' ? b.first.fen : b.k === 'speed' ? b.items[0]!.fen : b.fen;
  return { fen, arrows: [] };
}

export function IntroPage({ title, can, intro, bites, orientation, onStart, onBack }:
{ title: string; can: string; intro: Intro; bites: Bite[]; orientation?: Color; onStart: () => void; onBack: () => void }) {
  const at = example(bites);
  return (
    <main class="bs intro">
      <header class="bs-head">
        <Button variant="ghost" icon="back" label="Back" onClick={onBack} />
        <div class="bs-title"><h1>{title}</h1></div>
        <div class="bs-right" />
      </header>
      <div class="intro-scroll">
        <p class="words-can">You will learn to {can}.</p>
        {at && (
          <div class="intro-board">
            <Board fen={at.fen} arrows={at.arrows} orientation={orientation ?? (at.fen.split(' ')[1] === 'b' ? 'black' : 'white')} />
          </div>
        )}
        <Words intro={intro} can={can} />
      </div>
      <footer class="bs-actions"><Button variant="primary" onClick={onStart}>Start</Button></footer>
    </main>
  );
}

/** At the top of the end page: the one thing to remember, what to look at again, and the way back to the words. */
export function Remember({ title, can, intro, missed, again }: { title: string; can: string; intro: Intro; missed: number; again?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section class="remember">
      <p class="remember-keep"><strong>Remember:</strong> {intro.keep}</p>
      {missed > 0 && <p>You missed {missed}. Look at this again: {again ?? intro.slip}</p>}
      <Button variant="ghost" icon="info" onClick={() => setOpen(true)}>What this unit teaches</Button>
      {open && (
        <Sheet title={title} onClose={() => setOpen(false)}>
          <Words intro={intro} can={can} />
          <Button onClick={() => setOpen(false)}>Close</Button>
        </Sheet>
      )}
    </section>
  );
}
