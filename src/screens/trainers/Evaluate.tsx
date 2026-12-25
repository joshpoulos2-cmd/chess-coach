import { useState } from 'preact/hooks';
import { sanOf } from '../../core/chess';
import { loadEvals, type EvalRow } from '../../core/positions';
import { play } from '../../core/sound';
import { facts, pick, shuffle } from '../../core/vision';
import { evalBand } from '../../core/trainers';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { evalText } from '../../ui/EvalBar';
import { leave, Series, type ItemProps } from '../../ui/Round';

const NAMES = ['Black is winning', 'Black is clearly better', 'Black is slightly better', 'About equal',
  'White is slightly better', 'White is clearly better', 'White is winning'];

/** Each choice covers some of the seven bands, -3 to 3. */
const CHOICES: { label: string; bands: number[] }[][] = [
  [{ label: 'Black is better', bands: [-3, -2, -1] }, { label: 'About equal', bands: [0] }, { label: 'White is better', bands: [1, 2, 3] }],
  [{ label: 'Black winning', bands: [-3] }, { label: 'Black better', bands: [-2, -1] }, { label: 'Equal', bands: [0] },
    { label: 'White better', bands: [1, 2] }, { label: 'White winning', bands: [3] }],
  [{ label: 'Black winning', bands: [-3] }, { label: 'Black clearly', bands: [-2] }, { label: 'Black slightly', bands: [-1] },
    { label: 'Equal', bands: [0] }, { label: 'White slightly', bands: [1] }, { label: 'White clearly', bands: [2] }, { label: 'White winning', bands: [3] }],
];

async function load(): Promise<EvalRow[]> {
  const rows = await loadEvals();
  // An even spread, so "equal" or "winning" is never the safe guess.
  const groups = [-3, -2, -1, 0, 1, 2, 3].map((b) => rows.filter((r) => evalBand(r[1]) === b)).filter((g) => g.length);
  const out = new Set<EvalRow>(shuffle(groups).map((g) => pick(g)));
  while (out.size < 8 && out.size < rows.length) out.add(pick(rows));
  return shuffle([...out]).slice(0, 8);
}

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<EvalRow>) {
  const [fen, cp, best] = item;
  const [chosen, setChosen] = useState<number | null>(null);
  const choices = CHOICES[level - 1]!;
  const band = evalBand(cp);
  const right = choices.findIndex((c) => c.bands.includes(band));
  const turn = fen.split(' ')[1] === 'w' ? 'White' : 'Black';
  const points = level === 1 ? 1 : 2;

  const choose = (i: number) => {
    setChosen(i);
    const score = i === right ? points : points > 1 && Math.abs(i - right) === 1 ? 1 : 0;
    play(score === points ? 'tick' : 'fail');
    onScore(score, points);
  };

  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} right={`${turn[0]} to move`}
      board={<Board fen={fen} orientation="white" arrows={chosen === null ? [] : [{ from: best.slice(0, 2), to: best.slice(2, 4) }]} />}
      panel={chosen === null ? <>
        <p class="ask">{turn} to move. Who is better, and by how much?</p>
        <div class={`choices n${choices.length}`}>{choices.map((c, i) => <Button key={c.label} onClick={() => choose(i)}>{c.label}</Button>)}</div>
      </> : (
        <Feedback tone={chosen === right ? 'good' : 'bad'} title={`${NAMES[band + 3]} (${evalText({ cp, mate: null })})`}>
          {chosen === right ? '' : `You said: ${choices[chosen]!.label.toLowerCase()}. `}
          {facts(fen).join(' ')} The engine would play {sanOf(fen, best)}.
        </Feedback>
      )}
      actions={chosen === null ? null : <Button variant="primary" onClick={onNext}>{nextLabel}</Button>}
    />
  );
}

export const EvaluateTrainer = () => (
  <Series id="evaluate" load={load} Item={Item}
    about="Eight real positions, checked by the engine in advance. Count material, then look at king safety and activity. A near miss earns half from level 2." />
);
