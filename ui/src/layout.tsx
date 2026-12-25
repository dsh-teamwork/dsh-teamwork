import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, type Tone } from './controls.js';
import { Icon, type IconName } from './icons.js';
import { UIRoot } from './root.js';
import { Tooltip } from './tooltip.js';

/** `children` drawn into `into`, another element on the page; nothing until there is one. */
export function Portal({ into, children }: { into: Element | null | undefined; children: ReactNode }) {
  return into ? createPortal(children, into) : null;
}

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
export function Shell({ label, navLabel, navHead, nav, navFoot, title, meta, actions, footer, bare = false, navCollapsed, children }: {
  /** Accessible name of the region. */
  label: string;
  /** Accessible name of the navigation column. */
  navLabel: string;
  navHead?: ReactNode;
  /** Explicit rail state; absent preserves the responsive default. */
  navCollapsed?: boolean;
  nav: ReactNode;
  navFoot?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  /** Status chrome below the scrolling page, pinned to the main column's bottom edge. */
  footer?: ReactNode;
  /** No header over the page, as a page with its own columns has (the console's knowledge); the body scrolls edge to edge. */
  bare?: boolean;
  children: ReactNode;
}) {
  return (
    <UIRoot className="twui-shell" role="region" aria-label={label} data-bare={bare || undefined} data-nav-collapsed={navCollapsed === undefined ? undefined : String(navCollapsed)}>
      <nav className="twui-shell-nav" aria-label={navLabel}>
        {navHead && <div className="twui-shell-nav-head">{navHead}</div>}
        <div className="twui-shell-nav-list">{nav}</div>
        {navFoot && <div className="twui-shell-nav-foot">{navFoot}</div>}
      </nav>
      <div className="twui-shell-main">
        {bare ? <h1 className="twui-sr-only">{title}</h1> : <header className="twui-shell-header">
          <div className="twui-shell-heading">
            <h1 className="twui-shell-title" title={typeof title === 'string' ? title : undefined}>{title}</h1>
            {meta && <span className="twui-shell-meta">{meta}</span>}
          </div>
          {actions && <div className="twui-row twui-shell-actions">{actions}</div>}
        </header>}
        <div className="twui-shell-body"><div className="twui-shell-content">{children}</div></div>
        {footer && <footer className="twui-panel-footer twui-shell-footer">{footer}</footer>}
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

export function NavItem({ icon, label, current = false, count, signal, warning, onClick, action }: {
  icon: IconName;
  label: string;
  current?: boolean;
  count?: ReactNode;
  signal?: { level: 'action' | 'info'; label: string };
  warning?: string;
  onClick(): void;
  /** A quiet action at the row's right, separate from opening the page. */
  action?: { label: string; text?: string; icon?: IconName; onClick(): void };
}) {
  const description = [signal?.label, warning].filter(Boolean).join(' · ');
  const dot = signal && <span className={signal.level === 'action' ? 'twui-signal-dot' : 'twui-info-dot'} aria-hidden="true" />;
  const item = (
    <Tooltip label={description ? `${label} · ${description}` : label} side="right" describe={false} when={description ? undefined : labelHidden}>
    <button type="button" className="twui-nav-item" aria-current={current ? 'page' : undefined} aria-label={label} aria-description={description || undefined} onClick={onClick}>
      <Icon name={icon} size={16} />
      <span className="twui-nav-label">{label}</span>
      {(count !== undefined || (!action && signal) || (warning && !signal)) && <span className="twui-nav-count">
        {warning && !signal && <Icon name="alert" size={13} />}
        {!action && dot}
        {count !== undefined && <span className="twui-nav-label">{count}</span>}
      </span>}
    </button>
    </Tooltip>
  );
  if (!action) return item;
  return <div className="twui-nav-item-with-action">{item}
    <Tooltip label={action.label} side="right" describe={false}>
      <button type="button" className="twui-nav-item-action" aria-label={action.label} onClick={action.onClick}>
        <Icon name={action.icon ?? 'plus'} size={14} />
        {action.text && <span>{action.text}</span>}
      </button>
    </Tooltip>
    {dot && <span className="twui-nav-count">{dot}</span>}
  </div>;
}

/**
 * An entry under a `NavItem`, as the console lists a section's spaces under it: indented, a bar beside the open one.
 * The folded rail leaves it out.
 */
export function NavSubItem({ label, icon, current = false, update, onClick }: { label: string; icon?: IconName; current?: boolean; update?: string; onClick(): void }) {
  return <button type="button" className="twui-nav-sub" data-icon={icon ? '' : undefined} aria-current={current ? 'page' : undefined} onClick={onClick}>
    {icon && <Icon name={icon} size={12} />}<span className="twui-nav-label">{label}</span>
    {update && <span className="twui-nav-count"><span className="twui-info-dot" role="img" aria-label={update} title={update} /></span>}
  </button>;
}

/** A bordered surface for a group of content. */
export function Card({ children, padding }: { children: ReactNode; /** Overrides DSH's 12px 14px. */ padding?: number }) {
  return <div className="twui-card" style={padding === undefined ? undefined : { padding }}>{children}</div>;
}

/** A section's title, optional quiet introduction and an action at the right. */
export function SectionTitle({ id, title, note, action, children }: { id: string; title: string; note?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return <div className="twui-group-head">
    <div className="twui-group-line" data-note={note ? '' : undefined}><h3 id={id} className="twui-group-title">{title}</h3>
      {note && <span className="twui-group-note">{note}</span>}{action && <div className="twui-group-more">{action}</div>}</div>
    {children && <p className="twui-group-desc">{children}</p>}
  </div>;
}

/** A compact entity row: identity and second-line metadata on the left, time at the far right. */
export function EntityRow({ icon, media, title, meta, time, trailing, onActivate, disabled = false, tooltip }: {
  icon?: IconName;
  media?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  time?: ReactNode;
  /** A non-interactive action affordance; the row itself owns activation. */
  trailing?: ReactNode;
  onActivate?: () => void;
  disabled?: boolean;
  tooltip?: string;
}) {
  const content = <>
    {media ? <span className="twui-tile twui-tile-media">{media}</span> : icon && <span className="twui-tile"><Icon name={icon} size={18} /></span>}
    <span className="twui-artifact-row-main">
      <span className="twui-artifact-row-title">{title}</span>
      {meta !== undefined && <span className="twui-artifact-row-meta">{meta}</span>}
    </span>
    {trailing ?? <span className="twui-artifact-time">{time}</span>}
  </>;
  return onActivate
    ? <button type="button" className="twui-artifact-row" onClick={onActivate} disabled={disabled} title={tooltip}>{content}</button>
    : <div className="twui-artifact-row" title={tooltip}>{content}</div>;
}

/**
 * One entry in a list: an icon tile, title and subtitle, a description, tags,
 * actions on the right, an optional notice under them (why an action is
 * unavailable), and an optional body below a divider (details, a confirmation).
 */
/**
 * Things of one kind as a table: a header naming the columns (name, identifier, status, and an empty one over the
 * actions), then one `TableRow` each. Every row shares the table's columns, so they line up whatever a row holds; a
 * narrow table drops the header and stacks each row's cells.
 */
export function Table({ label, columns, children }: { label: string; columns: [string, string, string]; children: ReactNode }) {
  return (
    <div className="twui-table" role="table" aria-label={label}>
      <div className="twui-table-row twui-table-head" role="row">
        {columns.map(column => <span key={column} role="columnheader">{column}</span>)}
        <span role="columnheader" />
      </div>
      {children}
    </div>
  );
}

/** One row of a `Table`: its mark, name and one line of description; its identifier; its status; its actions. What
 * the row opens (a confirmation, a preview) follows it across every column. */
export function TableRow({ icon, media, title, description, detail, status, actions, children }: {
  icon?: IconName; media?: ReactNode; title: ReactNode; description?: string; detail?: ReactNode; status?: ReactNode; actions?: ReactNode; children?: ReactNode;
}) {
  return (
    <div className="twui-table-row" role="row">
      <div className="twui-table-name" role="cell">
        {media ? <span className="twui-tile twui-tile-media">{media}</span> : <span className="twui-tile"><Icon name={icon ?? 'plugin'} size={16} /></span>}
        <div className="twui-table-name-text">
          <span className="twui-table-title">{title}</span>
          {description && <span className="twui-table-desc" title={description}>{description}</span>}
        </div>
      </div>
      <div className="twui-table-detail twui-mono" role="cell">{detail}</div>
      <div className="twui-table-status" role="cell">{status}</div>
      <div className="twui-table-actions" role="cell">{actions}</div>
      {children && <div className="twui-table-extra" role="cell">{children}</div>}
    </div>
  );
}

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
 * the action needs. Without `onConfirm` it is a dialog with no action of its
 * own (settings that save as they change): the close button and Escape shut it,
 * and `wide` gives a body with more in it the room.
 */
export function Confirm({ title, description, children, confirmLabel, cancelLabel, onConfirm, onCancel, busy = false, tone, wide, confirmDisabled = false, confirmDanger = false }: {
  title: ReactNode;
  description?: ReactNode;
  /** More than a sentence: a list of what will happen, or the fields the action takes. */
  children?: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel: string;
  onConfirm?(): void;
  onCancel(): void;
  busy?: boolean;
  /** `warning` puts DSH's warning glyph before the title, for an action that removes something. */
  tone?: 'warning';
  wide?: boolean;
  /** Disables the primary action while a required field is empty or invalid. */
  confirmDisabled?: boolean;
  /** Solid red only for the final step of a destructive action. */
  confirmDanger?: boolean;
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
        data-tone={tone} data-wide={wide || undefined} aria-busy={busy || undefined} onKeyDown={onKeyDown}>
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
        {onConfirm && <div className="twui-confirm-footer">
          <Button disabled={busy} onClick={dismiss}>{cancelLabel}</Button>
          <Button variant="primary" className={confirmDanger ? 'twui-confirm-danger' : undefined} busy={busy} disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>
        </div>}
      </div>
    </div>
  );
  return typeof document === 'undefined' ? layer : createPortal(layer, document.body);
}

/**
 * A page that could not load, as DSH's own lists say so when they have nothing
 * to show yet: the empty state's quiet centred column with DSH's warning
 * glyph, what failed as an alert, why, and one outlined way to try again.
 */
export function ErrorState({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return <EmptyState icon="warning" title={title} action={action} alert>{children}</EmptyState>;
}

/**
 * A refresh that failed while the page still shows what it had, as DSH notes
 * it above a list it keeps: a soft sidebar-tinted strip in secondary ink, the
 * sentence and a small outlined retry.
 */
export function StatusNotice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="twui-status-notice">
      <p role="alert">{children}</p>
      {action}
    </div>
  );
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
export function EmptyState({ icon = 'info', title, children, action, alert = false }: {
  icon?: IconName;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  /** Announce the title as an alert, for a page that failed rather than one with nothing in it. */
  alert?: boolean;
}) {
  return (
    <section className="twui-empty">
      <span className="twui-empty-icon"><Icon name={icon} size={24} /></span>
      <p className="twui-empty-title" role={alert ? 'alert' : undefined}>{title}</p>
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

/**
 * The head of a detail page, as DSH heads a plugin's page: the subject's tile (or
 * its own `media`, such as a team's mark) at
 * one edge and its actions at the other, then a 20px name with anything that
 * qualifies it (a role, a version) beside it and a secondary line under it.
 */
export function DetailHeader({ icon, media, title, meta, description, actions }: {
  icon?: IconName; media?: ReactNode; title: ReactNode; meta?: ReactNode; description?: ReactNode; actions?: ReactNode;
}) {
  return (
    <header className="twui-detail-head">
      {(icon || media || actions) && <div className="twui-detail-top">
        {media ? <span className="twui-detail-media" aria-hidden="true">{media}</span>
          : icon ? <span className="twui-tile twui-detail-icon" aria-hidden="true"><Icon name={icon} size={20} /></span> : <span />}
        {actions && <div className="twui-detail-actions">{actions}</div>}
      </div>}
      <div className="twui-detail-main">
        <div className="twui-detail-title-row"><h2 className="twui-detail-title">{title}</h2>{meta}</div>
        {description && <p className="twui-detail-desc">{description}</p>}
      </div>
    </header>
  );
}

/**
 * One part of a detail or settings page: a 14px medium title, an optional count
 * beside it and an action at the end, then the content. Sections stand 32px
 * apart inside `.twui-detail-sections`.
 */
export function DetailSection({ title, count, action, description, children }: {
  title: ReactNode; count?: ReactNode; action?: ReactNode; description?: ReactNode; children?: ReactNode;
}) {
  const id = useId();
  return (
    <section className="twui-detail-section" aria-labelledby={id}>
      <div className="twui-section-head">
        <h3 id={id} className="twui-section-title">{title}</h3>
        {count !== undefined && <span className="twui-section-count">{count}</span>}
        {action && <div className="twui-section-action">{action}</div>}
      </div>
      {description && <p className="twui-section-desc">{description}</p>}
      {children}
    </section>
  );
}

/**
 * A settings row as DSH draws one: a 14px label over a 12px tertiary line,
 * kept 48px clear of the control at the end, and a hairline under it. Put
 * rows in a `ul.twui-setting-rows`; `below` holds what the row opens, such as a form.
 */
export function SettingRow({ title, description, children, below }: { title: ReactNode; description?: ReactNode; children?: ReactNode; below?: ReactNode }) {
  return (
    <li className="twui-setting-row">
      <div className="twui-setting-line">
        <div><span className="twui-setting-title">{title}</span>{description && <span className="twui-setting-desc">{description}</span>}</div>
        {children && <div className="twui-setting-control">{children}</div>}
      </div>
      {below && <div className="twui-setting-below">{below}</div>}
    </li>
  );
}

/**
 * The head of a page, as DSH heads its plugin page: a 20px title over a 13px
 * secondary line, the page's actions at the other end. In the settings window
 * the title drops to the window's 16px.
 */
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="twui-page-head">
      <div className="twui-page-heading">
        <h2 className="twui-page-title">{title}</h2>
        {description && <p className="twui-page-intro">{description}</p>}
      </div>
      {actions && <div className="twui-page-toolbar">{actions}</div>}
    </div>
  );
}
