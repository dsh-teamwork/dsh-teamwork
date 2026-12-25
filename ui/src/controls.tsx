import { forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './icons.js';
import { join } from './root.js';
import { Tooltip } from './tooltip.js';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  /** A leading icon; with no children the button is square and needs an `aria-label`. */
  icon?: IconName;
  /** A trailing icon, e.g. `external` for a button that opens another page. */
  trailingIcon?: IconName;
  /** Full width of its container. */
  block?: boolean;
  /** Shows a spinner and disables the button while an action runs. */
  busy?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'ghost', size = 'md', icon, trailingIcon, block = false, busy = false, disabled, className, children, type = 'button', title, ...props },
  ref,
) {
  const iconSize = size === 'lg' ? 18 : 16;
  const tooltip = title ?? (!children ? props['aria-label'] : undefined);
  // A `title` is shown as DSH's tooltip bubble rather than the browser's.
  const button = (
    <button
      {...props}
      ref={ref}
      type={type}
      className={join('twui-btn', className)}
      data-variant={variant}
      data-size={size}
      data-block={block || undefined}
      data-icon-only={!children || undefined}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {busy ? <Spinner /> : icon && <Icon name={icon} size={iconSize} />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size={iconSize - 2} />}
    </button>
  );
  return tooltip ? <Tooltip label={tooltip}>{button}</Tooltip> : button;
});

/**
 * A text field. With `icon`, DSH's search-field shape: the glyph in tertiary ink
 * inside the field's frame, which then carries `className`, before a bare input.
 */
export const Input = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & { size?: 'md' | 'lg'; icon?: IconName }>(
  function Input({ className, size = 'md', icon, ...props }, ref) {
    if (!icon) return <input {...props} ref={ref} data-size={size} className={join('twui-input', className)} />;
    return (
      <span className={join('twui-input twui-input-framed', className)} data-size={size} data-disabled={props.disabled ? true : undefined}>
        <span className="twui-input-icon" aria-hidden="true"><Icon name={icon} size={size === 'lg' ? 16 : 14} /></span>
        <input {...props} ref={ref} className="twui-input-bare" />
      </span>
    );
  },
);

/** A labelled input with an optional hint or error under it. */
export function Field({ label, hint, error, htmlFor, children }: {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="twui-field">
      <label className="twui-label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="twui-hint" data-tone="danger" role="alert">{error}</p> : hint && <p className="twui-hint">{hint}</p>}
    </div>
  );
}

/** `brand` is the team's navy, for an admin or the team edition. */
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'brand';

export function Badge({ tone = 'neutral', dot = false, outline = false, title, children }: {
  tone?: Tone;
  /** A leading dot in the tone's colour, for states. */
  dot?: boolean;
  outline?: boolean;
  /** A hint shown in DSH's tooltip bubble on hover. */
  title?: string;
  children: ReactNode;
}) {
  const badge = (
    <span className="twui-badge" data-tone={tone} data-outline={outline || undefined}>
      {dot && <span className="twui-badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
  return title ? <Tooltip label={title}>{badge}</Tooltip> : badge;
}

/**
 * An on/off setting, as DSH draws its own: a 36×20 track whose thumb slides over when on. `label` is its accessible
 * name; the setting's visible words sit beside it in the caller's row.
 */
export function Switch({ checked, onChange, label, disabled = false }: {
  checked: boolean;
  onChange(checked: boolean): void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button type="button" role="switch" className="twui-switch" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={() => onChange(!checked)}>
      <span className="twui-switch-thumb" aria-hidden="true" />
    </button>
  );
}

/** A box to tick with its words beside it, as DSH draws its own: the platform's box in DSH's brand colour. */
export function Checkbox({ checked, onChange, disabled = false, children }: {
  checked: boolean;
  onChange(checked: boolean): void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="twui-checkbox">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
      {children}
    </label>
  );
}

/**
 * DSH's own loader (its "ongoing" state dot): a faint ring with an arc that
 * grows and shrinks as it turns, in the ink around it.
 */
export function Spinner({ label, size = 14 }: { label?: string; size?: number }) {
  return (
    <svg
      className="twui-spinner"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <g className="twui-spinner-motion">
        <circle className="twui-spinner-track" cx="12" cy="12" r="9.5" />
        <circle className="twui-spinner-arc" cx="12" cy="12" r="9.5" />
      </g>
    </svg>
  );
}

/** A placeholder block while content loads. */
export function Skeleton({ width = '100%', height = 12 }: { width?: number | string; height?: number }) {
  return <span className="twui-skeleton" aria-hidden="true" style={{ display: 'block', width, height }} />;
}

export interface TabItem<Id extends string> {
  id: Id;
  label: ReactNode;
  count?: number;
}

/** A row of tabs; the caller owns the selection and renders the selected content. */
export function Tabs<Id extends string>({ items, value, onChange, label, endAligned }: {
  items: ReadonlyArray<TabItem<Id>>;
  value: Id;
  onChange(id: Id): void;
  /** Accessible name of the tab list. */
  label: string;
  /** A tab separated from preceding tabs by the available space. */
  endAligned?: Id;
}) {
  return (
    <div className="twui-tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          className="twui-tab"
          data-align-end={item.id === endAligned || undefined}
          aria-selected={item.id === value}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count !== undefined && <span className="twui-tab-count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * DSH's segmented tabs: equal segments on a module fill, the chosen one on a
 * raised hairline plate that slides between them. For switching what a list
 * shows; `Tabs` stays for switching whole sections. Left and Right, Home and
 * End move the choice; only the chosen segment is a tab stop.
 */
export function SegmentedTabs<Id extends string>({ items, value, onChange, label, size = 'sm' }: {
  items: ReadonlyArray<TabItem<Id>>;
  value: Id;
  onChange(id: Id): void;
  /** Accessible name of the tab list. */
  label: string;
  /** `sm` is 34px tall with a 2px inset, as DSH's list toolbars; `md` is 42px with a 4px inset. */
  size?: 'sm' | 'md';
}) {
  const selected = Math.max(0, items.findIndex(item => item.id === value));
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = event.key === 'ArrowLeft' ? (index + items.length - 1) % items.length
      : event.key === 'ArrowRight' ? (index + 1) % items.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : undefined;
    if (next === undefined) return;
    event.preventDefault();
    (event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[next])?.focus();
    const item = items[next];
    if (item && item.id !== value) onChange(item.id);
  };
  return (
    <div className="twui-segmented" role="tablist" aria-label={label} data-size={size}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      <span className="twui-segmented-indicator" aria-hidden="true"
        style={{ width: `calc((100% - 2 * var(--twui-segmented-inset)) / ${items.length})`, transform: `translateX(${selected * 100}%)` }} />
      {items.map((item, index) => (
        <button key={item.id} type="button" role="tab" className="twui-segmented-tab"
          aria-selected={item.id === value} tabIndex={item.id === value ? 0 : -1}
          onClick={() => { if (item.id !== value) onChange(item.id); }} onKeyDown={event => onKeyDown(event, index)}>
          {item.label}
          {item.count !== undefined && <span className="twui-segmented-count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * A person's picture, as DSH draws the account's: a circle, the picture
 * cropped to fill it, or, with none or one that fails to load, DSH's user
 * glyph in tertiary ink on the skeleton fill. Decorative: name the person in
 * text beside it.
 */
export function Avatar({ src, size = 32 }: { src?: string | null; size?: number }) {
  const [failed, setFailed] = useState<string>();
  const shown = src && src !== failed ? src : undefined;
  return (
    <span className="twui-avatar" aria-hidden="true" style={{ width: size, height: size }}>
      {shown
        ? <img src={shown} alt="" referrerPolicy="no-referrer" onError={() => setFailed(shown)} />
        : <Icon name="user" size={Math.round(size / 2)} weight="medium" />}
    </span>
  );
}

/**
 * One step's mark in a short sequence, as DSH's step dot: a hollow ring while
 * it waits, ringed in primary ink when it is the current one, and filled in
 * the success colour with a check once done. The list around it gives order.
 */
export function StepMark({ state, size = 16 }: { state: 'todo' | 'active' | 'done'; size?: number }) {
  return (
    <span className="twui-step" data-state={state} aria-hidden="true" style={{ width: size, height: size }}>
      {state === 'done' && <Icon name="check" size={size - 2} weight="medium" />}
    </span>
  );
}

/** A square initial mark, e.g. for a team or a workspace. */
export function Monogram({ text, size = 32 }: { text: string; size?: number }) {
  // The web platform's initials: the first letter of the first two words ("Acme Infra" → "AI"), or the first character.
  const words = text.trim().split(/\s+/).filter(Boolean);
  const letters = (words.length > 1 ? [...words[0]!][0]! + [...words[1]!][0]! : [...(words[0] ?? '?')][0] ?? '?').toUpperCase();
  return (
    <span className="twui-monogram" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>
      {letters}
    </span>
  );
}
