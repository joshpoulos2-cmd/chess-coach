import { go } from '../app';
import { Row } from './common';
import { Icon } from './icons';

/** The tools built from your own games, wherever a learner might look for them. */
export const MyGamesLinks = () => (
  <>
    <Row title="Learn from my mistakes" sub="Solve the positions you got wrong" lead={<Icon name="target" />} onClick={() => go('/mymistakes')} />
    <Row title="My opening tree" sub="What you really play, and how it goes" lead={<Icon name="flag" />} onClick={() => go('/tree')} />
  </>
);
