import { render } from 'preact';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './styles/board.css';
import './styles/library.css';
import './styles/trainers.css';
import './styles/fixes.css';
import { App } from './ui/App';
import { store } from './app';
import { getEngine } from './core/engine';
import { preloadLook } from './ui/piece';
import { reviewing } from './ui/reviewing';

if (import.meta.env.DEV) Object.assign(window, { __coach: { store, engine: getEngine } });

void store.init().then(() => {
  void navigator.storage?.persist?.().catch(() => false);
  // The look is set before the first render, so no board flashes in another one.
  const { board, pieces } = store.data.profile.settings;
  Object.assign(document.documentElement.dataset, { board, pieces });
  preloadLook(pieces);
  render(<App />, document.getElementById('app')!);
  reviewing.resume();
});
