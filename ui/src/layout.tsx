import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, type Tone } from './controls.js';
import { Icon, type IconName } from './icons.js';
import { UIRoot } from './root.js';
import { Tooltip } from './tooltip.js';

/**
 * A full-height screen: a header, optional navigation (usually `Tabs`) and a
 * scrolling body whose content is centred at a readable width. It is the
 * `UIRoot`, so a screen needs nothing around it. `centered` places the body's
 * content in the middle of the screen, for a first screen such as sign-in.
 */
export function Panel({ header, nav, footer, children, label, centered = false }: {
  header?: ReactNode;
  nav?: ReactNode;
  /** Status chrome below the scrolling body, pinned to the panel's bottom edge. */
  footer?: ReactNode;
  children: ReactNode;
  /** Accessible name of the region. */
  label: string;
  centered?: boolean;
}) {
  return (
    <UIRoot className="twui-panel" role="region" aria-label={label} data-centered={centered || undefined}>
      {header && <header className="twui-panel-header"><div className="twui-panel-column">{header}</div></header>}
      {nav && <div className="twui-panel-nav"><div className="twui-panel-column">{nav}</div></div>}
      <div className="twui-panel-body">
        <div className="twui-panel-column twui-panel-content">{children}</div>
      </div>
      {footer && <footer className="twui-panel-footer">{footer}</footer>}
    </UIRoot>
  );
}

/**
 * A full-height screen in two columns, as DSH lays out its own: a navigation
 * column on the left (`navHead` at its top, `nav` under it, `navFoot` pinned to
 * its bottom) and, on the right, a header with the page's `title`, `meta` and
 * `actions` above a scrolling, left-aligned body. On a narrow screen the
 * navigation folds to a rail of icons. It is the `UIRoot`.
 */
export function Shell({ label, navLabel, navHead, nav, navFoot, title, meta, actions, children }: {
  /** Accessible name of the region. */
  label: string;
  /** Accessible name of the navigation column. */
  navLabel: string;
  navHead?: ReactNode;
  nav: ReactNode;
  navFoot?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <UIRoot className="twui-shell" role="region" aria-label={label}>
      <nav className="twui-shell-nav" aria-label={navLabel}>
        {navHead && <div className="twui-shell-nav-head">{navHead}</div>}
        <div className="twui-shell-nav-list">{nav}</div>
        {navFoot && <div className="twui-shell-nav-foot">{navFoot}</div>}
      </nav>
      <div className="twui-shell-main">
        <header className="twui-shell-header">
          <h1 className="twui-shell-title">{title}</h1>
          {meta && <span className="twui-shell-meta">{meta}</span>}
          {actions && <div className="twui-row twui-shell-actions">{actions}</div>}
        </header>
        <div className="twui-shell-body"><div className="twui-shell-content">{children}</div></div>
      </div>
    </UIRoot>
  );
}

/**
 * One entry of a `Shell`'s navigation: an icon and label, an optional count or
 * note on the right and an amber dot when something there waits for the
 * person. In the folded rail only the icon (and the dot) show; the label stays
 * its accessible name.
 */
const labelHidden = (anchor: HTMLElement) => anchor.querySelector('.twui-nav-label')?.getClientRects().length === 0;

export function NavItem({ icon, label, current = false, count, signal = false, onClick }: {
  icon: IconName;
  label: string;
  current?: boolean;
  count?: ReactNode;
  signal?: boolean;
  onClick(): void;
}) {
  return (
    // Folded to a rail, the label is hidden: the tooltip names the entry, as on DSH's own collapsed sidebar.
    <Tooltip label={label} side="right" describe={false} when={labelHidden}>
    <button type="button" className="twui-nav-item" aria-current={current ? 'page' : undefined} aria-label={label} onClick={onClick}>
      <Icon name={icon} size={16} />
      <span className="twui-nav-label">{label}</span>
      {(count !== undefined || signal) && <span className="twui-nav-count">{signal && <span className="twui-signal-dot" aria-hidden="true" />}{count !== undefined && <span className="twui-nav-label">{count}</span>}</span>}
    </button>
    </Tooltip>
  );
}

/** A bordered surface for a group of content. */
export function Card({ children, padding }: { children: ReactNode; /** Overrides DSH's 12px 14px. */ padding?: number }) {
  return <div className="twui-card" style={padding === undefined ? undefined : { padding }}>{children}</div>;
}

/**
 * One entry in a list: an icon tile, title and subtitle, a description, tags,
 * actions on the right, an optional notice under them (why an action is
 * unavailable), and an optional body below a divider (details, a confirmation).
 */
export function Item({ icon, media, title, subtitle, description, tags, actions, notice, children, onActivate }: {
  icon?: IconName;
  /** The caller's own picture in the icon's place and at its size, such as an avatar drawn as an `<svg>`. */
  media?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  description?: ReactNode;
  tags?: ReactNode;
  actions?: ReactNode;
  notice?: ReactNode;
  children?: ReactNode;
  onActivate?: () => void;
}) {
  return (
    <article className="twui-item" data-clickable={onActivate ? true : undefined}>
      <div className="twui-item-main" data-no-icon={icon || media ? undefined : true}>
        {media ? <span className="twui-tile twui-tile-media">{media}</span> : icon && <span className="twui-tile"><Icon name={icon} size={18} /></span>}
        <div style={{ minWidth: 0 }}>
          <h3 className="twui-item-title">
            {onActivate ? <button type="button" className="twui-item-trigger" onClick={onActivate}>{title}</button> : title}
            {subtitle && <span className="twui-item-subtitle">{subtitle}</span>}
          </h3>
          {description && <p className="twui-item-desc">{description}</p>}
          {tags && <div className="twui-item-tags">{tags}</div>}
        </div>
        {actions && <div className="twui-item-actions">{actions}</div>}
        {notice && <div className="twui-item-notice">{notice}</div>}
      </div>
      {children}
    </article>
  );
}

/** The part of an `Item` below its divider. */
export function ItemBody({ children }: { children: ReactNode }) {
  return <div className="twui-item-body">{children}</div>;
}

const toneIcon: Partial<Record<Tone, IconName>> = { warning: 'alert', danger: 'alert', success: 'check' };

/** A short line of status or explanation in a tone's colour, with the tone's icon. */
export function Notice({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const icon = toneIcon[tone];
  return (
    <p className="twui-notice" data-tone={tone}>
      {icon && <Icon name={icon} size={14} />}
      <span>{children}</span>
    </p>
  );
}

/** A block message across the content: what happened, why, and one thing to do about it. */
export function Banner({ tone = 'neutral', title, children, action }: {
  tone?: 'neutral' | 'warning' | 'danger';
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="twui-banner" data-tone={tone} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="twui-banner-icon"><Icon name={tone === 'neutral' ? 'info' : 'alert'} size={16} /></span>
      <div className="twui-banner-body">
        <p className="twui-banner-title">{title}</p>
        {children && <p className="twui-banner-text">{children}</p>}
      </div>
      {action}
    </div>
  );
}

/** Term and value pairs, for details. */
export function DefinitionList({ items }: { items: ReadonlyArray<readonly [ReactNode, ReactNode]> }) {
  return (
    <dl className="twui-dl">
      {items.map(([term, value], i) => (
        <div key={i}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * A confirmation for an action with consequences, as DSH asks its own: a
 * centred dialog over a dimmed page, the title and a close button on top, what
 * will happen, then Cancel and the action at the bottom right. Escape, the
 * close button and a click on the page cancel it, unless the action is under
 * way; focus stays inside while it is open and goes back where it was after.
 * `children` is the dialog's body: a list of what will happen, or the fields
 * the action needs.
 */
export function Confirm({ title, description, children, confirmLabel, cancelLabel, onConfirm, onCancel, busy = false, tone }: {
  title: ReactNode;
  description?: ReactNode;
  /** More than a sentence: a list of what will happen, or the fields the action takes. */
  children?: ReactNode;
  confirmLabel: ReactNode;
  cancelLabel: string;
  onConfirm(): void;
  onCancel(): void;
  busy?: boolean;
  /** `warning` puts DSH's warning glyph before the title, for an action that removes something. */
  tone?: 'warning';
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const cancel = useRef(onCancel);
  cancel.current = onCancel;

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current;
    // As DSH's Modal: the dialog itself takes focus, unless the body marks a
    // field to start in, so Enter never confirms by accident.
    (node?.querySelector<HTMLElement>('[data-autofocus]') ?? node)?.focus();
    return () => { if (before?.isConnected) before.focus(); };
  }, []);

  const dismiss = () => { if (!busy) cancel.current(); };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss(); return; }
    if (event.key !== 'Tab' || !dialog.current) return;
    const items = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0]!, last = items[items.length - 1]!;
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  const layer = (
    <div className="twui twui-modal" role="presentation">
      <div className="twui-modal-mask" aria-hidden="true" onClick={dismiss} />
      <div ref={dialog} className="twui-confirm" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        data-tone={tone} aria-busy={busy || undefined} onKeyDown={onKeyDown}>
        <div className="twui-confirm-content">
          <div className="twui-confirm-header">
            <h2 id={titleId} className="twui-confirm-title">
              {tone === 'warning' && <span className="twui-confirm-warning"><Icon name="warning" size={18} /></span>}
              <span>{title}</span>
            </h2>
            <button type="button" className="twui-confirm-close" aria-label={cancelLabel} title={cancelLabel} disabled={busy} onClick={dismiss}>
              <Icon name="close" size={14} />
            </button>
          </div>
          {description && <p className="twui-confirm-description">{description}</p>}
          {children && <div className="twui-confirm-body">{children}</div>}
        </div>
        <div className="twui-confirm-footer">
          <Button disabled={busy} onClick={dismiss}>{cancelLabel}</Button>
          <Button variant="primary" busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? layer : createPortal(layer, document.body);
}

/**
 * A section the reader opens for more, as DSH's disclosure rows: a quiet 24px
 * line in tertiary ink, a chevron before the title (down while closed, up
 * once open), and the content below. Built on `<details>`, so the browser
 * keeps its keyboard and screen-reader behaviour.
 */
export function Disclosure({ title, defaultOpen = false, children }: { title: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details className="twui-disclosure" open={defaultOpen || undefined}>
      <summary>
        <span className="twui-disclosure-chevron" aria-hidden="true">
          <span data-when="closed"><Icon name="chevronDown" size={14} /></span>
          <span data-when="open"><Icon name="chevronUp" size={14} /></span>
        </span>
        <span>{title}</span>
      </summary>
      <div className="twui-disclosure-body">{children}</div>
    </details>
  );
}

/** What an empty list means and, when there is one, what to do about it. */
export function EmptyState({ icon = 'info', title, children, action }: {
  icon?: IconName;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="twui-empty">
      <span className="twui-empty-icon"><Icon name={icon} size={24} /></span>
      <p className="twui-empty-title">{title}</p>
      {children && <p className="twui-empty-text">{children}</p>}
      {action && <div className="twui-empty-action">{action}</div>}
    </section>
  );
}

/**
 * A transient message, as DSH shows its own: a dark bar at the top centre of
 * the window. It is drawn on the document body so no transformed ancestor can
 * trap it; the caller decides when it goes.
 */
export function Toast({ tone = 'neutral', children }: { tone?: 'neutral' | 'danger'; children: ReactNode }) {
  const toast = (
    <div className="twui twui-toast" data-tone={tone} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="twui-toast-icon" aria-hidden="true"><Icon name={tone === 'danger' ? 'alert' : 'check'} size={16} /></span>
      <span className="twui-toast-text">{children}</span>
    </div>
  );
  return typeof document === 'undefined' ? toast : createPortal(toast, document.body);
}
