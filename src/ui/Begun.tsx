// How far a begun unit is, on its tile and in words.
import '../styles/begun.css';

export const doneText = (b: { done: number; of: number }) => `${b.done} of ${b.of} done`;

export const BegunBar = ({ done, of }: { done: number; of: number }) => (
  <span class="begun-bar" aria-hidden="true"><i style={{ width: `${of ? (100 * done) / of : 0}%` }} /></span>
);
