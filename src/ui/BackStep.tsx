import type { ComponentChildren } from 'preact';
import { Icon } from './icons';

/** The way back, first in a lesson's footer: only as wide as its words. */
export function BackStep({ onClick, disabled, children = 'Back' }: { onClick: () => void; disabled?: boolean; children?: ComponentChildren }) {
  return (
    <button type="button" class="btn btn-secondary step-back" onClick={onClick} disabled={disabled}>
      <Icon name="back" size={20} /><span>{children}</span>
    </button>
  );
}
