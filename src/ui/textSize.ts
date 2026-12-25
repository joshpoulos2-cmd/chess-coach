import { textScale, type TextSize } from '../core/textSize';

/** The px size of iOS body text, which follows the phone's Text Size setting. NaN elsewhere. */
function phoneBodyPx() {
  if (!CSS.supports('font', '-apple-system-body')) return NaN;
  const probe = document.createElement('div');
  probe.style.cssText = 'font: -apple-system-body; position: absolute; visibility: hidden';
  document.body.append(probe);
  const px = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return px;
}

/** Sets --ts, which every font size is multiplied by. At the designed size nothing is set at all. */
export function applyTextSize(choice: TextSize | undefined) {
  const root = document.documentElement;
  const scale = textScale(choice, phoneBodyPx());
  if (scale > 1) root.style.setProperty('--ts', String(scale));
  else root.style.removeProperty('--ts');
  // For the few layouts that have to change shape, not only size (styles/text.css).
  if (scale > 1) root.dataset.bigtext = '';
  else delete root.dataset.bigtext;
}
