import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Color } from '../core/types';
import { Icon, type IconName } from './icons';
import { TurnChip } from './TurnChip';

interface ButtonProps {
  children?: ComponentChildren; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName; block?: boolean; disabled?: boolean; label?: string;
}
export function Button({ children, onClick, variant = 'secondary', icon, block, disabled, label }: ButtonProps) {
  return (
    <button type="button" class={`btn btn-${variant}${block ? ' btn-block' : ''}${children ? '' : ' btn-icon'}`}
      onClick={onClick} disabled={disabled} aria-label={label}>
      {icon && <Icon name={icon} size={20} />}
      {children && <span>{children}</span>}
    </button>
  );
}

export function Segmented<T extends string | number>(
  { options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string },
) {
  return (
    <div class="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button type="button" key={v} class={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Row(
  { title, sub, lead, trail, onClick, chevron = !!onClick }:
  { title: ComponentChildren; sub?: ComponentChildren; lead?: ComponentChildren; trail?: ComponentChildren; onClick?: () => void; chevron?: boolean },
) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag class="row" onClick={onClick} {...(onClick ? { type: 'button' as const } : {})}>
      {lead && <span class="row-lead">{lead}</span>}
      <span class="row-main">
        <span class="row-title">{title}</span>
        {sub && <span class="row-sub">{sub}</span>}
      </span>
      {trail && <span class="row-trail">{trail}</span>}
      {chevron && <span class="row-chev"><Icon name="next" size={18} /></span>}
    </Tag>
  );
}

export const List = ({ children }: { children: ComponentChildren }) => <div class="list">{children}</div>;

function keepTab(e: KeyboardEvent, sheet: HTMLElement) {
  const stops = [...sheet.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]')]
    .filter((x) => !(x as HTMLButtonElement).disabled && x.tabIndex >= 0 && x.getClientRects().length);
  const at = stops.indexOf(document.activeElement as HTMLElement);
  if (!stops.length) e.preventDefault();
  else if (e.shiftKey ? at <= 0 : at < 0 || at === stops.length - 1) {
    e.preventDefault();
    stops[e.shiftKey ? stops.length - 1 : 0]!.focus();
  }
}

export function Sheet({ title, children, onClose }: { title: string; children: ComponentChildren; onClose: () => void }) {
  // Keyboard and screen reader users start inside the sheet, can leave with Escape, and return where they were.
  const el = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    if (!el.current?.contains(before)) el.current?.focus();
    const key = (e: KeyboardEvent) => {
      // Only the sheet on top answers, and Tab goes round inside it.
      if ([...document.querySelectorAll('.sheet')].at(-1) !== el.current) return;
      if (e.key === 'Escape') close.current();
      if (e.key === 'Tab') keepTab(e, el.current!);
    };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); before?.focus(); };
  }, []);
  return (
    <div class="sheet-back" onClick={onClose}>
      <div class="sheet" ref={el} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Ring({ value, size = 32 }: { value: number; size?: number }) {
  return (
    <svg class="ring" width={size} height={size} viewBox="0 0 36 36" role="img" aria-label={`Mastery ${Math.round(value * 100)}%`}>
      <circle cx="18" cy="18" r="15" />
      {value > 0 && <circle class="fill" cx="18" cy="18" r="15" stroke-dasharray={`${value * 94.25} 94.25`} />}
      {value >= 1 && <path d="M12 18.500l4 4 8-8.500" />}
    </svg>
  );
}

export const Progress = ({ value }: { value: number }) => (
  <div class="progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
    <i style={{ width: `${Math.min(100, value * 100)}%` }} />
  </div>
);

export const Loading = ({ text = 'Loading' }: { text?: string }) => (
  <div class="loading" role="status"><span class="spinner" />{text}</div>
);

export function Page(
  { title, back, right, class: extra, children }:
  { title: string; back?: () => void; right?: ComponentChildren; class?: string; children: ComponentChildren },
) {
  return (
    <main class={`page${back ? ' page-sub' : ''}${extra ? ` ${extra}` : ''}`}>
      <header class="page-head">
        {back && <Button variant="ghost" icon="back" label="Back" onClick={back} />}
        <h1>{title}</h1>
        {right}
      </header>
      {children}
    </main>
  );
}

/** Header, board, fixed feedback area and actions. The board never moves between states. */
export function BoardScreen(
  { title, sub, onBack, right, above, board, below, turn, panel, nav, actions }:
  { title: string; sub?: ComponentChildren; onBack: () => void; right?: ComponentChildren; above?: ComponentChildren; board: ComponentChildren; below?: ComponentChildren; /** Set while a move is asked for: whose it is, under the board. */ turn?: Color; panel: ComponentChildren; /** A row for stepping through moves, above the actions. */ nav?: ComponentChildren; actions: ComponentChildren },
) {
  return (
    <main class="bs">
      <header class="bs-head">
        <Button variant="ghost" icon="back" label="Back" onClick={onBack} />
        <div class="bs-title"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
        <div class="bs-right">{right}</div>
      </header>
      {above}
      <div class="bs-board">{board}</div>
      {below}
      <section class="bs-panel" aria-live="polite">{turn && <TurnChip color={turn} />}{panel}</section>
      {nav}
      <footer class="bs-actions">{actions}</footer>
    </main>
  );
}

export function Feedback({ tone = 'info', title, children }: { tone?: 'info' | 'good' | 'bad' | 'warn'; title?: string; children?: ComponentChildren }) {
  return (
    <div class={`feedback ${tone}`} key={title}>
      {title && <strong>
        {tone === 'good' && <Icon name="check" size={18} />}
        {tone === 'bad' && <Icon name="close" size={18} />}
        {title}
      </strong>}
      {children && <p>{children}</p>}
    </div>
  );
}
