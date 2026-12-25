import { useRef, useState } from 'preact/hooks';
import { play } from '../../core/sound';
import { ALL_SQUARES, colourName, colourWhy, isLight, pick, sameDiagonal, shuffle } from '../../core/vision';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';
import { useCountdown } from '../../ui/useCountdown';

const SECONDS = [0, 4, 5, 5];
interface Item { a: string; b?: string }

async function load(level: number): Promise<Item[]> {
  return shuffle(ALL_SQUARES).slice(0, 20).map((a) => {
    if (level < 3) return { a };
    const others = ALL_SQUARES.filter((s) => s !== a);
    // Half the pairs should be a yes.
    const yes = others.filter((s) => (level === 3 ? isLight(s) === isLight(a) : sameDiagonal(a, s)));
    const no = others.filter((s) => !yes.includes(s));
    return { a, b: pick(Math.random() < 0.5 ? yes : no) };
  });
}

/** A plain board with no names, showing the squares once the answer is in. */
function Plain({ marks }: { marks: string[] }) {
  return (
    <div class="coord-board">
      {[...'87654321'].map((r, y) => [...'abcdefgh'].map((f, x) => (
        <button type="button" key={f + r} tabIndex={-1} aria-hidden="true" class={`${(x + y) % 2 ? 'dark' : 'light'}${marks.includes(f + r) ? ' marked' : ''}`}>
          {marks.includes(f + r) && <b>{f + r}</b>}
        </button>
      )))}
    </div>
  );
}

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<Item>) {
  const { a, b } = item;
  const [result, setResult] = useState<boolean | null>(null);
  const settled = useRef(false);
  const truth = level < 3 ? isLight(a) : level === 3 ? isLight(a) === isLight(b!) : sameDiagonal(a, b!);
  const settle = (ok: boolean) => {
    if (settled.current) return;
    settled.current = true;
    setResult(ok);
    play(ok ? 'tick' : 'fail');
    onScore(Number(ok), 1);
    if (ok) setTimeout(onNext, 700);
  };
  const left = useCountdown(SECONDS[level - 1]!, result === null, () => settle(false));
  const why = level < 3 ? colourWhy(a) : level === 3 ? `${a} is ${colourName(a)} and ${b} is ${colourName(b!)}.`
    : sameDiagonal(a, b!) ? `From ${a} to ${b} the files and ranks change by the same amount.` : `The files and ranks between ${a} and ${b} change by different amounts.`;
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} right={result === null && SECONDS[level - 1] ? `${left}s` : undefined}
      board={<Plain marks={result === null ? [] : [a, ...(b ? [b] : [])]} />}
      panel={result === null ? <>
        <div class="coord-target">{b ? `${a} ${b}` : a}</div>
        <p class="muted center">{level < 3 ? 'Light or dark?' : level === 3 ? 'Same colour?' : 'On one diagonal?'}</p>
      </> : (
        <Feedback tone={result ? 'good' : 'bad'} title={level < 3 ? `${a} is ${colourName(a)}` : truth ? 'Yes' : 'No'}>{why}</Feedback>
      )}
      actions={result === null ? <>
        <Button onClick={() => settle(truth)}>{level < 3 ? 'Light' : 'Yes'}</Button>
        <Button onClick={() => settle(!truth)}>{level < 3 ? 'Dark' : 'No'}</Button>
      </> : result ? null : <Button variant="primary" onClick={onNext}>{nextLabel}</Button>}
    />
  );
}

export const SquaresTrainer = () => (
  <Series id="squares" load={load} Item={Item} about="Twenty quick questions with no coordinates. Knowing colours helps with bishops and knights." />
);
