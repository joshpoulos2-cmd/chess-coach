// One step of the ladder: its chapters, what it is for, and its test and game.
import { go } from '../app';
import { stepBot, stepRange, type Step } from '../core/ladder';
import { Button, Sheet } from './common';
import { Icon } from './icons';
import '../styles/ladder.css';

export function StepSheet({ step, onClose }: { step: Step; onClose: () => void }) {
  const { to, state } = step;
  const bot = stepBot(to);
  return (
    <Sheet title={step.title} onClose={onClose}>
      <p class="pzs-level">Step {step.n}: {stepRange(step)}</p>
      <ol class="step-chapters">
        {step.chapters.map((c, i) => (
          <li key={c.title}>
            <span>{i + 1}. {c.title}</span>
            <span class="count" aria-label={`${c.done} of ${c.of} done`}>{c.done === c.of && <Icon name="check" size={14} />}{c.done}/{c.of}</span>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => go(`/step/${to}/game`)}>
            <span>The game: beat {bot.name}, rated {bot.elo}</span>
            <span class="count">{state.game ? <><Icon name="check" size={14} />Done</> : <Icon name="next" size={16} />}</span>
          </button>
        </li>
      </ol>
      {step.goal && <div><h3 class="step-h">What you can do after this step</h3><p>{step.goal}</p></div>}
      <div class="step-take">
        <Button variant="primary" block onClick={() => go(`/step/${to}/test`)}>Take the {to} test</Button>
        <p class="muted small">{state.passed ? `Passed. Your best is ${state.best ?? state.test?.ok} of ${state.test?.of ?? 12}.`
          : 'Know this already? Pass the test and the lessons in this step are ticked off.'}</p>
      </div>
    </Sheet>
  );
}
