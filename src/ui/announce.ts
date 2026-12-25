/** One polite live region for the whole app. It outlives boards, which are often rebuilt after a move. */
let region: HTMLElement | null = null;
let waiting: ReturnType<typeof setTimeout> | undefined;
let clearing: ReturnType<typeof setTimeout> | undefined;

function make() {
  if (region?.isConnected) return region;
  region = document.createElement('div');
  region.className = 'announcer';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  document.body.append(region);
  return region;
}

/** What the screen's own live regions hold, so that nothing is said twice. */
const onScreen = () => [...document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')]
  .filter((el) => el !== region).map((el) => el.textContent ?? '').join(' ').toLowerCase();

/** Words waiting to be said together: a premove lands within a moment of the move it answers. */
type Words = (shown: string, last: boolean) => string;
let queue: Words[] = [];

export function announce(text: string | Words) {
  const el = make();
  el.textContent = '';
  clearTimeout(waiting);
  clearTimeout(clearing);
  queue.push(typeof text === 'string' ? () => text : text);
  // A beat later, so that the region exists and the screen's own words are in place.
  waiting = setTimeout(() => {
    const shown = onScreen();
    el.textContent = queue.map((words, i) => words(shown, i === queue.length - 1)).join(' ');
    queue = [];
    // Old words are not left behind for someone reading the next screen.
    clearing = setTimeout(() => { el.textContent = ''; }, 8000);
  }, 150);
}
