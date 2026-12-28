import { go } from '../app';
import { Row } from './common';
import { Place } from './Place';

/** The tools built from your own games, wherever a learner might look for them. */
export const MyGamesLinks = () => (
  <>
    <Row title="Learn from my mistakes" sub="Solve the positions you got wrong" lead={<Place name="mistakes" />} onClick={() => go('/mymistakes')} />
    <Row title="My opening tree" sub="What you really play, and how it goes" lead={<Place name="tree" />} onClick={() => go('/tree')} />
  </>
);
