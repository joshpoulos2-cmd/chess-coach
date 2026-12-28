// What else trains a lesson just passed: puzzles on the same idea, the lesson from memory, a game.
import { store } from '../app';
import { keptSet, newSet } from '../core/patternSet';
import { practiceFor } from '../core/practiceFor';
import { dayKey, themeLabel } from '../core/stats';
import { findUnit, loadedTracks } from '../core/tracks';
import { List, Row } from './common';
import { Place } from './Place';
import '../styles/intro.css';

export function Practise({ unitId, onSet, onMemory, onGame }: {
  /** A track lesson's id, to find its puzzles by. Opening lessons have none. */
  unitId?: string;
  onSet: (theme: string) => void;
  onMemory?: () => void;
  onGame?: () => void;
}) {
  const at = unitId ? findUnit(loadedTracks(), unitId) : null;
  const theme = at && practiceFor(at.unit.id, at.section.id);
  if (!theme && !onMemory && !onGame) return null;
  const p = store.data.profile;
  return (
    <section class="section practise">
      <h3>Practise this</h3>
      <List>
        {theme && <Row title={`${(keptSet(p, theme) ?? newSet(p, theme, dayKey())).of} puzzles: ${themeLabel(theme).toLowerCase()}`}
          lead={<Place name="puzzles" />} onClick={() => onSet(theme)} />}
        {onMemory && <Row title="From memory, for a crown" lead={<Place name="cards" />} onClick={onMemory} />}
        {onGame && <Row title="Try it in a game" lead={<Place name="play" />} onClick={onGame} />}
      </List>
    </section>
  );
}
