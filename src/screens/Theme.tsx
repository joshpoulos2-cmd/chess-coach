import { useEffect, useMemo, useState } from 'preact/hooks';
import { back, cameFrom, go, leave, store, useStore } from '../app';
import { isPuzzle, listsPuzzles } from '../core/trail';
import { findClue } from '../core/clue';
import { EXAMPLES } from '../core/examples';
import { pause, stepsDone, unpause } from '../core/paused';
import { fetchPuzzle, loadIndex } from '../core/puzzleData';
import { themeProgress } from '../core/puzzleStats';
import { recordPuzzle, seenPuzzles, seeTheme } from '../core/record';
import { targetRating } from '../core/select';
import { replay } from '../core/chess';
import { themeLabel } from '../core/stats';
import { THEMES } from '../core/themes';
import type { Puzzle } from '../core/types';
import { buildWalk } from '../core/walk';
import { Board } from '../ui/Board';
import { Button, Progress } from '../ui/common';
import { Act, PuzzleShell, ScoreCard, Verdict } from '../ui/PuzzleShell';
import { KingPic, TurnChip, turnIn } from '../ui/TurnChip';
import { PuzzleSolver } from '../ui/PuzzleSolver';

const GUIDED = 3;
const BEAT = 2600;

/** The next guided puzzle, preferring one whose clue can be told. */
async function guided(theme: string, used: Set<string>): Promise<Puzzle> {
  let puzzle: Puzzle;
  let tries = 0;
  do {
    const { profile, log } = store.data;
    const seen = new Set([...seenPuzzles(log), ...used]);
    puzzle = await fetchPuzzle({ target: targetRating(profile.elo.puzzle) - 100, themes: [theme], seen });
    used.add(puzzle.id);
    const line = replay(puzzle.fen, puzzle.moves.slice(0, 1));
    if (findClue(line.fens[1]!, puzzle.moves.slice(1), { fen: puzzle.fen, move: puzzle.moves[0]! }, puzzle.themes)) break;
  } while (++tries < 5);
  return puzzle;
}

/** Back to the puzzle that sent for the lesson, else to the Puzzles page: never into training gone by. */
const out = () => (isPuzzle(cameFrom()) ? back('/puzzles') : leave(listsPuzzles, '/puzzles'));

/** The worked example, playing itself until you take over. */
function Lesson({ theme, short, onDone, onSkip }: { theme: string; short: boolean; onDone: () => void; onSkip: () => void }) {
  const { profile, log } = useStore().data;
  const info = THEMES[theme]!;
  const example = EXAMPLES[theme]!;
  const walk = useMemo(() => buildWalk(example, example.moves), [theme]);
  // Step 0 introduces the idea; step n shows the position after n half-moves.
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const last = walk.line.length;
  useEffect(() => {
    if (!auto || step >= last) return;
    const t = setTimeout(() => setStep(step + 1), step === 0 ? BEAT + 1400 : BEAT);
    return () => clearTimeout(t);
  }, [step, auto]);

  const to = (n: number) => { setAuto(false); setStep(Math.max(0, Math.min(last, n))); };
  const at = Math.max(1, step);
  const u = walk.line[at - 1]!;
  const now = walk.steps.find((s) => s.ply === step);
  const color = example.fen.split(' ')[1] === 'w' ? 'black' : 'white';

  return (
    <PuzzleShell
      title={themeLabel(theme)} sub="Lesson" onBack={out}
      head={step === 0 ? <><KingPic color={color} /><strong>{short ? 'A quick reminder' : 'How it works'}</strong></>
        : now?.kind === 'you' ? <Verdict tone="good" san={now.san} color={color} title="Example" />
          : now?.kind === 'clue' ? <><KingPic color={color} /><strong>The clue</strong></> : <TurnChip color={turnIn(walk.fens[at]!)} />}
      say={step === 0 ? (
        short
          ? <><p><strong>Remember:</strong> {info.remember}</p><p>{info.spot}</p></>
          : <><p><strong>{info.what}</strong></p><p>How to spot it: {info.spot}</p></>
      ) : (
        <>
          <p>{now?.text || `${color === 'white' ? 'White' : 'Black'} to move in this example.`}</p>
          {step === last && walk.result && <p>{walk.result}</p>}
          {step === last && <p><strong>Remember:</strong> {info.remember}</p>}
        </>
      )}
      board={<Board fen={walk.fens[at]!} orientation={color} lastMove={[u.slice(0, 2), u.slice(2, 4)]} arrows={step ? now?.marks : []} />}
      card={
        <div class="score">
          <div class="score-row"><span>Your level: <strong>{themeProgress(profile, log, theme)}</strong></span></div>
          <Progress value={step / last} />
        </div>
      }
      actions={<>
        <Act icon="back" label="Previous" disabled={step === 0} onClick={() => to(step - 1)} />
        {step < last
          ? <Button variant="primary" icon="next" onClick={() => to(step + 1)}>{step === 0 ? 'Show me' : 'Next move'}</Button>
          : <Button variant="primary" onClick={onDone}>{short ? 'Back to puzzles' : 'Try three'}</Button>}
        <Act icon="arrow" label="Skip" onClick={onSkip} />
      </>}
    />
  );
}

/**
 * One theme: the idea, a worked example, then three guided puzzles.
 * `how` is "back" or "short" when another screen sent you here and expects you back, and "first" when mixed
 * training opened it before a puzzle.
 */
export function Theme({ theme, how }: { theme: string; how?: string }) {
  // A short reminder has no guided puzzles, so it neither reads nor forgets the place.
  const keepAs = how === 'short' ? null : `theme:${theme}`;
  const [from] = useState(() => (keepAs ? stepsDone(store.data.profile, keepAs, GUIDED) : 0));
  const [phase, setPhase] = useState<'lesson' | 'guided' | 'done'>(!from ? 'lesson' : from < GUIDED ? 'guided' : 'done');
  const [n, setN] = useState(from < GUIDED ? from : GUIDED - 1);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');
  const [used] = useState(() => new Set<string>());
  const known = !!THEMES[theme] && !!EXAMPLES[theme];

  useEffect(() => {
    if (!known) return go('/puzzles', true);
    void seeTheme(store, theme);
    loadIndex().catch(() => {});
    if (from > 0 && from < GUIDED) load(from);
  }, [theme]);
  const forget = () => { if (keepAs) void unpause(store, keepAs); };
  useEffect(() => { if (phase === 'done') forget(); }, [phase]);

  const practise = () => go(`/puzzles/train/${theme}`, true);
  const skip = () => {
    forget();
    if (how === 'first') go('/puzzles/train', true);
    else if (how) back('/puzzles');
    else practise();
  };
  const load = (i: number) => {
    setError('');
    setPuzzle(null);
    setN(i);
    setPhase('guided');
    guided(theme, used).then(setPuzzle, (e: Error) => setError(e.message));
  };

  if (!known) return null;
  if (phase === 'lesson') {
    return <Lesson theme={theme} short={how === 'short'} onSkip={skip} onDone={how === 'short' ? skip : () => load(0)} />;
  }
  const title = themeLabel(theme);
  if (phase === 'guided' && puzzle) {
    return (
      <PuzzleSolver
        key={puzzle.id} puzzle={puzzle} focusTheme={theme} clueNamed title={title} sub={`Guided ${n + 1} of ${GUIDED}`}
        onBack={out}
        onResult={(r) => {
          void recordPuzzle(store, puzzle, { ok: !r.wrong && !r.hint, ms: r.ms, mode: 'drill' });
          if (keepAs) void pause(store, keepAs, { fen: '', moves: [], n: n + 1 });
        }}
        onNext={() => (n + 1 < GUIDED ? load(n + 1) : setPhase('done'))}
      />
    );
  }
  return (
    <PuzzleShell
      title={title} onBack={out} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
      head={<strong>{phase === 'done' ? 'Lesson done' : error ? 'No puzzle yet' : 'Finding a puzzle'}</strong>}
      say={
        phase === 'done' ? <><p>Now find them without being told.</p><p>Remember: {THEMES[theme]!.remember}</p></>
          : error && <p>{error}</p>
      }
      card={<ScoreCard />}
      actions={
        phase === 'done' ? <><Button onClick={out}>Done</Button><Button variant="primary" onClick={practise}>Practise</Button></>
          : error ? <><Button onClick={() => { forget(); practise(); }}>Skip</Button><Button variant="primary" onClick={() => load(n)}>Try again</Button></> : null
      }
    />
  );
}
