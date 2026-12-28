import { render } from 'preact';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './styles/board.css';
import './styles/library.css';
import './styles/trainers.css';
import './styles/fixes.css';
import './styles/text.css';
import './styles/motion.css';
import { App } from './ui/App';
import { celebrate } from './ui/Celebrate';
import { watchPlan } from './core/cheer';
import { store } from './app';
import { getEngine } from './core/engine';
import { OWNER } from './core/owner';
import { preloadLook } from './ui/piece';
import { reviewing } from './ui/reviewing';
import { applyTextSize } from './ui/textSize';

// Without a listener for touches, iOS shows no pressed state at all.
addEventListener('touchstart', () => {}, { passive: true });
if (import.meta.env.DEV) Object.assign(window, { __coach: { store, engine: getEngine } });

void store.init().then(() => {
  // The look is set before the first render, so no board flashes in another one.
  const { board, pieces } = store.data.profile.settings;
  Object.assign(document.documentElement.dataset, { board, pieces });
  preloadLook(pieces);
  applyTextSize(store.data.profile.settings.textSize);
  render(<App />, document.getElementById('app')!);
  // Has another copy been opened? Another one claiming changes localStorage; a phone that was asleep asks on return.
  const check = () => void store.check();
  addEventListener('storage', (e) => { if (e.key === OWNER) check(); });
  addEventListener('pageshow', check);
  addEventListener('focus', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  reviewing.resume();
  watchPlan(store, () => celebrate('small'));
});
