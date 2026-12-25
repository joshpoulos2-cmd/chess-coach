import { render } from 'preact';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './styles/board.css';
import './styles/library.css';
import './styles/trainers.css';
import { App } from './ui/App';
import { store } from './app';
import { getEngine } from './core/engine';

if (import.meta.env.DEV) Object.assign(window, { __coach: { store, engine: getEngine } });

void store.init().then(() => {
  void navigator.storage?.persist?.().catch(() => false);
  render(<App />, document.getElementById('app')!);
});
