// The end of a set of pattern puzzles: how it went, and where to next.
import { go, leave, store } from '../app';
import { buildCourse } from '../core/course';
import { knowsIt, setScore, type PatternSet } from '../core/patternSet';
import { themeLabel } from '../core/stats';
import { Button, Page } from './common';
import { Icon } from './icons';
import { useTracks } from './useTracks';
import '../styles/intro.css';

export function SetEnd({ theme, set, onMore, onBack }: {
  theme: string; set: PatternSet;
  onMore: (harder: boolean) => void;
  onBack: () => void;
}) {
  const tracks = useTracks();
  const next = tracks ? buildCourse(store.data.profile, tracks).next : null;
  const { right, best } = setScore(set.results);
  const passed = knowsIt(set);
  const onward = (variant: 'primary' | 'secondary') => next && <Button variant={variant} block onClick={() => go(next.to)}>
    {next.kind === 'test' || next.kind === 'game' ? 'Next' : 'Next lesson'}: {next.title}
  </Button>;
  return (
    <Page title="Set complete" back={onBack} class="set-end">
      <div class="unit-end">
        {passed && <span class="unit-badge"><Icon name="check" size={44} /></span>}
        <h2>{themeLabel(theme)}</h2>
        <p class="unit-goal">{right} of {set.results.length} right first time</p>
        <p>Best run in this set: {best}.</p>
        <p>{passed ? 'You know this pattern at this level.' : 'Worth another set. The ones you missed will come back in your reviews.'}</p>
        <p class="muted small">Practice does not change your puzzle Elo.</p>
        {!passed && <Button variant="ghost" onClick={() => go(`/puzzles/theme/${theme}/short`)}>See the short lesson</Button>}
      </div>
      {passed ? <>
        {onward('primary')}
        <Button variant={next ? 'secondary' : 'primary'} block onClick={() => onMore(true)}>10 more, harder</Button>
      </> : <>
        <Button variant="primary" block onClick={() => onMore(false)}>10 more</Button>
        {onward('secondary')}
      </>}
      <Button variant="ghost" block onClick={() => leave((r) => r === '/learn', '/learn')}>Back to Learn</Button>
    </Page>
  );
}
