/**
 * The library's one stylesheet, injected once per document by `UIRoot`.
 *
 * Every colour, radius and font is a `--twui-*` variable set on `.twui`. Each
 * defaults to the DeepSeek Harness design token of the same role
 * (`--dsw-alias-*`), so inside DSH the components follow its theme, light and
 * dark, with nothing to configure. Outside DSH the fallbacks apply, and a host
 * app maps the variables to its own tokens instead:
 *
 *   .twui { --twui-accent: var(--brand); --twui-border: var(--border); }
 *
 * The fallbacks are DSH Teamwork's own neutral black and white (platform
 * docs/design.md, "Colour"). Two colours are the team edition's and never come
 * from the host: `--twui-brand` (navy) marks what belongs to the team, and
 * `--twui-signal` (amber) marks pending actions only; local updates use muted ink.
 *
 * Spacing is a 4 px unit. Class names carry the `twui-` prefix so they never
 * meet a host's own.
 */
export const STYLE_ELEMENT_ID = 'dsh-teamwork-ui-styles';

export const css = String.raw`
.twui {
  --twui-font: var(--dsw-font-family, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
  --twui-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  --twui-fg: var(--dsw-alias-label-primary, #0a0a0b);
  --twui-fg-muted: var(--dsw-alias-label-secondary, #5c5c66);
  --twui-fg-subtle: var(--dsw-alias-label-tertiary, #8e8e98);
  --twui-caption: var(--dsw-alias-label-caption, #b4b4bc);
  --twui-bg: var(--dsw-alias-bg-base, #ffffff);
  --twui-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --twui-surface-muted: var(--dsw-alias-bg-layer-2, #f7f7f8);
  --twui-hover: var(--dsw-alias-interactive-bg-hover, rgba(10, 10, 11, 0.05));
  --twui-border: var(--dsw-alias-border-l2, #e8e8ea);
  --twui-border-strong: var(--dsw-alias-border-l3, #d9d9de);
  --twui-accent: var(--dsw-alias-state-business-primary, #1e2f6d);
  --twui-primary: var(--dsw-alias-button-primary-fill, #0a0a0b);
  --twui-primary-fg: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-primary-inverted, #ffffff));
  --twui-primary-hover: var(--dsw-alias-button-primary-hover, #2b2b30);
  --twui-active: var(--dsw-alias-interactive-bg-active, rgba(10, 10, 11, 0.08));
  --twui-success: var(--dsw-alias-state-success-primary, #15803d);
  --twui-warning: var(--dsw-alias-state-warn-primary, #a16207);
  --twui-danger: var(--dsw-alias-state-error-primary, #c2261d);
  --twui-warning-label: var(--dsw-alias-state-warn-label, #b45309);
  --twui-warning-fill: var(--dsw-alias-state-warn-tertiary, #fef3c7);
  --twui-skeleton: var(--dsw-alias-bg-skeleton, rgba(0, 0, 0, 0.04));
  --twui-toast-fill: var(--dsw-alias-toast-bg, #1f2229);
  --twui-toast-ink: var(--dsw-alias-toast-label, #ffffff);
  --twui-tooltip-fill: var(--dsw-alias-tooltip-bg, #1a1d23);
  --twui-tooltip-ink: var(--dsw-alias-tooltip-label, #ffffff);
  --twui-link: var(--dsw-alias-link, #3964fe);
  --twui-brand: #1e2f6d;
  --twui-brand-fg: #ffffff;
  --twui-signal: #e8a33d;
  --twui-focus: var(--dsw-focus-ring-color, var(--twui-accent));
  --twui-focus-width: var(--dsw-focus-ring-width, 2px);
  --twui-radius-xs: var(--dsw-radius-xs, 4px);
  --twui-radius-sm: var(--dsw-radius-sm, 6px);
  --twui-radius-md: var(--dsw-radius-md, 8px);
  --twui-radius-lg: var(--dsw-radius-lg, 12px);
  --twui-radius-xl: var(--dsw-radius-xl, 20px);
  /* DSH's settings card material: a hairline stroke on the layer-2 fill, no shadow. */
  --twui-card-fill: var(--dsw-alias-settings-card-fill, var(--twui-surface-muted));
  --twui-card-stroke: var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4, rgba(10, 10, 11, 0.12)));
  /* DSH's form controls: a hairline l4 stroke; a text field on layer 1, a menu button on layer 3. */
  --twui-control-stroke: var(--dsw-alias-border-l4, rgba(10, 10, 11, 0.12));
  --twui-control-fill: var(--dsw-alias-bg-layer-1, #ffffff);
  --twui-selector-fill: var(--dsw-alias-bg-layer-3, #f2f2f4);
  --twui-placeholder: var(--dsw-alias-label-dimmed, #b4b4bc);
  --twui-module-fill: var(--dsw-alias-bg-module-platform, #f2f2f4);
  --twui-brand-primary: var(--dsw-alias-brand-primary, #0a0a0b);
  --twui-switch-track: var(--dsw-alias-border-l3, #d9d9de);
  --twui-switch-thumb: var(--dsw-alias-switch-thumb, #ffffff);
  --twui-shadow: 0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06);
  /* A quiet fill drawn from the text colour, so it shows on any surface in either theme. */
  --twui-fill: color-mix(in srgb, var(--twui-fg) 6%, transparent);
  --twui-fill-strong: color-mix(in srgb, var(--twui-fg) 10%, transparent);
  font-family: var(--twui-font);
  font-size: 13px;
  line-height: 1.55;
  color: var(--twui-fg);
  -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) {
  .twui {
    --twui-fg: var(--dsw-alias-label-primary, #f4f4f5);
    --twui-fg-muted: var(--dsw-alias-label-secondary, #a1a1aa);
    --twui-fg-subtle: var(--dsw-alias-label-tertiary, #71717a);
    --twui-caption: var(--dsw-alias-label-caption, #5a5a63);
    --twui-bg: var(--dsw-alias-bg-base, #0b0b0c);
    --twui-surface: var(--dsw-alias-bg-layer-1, #141416);
    --twui-surface-muted: var(--dsw-alias-bg-layer-2, #1d1d20);
    --twui-hover: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.07));
    --twui-border: var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.09));
    --twui-border-strong: var(--dsw-alias-border-l3, rgba(255, 255, 255, 0.15));
    --twui-accent: var(--dsw-alias-state-business-primary, #a9b6ef);
    --twui-primary: var(--dsw-alias-button-primary-fill, #f4f4f5);
    --twui-primary-fg: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-primary-inverted, #0b0b0c));
    --twui-primary-hover: var(--dsw-alias-button-primary-hover, #d4d4d8);
    --twui-active: var(--dsw-alias-interactive-bg-active, rgba(255, 255, 255, 0.1));
    --twui-success: var(--dsw-alias-state-success-primary, #6ee7a0);
    --twui-warning: var(--dsw-alias-state-warn-primary, #f0b44c);
    --twui-danger: var(--dsw-alias-state-error-primary, #f87171);
    --twui-warning-label: var(--dsw-alias-state-warn-label, #d97706);
    --twui-warning-fill: var(--dsw-alias-state-warn-tertiary, #451a03);
    --twui-skeleton: var(--dsw-alias-bg-skeleton, rgba(255, 255, 255, 0.08));
    --twui-toast-fill: var(--dsw-alias-toast-bg, #2a2e37);
    --twui-tooltip-fill: var(--dsw-alias-tooltip-bg, #2a2e37);
    --twui-link: var(--dsw-alias-link, #6b8afd);
    --twui-brand: #3b4f9a;
    --twui-signal: #f0b44c;
    --twui-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
    --twui-card-stroke: var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4, rgba(255, 255, 255, 0.14)));
    --twui-control-stroke: var(--dsw-alias-border-l4, rgba(255, 255, 255, 0.14));
    --twui-control-fill: var(--dsw-alias-bg-layer-1, #141416);
    --twui-selector-fill: var(--dsw-alias-bg-layer-3, #26262a);
    --twui-placeholder: var(--dsw-alias-label-dimmed, #5a5a63);
    --twui-module-fill: var(--dsw-alias-bg-module-platform, #26262a);
    --twui-brand-primary: var(--dsw-alias-brand-primary, #f4f4f5);
    --twui-switch-track: var(--dsw-alias-border-l3, rgba(255, 255, 255, 0.15));
    --twui-switch-thumb: var(--dsw-alias-switch-thumb, #d4d4d8);
  }
}
.twui *, .twui *::before, .twui *::after { box-sizing: border-box; }
/* Focus, as DSH draws it: a 2px ring in the business colour (DSH's focus
   token when it sets one), 2px off the control, keeping the control's own
   shape. DSH hides it after a pointer press through its input-modality rule,
   which outranks this one. Controls that show focus another way (fields by
   their stroke, text controls by a dotted underline) turn it off locally. */
.twui :focus-visible { outline: var(--twui-focus-width) solid var(--twui-focus); outline-offset: 2px; }

/* Scrollbars, as DSH skins them: a 5px rounded thumb on a clear track, in
   DSH's l1 tokens, l2 on raised surfaces. Inside DSH its global skin already
   applies; these rules keep the same look elsewhere and give the raised
   surfaces their rebind. */
.twui-select-menu, .twui-confirm, .twui-tooltip, .twui-card {
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2, rgba(127, 127, 127, 0.28));
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2, rgba(127, 127, 127, 0.42));
}
@supports not selector(::-webkit-scrollbar) {
  .twui, .twui * { scrollbar-width: thin; scrollbar-color: var(--dsh-scrollbar-thumb, var(--dsw-alias-scrollbar-bg-l1, rgba(127, 127, 127, 0.28))) transparent; }
}
.twui::-webkit-scrollbar, .twui ::-webkit-scrollbar { width: var(--dsh-scrollbar-width, 5px); height: var(--dsh-scrollbar-width, 5px); }
.twui::-webkit-scrollbar-track, .twui ::-webkit-scrollbar-track { margin-block: var(--dsh-scrollbar-track-margin, 0px); background: transparent; }
.twui::-webkit-scrollbar-thumb, .twui ::-webkit-scrollbar-thumb {
  border: var(--dsh-scrollbar-thumb-border, 0px) solid transparent; border-radius: 999px; background-clip: content-box;
  background-color: var(--dsh-scrollbar-thumb, var(--dsw-alias-scrollbar-bg-l1, rgba(127, 127, 127, 0.28)));
}
@media (hover: hover) {
  .twui::-webkit-scrollbar-thumb:hover, .twui ::-webkit-scrollbar-thumb:hover { background-color: var(--dsh-scrollbar-thumb-hover, var(--dsw-alias-scrollbar-hover-l1, rgba(127, 127, 127, 0.42))); }
}
.twui::-webkit-scrollbar-corner, .twui ::-webkit-scrollbar-corner { background: transparent; }
.twui h1, .twui h2, .twui h3, .twui p { margin: 0; }
.twui-mono { font-family: var(--twui-mono); font-size: 0.92em; }
.twui-muted { color: var(--twui-fg-muted); }
.twui-subtle { color: var(--twui-fg-subtle); font-size: 12px; }
.twui-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.twui-stack { display: grid; gap: 12px; }

/* Buttons, as DSH's settings draw theirs: 36px (32px compact), a hairline outline, the primary filled and unbordered. */
.twui-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px; box-sizing: border-box;
  height: 36px; padding: 0 14px; border-radius: var(--twui-radius-md);
  font: inherit; font-size: 14px; font-weight: 400; line-height: 22px; white-space: nowrap; cursor: pointer;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--twui-border-strong)); background: transparent; color: var(--twui-fg);
  transition: background-color .12s ease, border-color .12s ease, color .12s ease;
}
@media (hover: hover) {
  .twui-btn:hover:not(:disabled) { background: var(--twui-hover); }
  .twui-btn[data-variant="primary"]:hover:not(:disabled) { background: var(--twui-primary-hover); }
  .twui-btn[data-variant="ghost"]:hover:not(:disabled) { color: var(--twui-fg); background: var(--twui-hover); }
}
.twui-btn:active:not(:disabled) { background: var(--twui-active); }
.twui-btn:disabled { opacity: 0.5; cursor: default; }
.twui-btn[data-variant="primary"] { background: var(--twui-primary); color: var(--twui-primary-fg); border-color: transparent; font-weight: 500; }
.twui-btn[data-variant="primary"]:active:not(:disabled) { background: var(--twui-primary-hover); }
.twui-btn[data-variant="ghost"] { background: transparent; border-color: transparent; color: var(--twui-fg-muted); }
.twui-btn[data-variant="danger"] { color: var(--twui-danger); }
.twui-btn[data-size="sm"] { height: 32px; padding: 0 12px; font-size: 13px; line-height: 20px; }
.twui-btn[data-size="lg"] { height: 40px; padding: 0 16px; }
.twui-btn[data-block] { width: 100%; }
.twui-btn[data-icon-only] { width: 36px; padding: 0; }
/* A compact icon button is DSH's 28px toolbar icon: no outline, the caption colour until hovered. */
.twui-btn[data-icon-only][data-size="sm"] { width: 28px; height: 28px; border-radius: var(--twui-radius-sm); }
.twui-btn[data-icon-only][data-variant="ghost"] { color: var(--dsw-alias-label-caption, var(--twui-fg-subtle)); }
@media (hover: hover) { .twui-btn[data-icon-only][data-variant="ghost"]:hover:not(:disabled) { color: var(--twui-fg-muted); } }
/* Links, as DSH draws them: its link blue at weight 500, no underline at
   rest, a dotted one on hover and keyboard focus. */
.twui-link, .twui a:not([class]) { font: inherit; font-weight: 500; padding: 0; border: 0; background: none; color: var(--twui-link); cursor: pointer; text-decoration: none; }
@media (hover: hover) { .twui-link:hover:not(:disabled), .twui a:not([class]):hover { text-decoration: underline dotted; text-underline-offset: 3px; } }
.twui .twui-link:focus-visible, .twui a:not([class]):focus-visible { outline: none; text-decoration: underline dotted; text-underline-offset: 3px; }
.twui-link:disabled { color: var(--twui-fg-subtle); cursor: default; }
/* Disclosure, as DSH's rows: tertiary ink, secondary on hover, a 16px chevron slot. */
.twui-disclosure > summary { display: inline-flex; align-items: center; min-height: 24px; list-style: none; color: var(--twui-fg-subtle); font-size: 13px; line-height: 20px; cursor: pointer; transition: color .1s ease; }
.twui-disclosure > summary::-webkit-details-marker { display: none; }
@media (hover: hover) { .twui-disclosure > summary:hover { color: var(--twui-fg-muted); } }
.twui .twui-disclosure > summary:focus-visible { outline: none; text-decoration: underline dotted; text-underline-offset: 3px; }
.twui-disclosure-chevron { display: inline-grid; place-items: center; width: 16px; height: 16px; margin-right: 6px; flex: none; }
.twui-disclosure:not([open]) [data-when="open"], .twui-disclosure[open] [data-when="closed"] { display: none; }
.twui-disclosure-body { margin-top: 8px; }

/* Tooltip, as DSH's: a small dark bubble in 13px type that fades in. Its
   wrapper takes no box of its own, so the control lays out as before. */
.twui-tooltip-anchor { display: contents; }
.twui-tooltip {
  position: fixed; z-index: 1100; display: inline-flex; align-items: center; box-sizing: border-box; width: max-content;
  max-width: min(50vw, 320px, calc(100vw - 24px)); padding: 3px 7px; border-radius: var(--twui-radius-sm);
  background: var(--twui-tooltip-fill); color: var(--twui-tooltip-ink); font-size: 13px; line-height: 20px; font-weight: 400;
  white-space: pre-line; overflow-wrap: break-word; pointer-events: none; animation: twui-fade-in .15s ease-in-out;
}
@media (prefers-reduced-motion: reduce) { .twui-tooltip { animation: none; } }

/* Badges, as DSH's Tag: an 11px capsule, tinted by tone. */
.twui-badge {
  display: inline-flex; align-items: center; gap: 5px; max-width: 100%; box-sizing: border-box;
  font-size: 11px; line-height: 17px; font-weight: 500; padding: 1px 8px; border-radius: 999px;
  background: var(--twui-module-fill); color: var(--twui-fg-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.twui-badge[data-tone="success"] { color: var(--twui-success); background: color-mix(in srgb, var(--twui-success) 10%, transparent); }
.twui-badge[data-tone="warning"] { color: var(--twui-warning); background: color-mix(in srgb, var(--twui-warning) 12%, transparent); }
.twui-badge[data-tone="danger"] { color: var(--twui-danger); background: color-mix(in srgb, var(--twui-danger) 10%, transparent); }
/* DSH's info tone; the team's own mark (an admin) wears the same business colour. */
.twui-badge:is([data-tone="accent"], [data-tone="brand"]) { color: var(--twui-accent); background: color-mix(in srgb, var(--twui-accent) 10%, transparent); }
/* A lone attention dot beside a label (a button, a status line). */
.twui-signal-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--twui-signal); flex: none; }
.twui-info-dot { display: inline-block; width: 4px; height: 4px; border-radius: 50%; background: var(--twui-fg-subtle); flex: none; vertical-align: middle; }
.twui-artifact-row-title .twui-info-dot { margin-inline-end: 6px; }
.twui-artifact-row-title:has(.twui-info-dot), .twui-kb-document-title:has(.twui-info-dot) .twui-kb-label { font-weight: 600; }
.twui-badge-dot { width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex: none; }
.twui-badge[data-outline] { background: transparent; border: 0.5px solid var(--twui-control-stroke); color: var(--twui-fg-subtle); }

/* Tabs, as DSH's settings draw theirs: 13px labels on a hairline, the selected one marked by a 2px bar. */
.twui-tabs { display: flex; align-items: flex-end; gap: 22px; border-bottom: 0.5px solid var(--twui-border); overflow-x: auto; overflow-y: hidden; }
.twui-tab {
  position: relative; display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 13px; line-height: 20px; font-weight: 400; background: none; border: 0; cursor: pointer; white-space: nowrap;
  padding: 7px 1px 9px; margin: 0; color: var(--twui-fg-subtle);
}
.twui-tab[data-align-end] { margin-inline-start: auto; }
@media (hover: hover) { .twui-tab:hover { color: var(--twui-fg); } }
.twui-tab[aria-selected="true"] { color: var(--twui-fg); }
.twui-tab[aria-selected="true"]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; border-radius: 2px 2px 0 0; background: var(--twui-fg); }
/* Counts, as DSH shows them: a plain number in tertiary ink beside the label, never a pill. */
.twui-tab-count { font-size: 12px; font-weight: 400; color: var(--twui-fg-subtle); font-variant-numeric: tabular-nums; }

/* Switches and boxes, as DSH's own. */
.twui-switch { box-sizing: border-box; position: relative; flex: 0 0 auto; width: 36px; height: 20px; padding: 2px; border: 0; border-radius: 999px; background: var(--twui-switch-track); cursor: pointer; transition: background-color .12s ease; }
.twui-switch[aria-checked="true"] { background: var(--twui-brand-primary); }
.twui-switch:disabled { cursor: default; opacity: .5; }
.twui-switch-thumb { display: block; width: 16px; height: 16px; border-radius: 50%; background: var(--twui-switch-thumb); transition: transform .12s ease; }
.twui-switch[aria-checked="true"] .twui-switch-thumb { background: var(--twui-primary-fg); transform: translateX(16px); }
.twui-checkbox { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; line-height: 20px; color: var(--twui-fg); cursor: pointer; }
.twui-checkbox input { flex: 0 0 auto; width: 16px; height: 16px; margin: 0; accent-color: var(--twui-brand-primary); cursor: inherit; }
.twui-checkbox:has(input:disabled) { cursor: default; opacity: .5; }
@media (prefers-reduced-motion: reduce) { .twui-switch, .twui-switch-thumb { transition: none; } }
/* Settings rows in a card: words on the left, the control on the right, hairlines between. */
/* Settings rows, as DSH's preference rows: label over a tertiary line, 48px clear of the control, a hairline under each. */
.twui-setting-rows { list-style: none; margin: 0; padding: 0; display: grid; }
.twui-setting-row { padding: 16px 0; border-bottom: 0.5px solid var(--twui-border); }
.twui-setting-row:last-child { border-bottom: 0; }
.twui-setting-line { display: flex; align-items: center; gap: 8px; }
.twui-setting-line > :first-child { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding-right: 48px; }
@container (max-width: 520px) { .twui-setting-line > :first-child { padding-right: 16px; } }
.twui-setting-title { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 14px; line-height: 22px; color: var(--twui-fg); }
.twui-setting-desc { font-size: 12px; line-height: 18px; color: var(--twui-fg-subtle); }
.twui-setting-control { flex: none; display: flex; align-items: center; gap: 8px; }
.twui-setting-below { margin-top: 12px; }

/* A page's head, as DSH's plugin page: 20px title, 13px secondary intro, actions at the end. */
.twui-page-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px 16px; }
.twui-page-heading { min-width: 0; flex: 1 1 240px; }
.twui-page-intro { margin: 4px 0 0; font-size: 13px; line-height: 20px; color: var(--twui-fg-muted); }
.twui-page-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }

/* A group's head on a page, as DSH's plugin groups: 14px medium title, a quiet "more" at the end. */
.twui-group-head { display: grid; gap: 2px; }
.twui-group-line { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.twui-group-title { flex: 1; min-width: 0; margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--twui-fg); }
.twui-group-desc { margin: 0; font-size: 13px; line-height: 20px; color: var(--twui-fg-muted); }
.twui-group-line[data-note] { flex-wrap: wrap; align-items: baseline; }
.twui-group-line[data-note] .twui-group-title { flex: none; }
.twui-group-note { flex: 1; min-width: 200px; color: var(--twui-fg-muted); font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }
.twui-group-more { flex: none; display: flex; align-items: center; gap: 4px; margin-inline-end: -8px; }
.twui-group-more .twui-btn[data-variant="ghost"] { padding: 0 8px; font-weight: 400; color: color-mix(in srgb, var(--twui-fg-muted) 60%, var(--twui-fg-subtle)); }
@media (hover: hover) { .twui-group-more .twui-btn[data-variant="ghost"]:hover { color: var(--twui-fg-muted); background: transparent; } }
.twui-group-more .twui-btn[data-variant="ghost"]:focus-visible { color: var(--twui-fg-muted); }

/* Detail pages, as DSH's plugin page: tile and actions, a 20px name, then sections 32px apart. */
.twui-detail-head { display: grid; }
.twui-detail-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.twui-detail-icon { width: 48px; height: 48px; border-radius: 14px; }
.twui-detail-actions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.twui-detail-main { display: flex; flex-direction: column; gap: 8px; min-width: 0; margin-top: 20px; }
.twui-detail-head > .twui-detail-main:first-child { margin-top: 0; }
.twui-detail-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }
.twui-detail-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; color: var(--twui-fg); overflow-wrap: anywhere; }
.twui-detail-desc { margin: 0; font-size: 14px; line-height: 22px; color: var(--twui-fg-muted); }
.twui-detail-sections { display: flex; flex-direction: column; gap: 32px; margin-top: 32px; }
.twui-detail-section { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.twui-section-head { display: flex; align-items: baseline; gap: 10px; min-height: 20px; }
.twui-section-title { margin: 0; font-size: 14px; line-height: 20px; font-weight: 500; color: var(--twui-fg); }
.twui-section-count { font-size: 12px; line-height: 18px; color: var(--twui-fg-muted); font-variant-numeric: tabular-nums; }
.twui-section-action { margin-left: auto; align-self: center; display: flex; gap: 8px; }
.twui-section-desc { margin: -6px 0 0; font-size: 12px; line-height: 18px; color: var(--twui-fg-subtle); }
.twui-detail-section > .twui-setting-rows, .twui-detail-section > .twui-dl { margin-top: -4px; }
.twui-settings-sections { margin-top: 0; }
.twui-settings-sections > .twui-detail { padding-top: 32px; border-top: 0.5px solid var(--twui-border); }

/* List items */
.twui-item { border: 0.5px solid var(--twui-card-stroke); border-radius: var(--twui-radius-xl); background: var(--twui-card-fill); }
.twui-item[data-clickable] { position: relative; }
.twui-item[data-clickable]:hover { border-color: var(--twui-border-strong); background: color-mix(in srgb, var(--twui-card-fill), var(--twui-fg) 3%); }
.twui .twui-item-trigger { border: 0; padding: 0; background: transparent; color: inherit; font: inherit; text-align: inherit; cursor: pointer; }
.twui-item-trigger::after { content: ""; position: absolute; inset: -0.5px; border-radius: var(--twui-radius-xl); }
/* As DSH's card links: the ring goes round the whole entry the title opens, not the title alone. */
.twui .twui-item-trigger:focus-visible { outline: none; }
/* Inside a scrolling strip the ring is drawn inward, as DSH's segmented control does, so the strip never clips it. */
.twui :is(.twui-nav-item, .twui-tab, .twui-nav-team-mark):focus-visible { outline-offset: -2px; }
.twui .twui-item-trigger:focus-visible::after { outline: var(--twui-focus-width) solid var(--twui-focus); outline-offset: 2px; }
.twui-item[data-clickable] .twui-item-actions > *, .twui-item[data-clickable] .twui-link { position: relative; z-index: 1; }
.twui-item-main { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 4px 14px; padding: 12px 14px; align-items: start; }
.twui-item-main[data-no-icon] { grid-template-columns: minmax(0, 1fr) auto; }
/* DSH's icon frame: a hairline square on the ground, the glyph in secondary ink. */
.twui-tile {
  box-sizing: border-box; width: 36px; height: 36px; border-radius: var(--twui-radius-md); display: grid; place-items: center; flex: none;
  border: 0.5px solid var(--twui-border-strong); background: transparent; color: var(--twui-fg-muted);
}
.twui-tile-media { border-color: transparent; }
.twui-item-title { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 0; font-size: 14px; font-weight: 500; line-height: 20px; }
.twui-item-subtitle { font-family: var(--twui-mono); font-size: 11.5px; font-weight: 400; color: var(--twui-fg-subtle); }
/* A subtitle that starts with a person: their 16px face, then the line, in the text face rather than the mono one. */
.twui-byline { display: inline-flex; align-items: center; gap: 6px; min-width: 0; font-family: var(--twui-font); font-size: 12px; line-height: 18px; }
.twui-item-desc { margin: 2px 0 0; font-size: 13px; line-height: 18px; color: var(--twui-fg-subtle); }
.twui-item-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.twui-item-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
.twui-item-notice { grid-column: 2 / -1; margin-top: 8px; }
.twui-item-main[data-no-icon] .twui-item-notice { grid-column: 1 / -1; }
.twui-item-body { border-top: 0.5px solid var(--twui-card-stroke); padding: 12px 14px 14px; display: grid; gap: 10px; }
@container (max-width: 560px) {
  .twui-item-main { grid-template-columns: auto minmax(0, 1fr); }
  .twui-item-actions { grid-column: 1 / -1; justify-content: flex-start; margin-top: 8px; }
}

/* Inline notices and banners. DSH says a line of status in the state's own
   ink at 13px (its inline errors), and tints a warning surface with the
   state's tertiary fill under a 20% stroke of its label ink (its warning
   indicator). A neutral banner is a settings card. */
.twui-notice { margin: 0; color: var(--twui-fg-muted); display: flex; align-items: flex-start; gap: 6px; font-size: 13px; line-height: 20px; }
.twui-notice[data-tone="success"] { color: var(--twui-success); }
.twui-notice[data-tone="warning"] { color: var(--twui-warning-label); }
.twui-notice[data-tone="danger"] { color: var(--twui-danger); }
.twui-notice > svg { margin-top: 3px; }
.twui-banner {
  display: flex; align-items: flex-start; gap: 8px; padding: 12px 14px; border-radius: var(--twui-radius-lg);
  border: 0.5px solid var(--twui-card-stroke); background: var(--twui-card-fill);
}
.twui-banner[data-tone="warning"] { border-color: color-mix(in srgb, var(--twui-warning-label) 20%, transparent); background: var(--twui-warning-fill); }
.twui-banner[data-tone="danger"] { border-color: color-mix(in srgb, var(--twui-danger) 20%, transparent); background: color-mix(in srgb, var(--twui-danger) 8%, var(--twui-card-fill)); }
.twui-banner-icon { margin-top: 3px; color: var(--twui-fg-subtle); }
.twui-banner[data-tone="warning"] .twui-banner-icon { color: var(--twui-warning); }
.twui-banner[data-tone="danger"] .twui-banner-icon { color: var(--twui-danger); }
.twui-banner-body { flex: 1; min-width: 0; display: grid; gap: 2px; }
.twui-banner-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--twui-fg); }
.twui-banner-text { margin: 0; font-size: 13px; line-height: 20px; color: var(--twui-fg-muted); }

/* Details */
/* Facts, as DSH's plugin page lists them: one row each, a hairline apart, the
   term in secondary ink on the left and the value at the end. */
.twui-dl { margin: 0; }
.twui-dl > div { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px; box-sizing: border-box; padding: 8px 2px; border-bottom: 0.5px solid var(--twui-border); }
.twui-dl > div:last-child { border-bottom: 0; }
.twui-dl dt { flex: none; max-width: 40%; font-size: 13px; line-height: 20px; color: var(--twui-fg-muted); }
.twui-dl dd { flex: 1; min-width: 0; margin: 0; font-size: 13px; line-height: 20px; text-align: end; overflow-wrap: anywhere; }
.twui-dl dd > .twui-row { justify-content: flex-end; }
.twui-dl dd > :is(.twui-input, .twui-select) { width: 100%; text-align: start; }
.twui-dl code { padding: 2px 6px; border-radius: 4px; background: var(--twui-module-fill); font-family: var(--twui-mono); font-size: 12px; box-decoration-break: clone; -webkit-box-decoration-break: clone; }

/* Segmented tabs, as DSH's: a module-fill track, equal segments, and the chosen
   one on a layer-3 plate under a hairline that slides across. */
.twui-segmented { --twui-segmented-inset: 4px; position: relative; display: grid; box-sizing: border-box; padding: var(--twui-segmented-inset); border-radius: var(--twui-radius-lg); background: var(--twui-module-fill); }
.twui-segmented[data-size="sm"] { --twui-segmented-inset: 2px; border-radius: calc(var(--twui-radius-md) + var(--twui-segmented-inset)); min-width: 240px; width: fit-content; }
.twui-segmented-indicator { position: absolute; inset: var(--twui-segmented-inset) auto var(--twui-segmented-inset) var(--twui-segmented-inset); box-sizing: border-box; border: 0.5px solid var(--twui-border-strong); border-radius: var(--twui-radius-md); background: var(--twui-selector-fill); transition: transform .18s ease; pointer-events: none; }
.twui .twui-segmented-tab { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 0; height: 34px; padding: 0 12px; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg-muted); font: inherit; font-size: 14px; line-height: 20px; white-space: nowrap; cursor: pointer; transition: color .18s ease; }
.twui-segmented[data-size="sm"] .twui-segmented-tab { height: 30px; }
.twui-segmented-tab[aria-selected="true"] { color: var(--twui-fg); font-weight: 600; }
.twui-segmented[data-size="sm"] .twui-segmented-tab[aria-selected="true"] { font-weight: 500; }
@media (hover: hover) { .twui-segmented-tab:hover { color: var(--twui-fg); } }
.twui .twui-segmented-tab:focus-visible { outline: none; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.twui-segmented-count { font-size: 12px; font-weight: 400; color: var(--twui-fg-subtle); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .twui-segmented-indicator, .twui-segmented-tab { transition: none; } }

/* Confirmation dialog, as DSH's Modal: a dimmed page, a 440px card at the
   panel radius on layer 2 with the prominent elevation, a 16px title with a
   bare close button, the description in primary ink, and Cancel then the
   action at the bottom right. The content scrolls when the window is short. */
.twui-modal { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px; }
.twui-modal-mask { position: absolute; inset: var(--dsh-frame-chrome-top, 0px) 0 0; -webkit-backdrop-filter: var(--dsw-mask-blur, none); backdrop-filter: var(--dsw-mask-blur, none); }
.twui-modal-mask::after { content: ""; position: absolute; inset: 0; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.24)); animation: twui-fade-in .2s ease-in-out; }
.twui-confirm {
  box-sizing: border-box; position: relative; z-index: 1; display: flex; flex-direction: column; gap: 20px;
  width: min(440px, 100%); max-height: 100%; padding: 0 0 24px; overflow: hidden;
  border-radius: var(--dsw-radius-panel, 28px); background: var(--twui-card-fill);
  box-shadow: var(--dsw-elevation-prominent, 0 0 0 0.5px var(--twui-border), 0 16px 48px rgba(0, 0, 0, 0.2));
  animation: twui-fade-in .2s ease-in-out;
}
.twui-confirm:focus { outline: none; }
.twui-confirm[data-wide] { width: min(600px, 100%); }
@keyframes twui-fade-in { from { opacity: 0; } }
.twui-confirm-content { display: flex; flex-direction: column; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
.twui-confirm-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 22px 14px 12px 24px; }
.twui-confirm-title { display: flex; align-items: flex-start; gap: 8px; margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--twui-fg); }
.twui-confirm-warning { flex: none; margin-top: 3px; color: var(--twui-warning); }
.twui-confirm-close { flex: none; display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--twui-radius-sm); background: transparent; color: var(--twui-fg-muted); cursor: pointer; }
@media (hover: hover) { .twui-confirm-close:hover:not(:disabled) { background: var(--twui-hover); } }
.twui-confirm-close:disabled { opacity: .4; cursor: default; }
.twui-confirm-description { margin: 0; padding: 0 24px; font-size: 14px; line-height: 22px; color: var(--twui-fg); }
.twui-confirm-body { display: flex; flex-direction: column; gap: 12px; min-width: 0; margin-top: 20px; padding: 0 24px; }
.twui-confirm[data-tone="warning"] .twui-confirm-description + .twui-confirm-body { margin-top: 12px; }
.twui-confirm-footer { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 0 24px; }
.twui .twui-btn.twui-confirm-danger { border-color: transparent; background: var(--twui-danger); color: #fff; }
.twui .twui-btn.twui-confirm-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--twui-danger) 88%, #000); }
@media (prefers-reduced-motion: reduce) { .twui-modal-mask::after, .twui-confirm { animation: none; } }

/* Form fields */
.twui-field { display: grid; gap: 6px; }
.twui-label { font-size: 12px; font-weight: 500; color: var(--twui-fg-muted); }
.twui-input {
  box-sizing: border-box; font: inherit; font-size: 14px; line-height: 22px; min-width: 0; flex: 1; height: 32px; padding: 0 10px;
  border: 0.5px solid var(--twui-control-stroke); border-radius: var(--twui-radius-md);
  background: var(--twui-control-fill); color: var(--twui-fg);
  transition: border-color .12s ease;
}
/* As DSH's fields: focus turns the stroke to the business colour, with no ring. */
.twui .twui-input:focus, .twui .twui-input:focus-visible { outline: none; border-color: var(--twui-accent); }
.twui-input::placeholder { color: var(--twui-placeholder); }
/* DSH's search field: the glyph inside the frame, the input bare beside it; the frame takes focus's stroke. */
.twui-input-framed { display: inline-flex; align-items: center; gap: 6px; padding: 0 8px; }
.twui .twui-input-framed:focus-within { border-color: var(--twui-accent); }
.twui-input-icon { display: inline-flex; flex: none; color: var(--twui-fg-subtle); }
.twui-input-bare { flex: 1; min-width: 0; height: 100%; padding: 0; border: 0; outline: none; background: transparent; font: inherit; color: inherit; }
/* Only the framed wrapper shows focus; the generic ring must not draw around the text inside it. */
.twui .twui-input-bare:focus, .twui .twui-input-bare:focus-visible { outline: none; }
.twui-input-bare::placeholder { color: var(--twui-placeholder); }
.twui-input-bare::-webkit-search-cancel-button { cursor: pointer; }
.twui-input-framed[data-disabled] { opacity: .6; }
.twui-input:disabled { opacity: .6; cursor: default; }
.twui-input[aria-invalid="true"] { border-color: var(--twui-danger); }
.twui-input[data-size="lg"] { height: 44px; font-size: 16px; }
/* Dialog text fields use the console's standard 36px control, whatever their page default is. */
.twui-confirm-body input.twui-input { flex: none; height: 36px; min-height: 36px; font-size: 14px; }
.twui-hint { font-size: 12px; color: var(--twui-fg-subtle); }
.twui-hint[data-tone="danger"] { color: var(--twui-danger); }

/* Monogram, spinner, skeleton */
.twui-monogram {
  display: grid; place-items: center; flex: none; font-weight: 600;
  background: var(--twui-module-fill); color: var(--twui-fg-muted); border-radius: 22%;
}
/* DSH's account avatar: a circle on the skeleton fill, its user glyph in tertiary ink, or the picture. */
.twui-avatar { display: grid; place-items: center; flex: none; box-sizing: border-box; overflow: hidden; border-radius: 50%; background: var(--twui-skeleton); color: var(--twui-fg-subtle); }
.twui-avatar > img { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
/* DSH's step dot: a 1.5px tertiary ring; done fills with the success colour and a check. */
.twui-step { display: inline-grid; place-items: center; flex: none; box-sizing: border-box; border-radius: 50%; border: 1.5px solid var(--twui-fg-subtle); color: var(--twui-primary-fg); }
.twui-step[data-state="active"] { border-color: var(--twui-fg); }
.twui-step[data-state="done"] { border-color: var(--twui-success); background: var(--twui-success); color: #fff; }
/* DSH's loader: a 25% ring and an arc that breathes as it turns, in the ink
   around it; its skeleton: a faint bar that dims and returns every 2s. */
.twui-spinner { flex: none; display: block; color: inherit; }
.twui-spinner-motion { transform-origin: center; animation: twui-spin 1.5s linear infinite; }
.twui-spinner-track, .twui-spinner-arc { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.twui-spinner-track { opacity: .25; }
.twui-spinner-arc { stroke-dasharray: 12 150; animation: twui-dash 1.5s ease-in-out infinite; }
@keyframes twui-spin { to { transform: rotate(360deg); } }
@keyframes twui-dash { 0%, 100% { stroke-dasharray: 12 150; stroke-dashoffset: 0; } 50% { stroke-dasharray: 24 150; stroke-dashoffset: -6; } }
.twui-skeleton { border-radius: var(--twui-radius-xs); background: var(--twui-skeleton); animation: twui-pulse 2s cubic-bezier(.36, 0, .64, 1) infinite; }
@keyframes twui-pulse { 0% { opacity: 1; } 40% { opacity: .6; } 80%, 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .twui-spinner-motion, .twui-spinner-arc { animation: none; }
  .twui-spinner-arc { stroke-dasharray: 18 150; stroke-dashoffset: -3; }
  .twui-skeleton { animation: none; }
  .twui-btn, .twui-input { transition: none; }
  .twui-toast { animation: none; }
}

/* Toast, as DSH's: a dark bar at the top centre of the window that drops in. */
.twui-toast {
  position: fixed; top: 40px; left: 50%; z-index: 1100; transform: translate(-50%);
  display: flex; align-items: center; gap: 10px; width: max-content; max-width: min(640px, calc(100vw - 48px));
  box-sizing: border-box; padding: 12px 16px; border-radius: var(--twui-radius-lg);
  background: var(--twui-toast-fill); color: var(--twui-toast-ink); font-size: 14px; line-height: 22px;
  box-shadow: var(--dsw-shadow-lv3, 0 8px 24px -8px rgba(0, 0, 0, 0.35));
  animation: twui-toast-in .16s ease-out;
}
@keyframes twui-toast-in { from { opacity: 0; transform: translate(-50%, -6px); } }
.twui-toast-icon { display: grid; place-items: center; flex: none; color: var(--twui-success); }
.twui-toast[data-tone="danger"] .twui-toast-icon { color: var(--twui-warning-label); }
.twui-toast-text { min-width: 0; }

/* Empty / first screens */
/* DSH's own empty state (the schedule page's): a centred column in tertiary
   ink, the glyph bare in caption ink with no tile, and the action set apart. */
.twui-empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 48px 20px; color: var(--twui-fg-subtle); font-size: 14px; line-height: 1.6; }
.twui-empty p { margin: 0; }
.twui-empty-icon { display: grid; place-items: center; margin-bottom: 12px; color: var(--twui-caption); }
.twui-empty-title { color: var(--twui-fg-subtle); font-weight: 400; }
.twui-empty-text { margin-top: 4px !important; font-size: 13px; }
.twui-empty-action { margin-top: 16px; }
/* A failed refresh over content that stays, as DSH's list notice. */
.twui-status-notice { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; padding: 12px 14px; border-radius: 10px; background: var(--dsw-specific-sidebar-fill, var(--twui-surface-muted)); color: var(--twui-fg-muted); font-size: 12px; line-height: 20px; }
.twui-status-notice > p { flex: 1 1 20em; min-width: 0; margin: 0; }

/* First-run pages, as DSH's onboarding: a centred light heading, a quiet line under it, then one column. */
.twui-onboarding { width: 100%; max-width: 440px; margin: 0 auto; padding: 32px 0 24px; display: grid; gap: 24px; }
.twui-onboarding-hero { display: grid; justify-items: center; text-align: center; }
.twui-onboarding-hero > svg { margin-bottom: 20px; }
.twui-onboarding-title { margin: 0; font-size: 28px; line-height: 39px; font-weight: 300; letter-spacing: 0; color: var(--twui-fg); text-wrap: balance; }
.twui-onboarding-subtitle { margin: 16px 0 0; font-size: 16px; line-height: 24px; font-weight: 300; color: var(--twui-fg-subtle); text-wrap: pretty; }
.twui-onboarding-card { display: grid; gap: 12px; padding: 22px 24px 20px; border: 0.5px solid var(--dsw-alias-border-l2, var(--twui-card-stroke)); border-radius: var(--dsw-radius-panel, 28px); background: var(--dsw-alias-onboarding-card-fill, var(--twui-card-fill)); }
.twui-onboarding-card.twui-list { padding: 4px 20px; gap: 0; }
.twui-onboarding-card-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--twui-fg); }
.twui-onboarding-card-body { margin: 0; font-size: 14px; line-height: 22px; color: var(--twui-fg); }
.twui-onboarding-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.twui-onboarding-actions > .twui-btn { min-width: 72px; }
.twui-onboarding-start { width: 240px; max-width: 100%; margin: 36px auto 0; display: grid; gap: 12px; }
.twui-onboarding-points { list-style: none; margin: 0; padding: 0 4px; display: grid; gap: 16px; }
.twui-onboarding-points > li { display: flex; gap: 12px; align-items: flex-start; }
.twui-onboarding-point-icon { flex: none; display: inline-flex; padding-top: 2px; color: var(--twui-caption); }
.twui-onboarding-points strong { display: block; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--twui-fg); }
.twui-onboarding-points p { margin: 0; font-size: 13px; line-height: 20px; color: var(--twui-fg-subtle); }
.twui-onboarding-access { display: grid; gap: 12px; }

/* Usage: the same segmented controls, generous chart card and bordered tables as the web console. */
.twui-usage { display: grid; gap: 20px; }
.twui-usage h3 { margin: 0; font-size: 14px; font-weight: 600; }
.twui-usage p { margin: 0; }
.twui-usage-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
.twui-usage-periods { display: flex; width: fit-content; padding: 2px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); }
.twui-usage-period, .twui-usage-metric { min-height: 28px; padding: 4px 12px; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg-muted); font: inherit; font-size: 14px; line-height: 20px; cursor: pointer; }
.twui-usage-period:hover, .twui-usage-metric:hover { background: var(--twui-hover); color: var(--twui-fg); }
.twui-usage-period[aria-pressed="true"], .twui-usage-metric[aria-pressed="true"] { background: var(--twui-surface-muted); color: var(--twui-fg); font-weight: 500; }
.twui-usage-period:focus-visible, .twui-usage-metric:focus-visible { outline: var(--twui-focus-width) solid var(--twui-focus); outline-offset: 1px; }
.twui-usage-daily { padding: 24px; }
.twui-usage-daily-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.twui-usage-daily-head h2, .twui-usage-table-head h2 { margin: 0; font-size: 18px; line-height: 24px; font-weight: 600; }
.twui-usage-metrics { display: flex; gap: 4px; }
.twui-usage-readout { min-height: 16px; margin-bottom: 16px; color: var(--twui-fg-muted); font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; }
.twui-usage-readout strong { margin-right: 4px; color: var(--twui-fg); font-weight: 600; }
.twui-usage-chart { display: flex; align-items: flex-end; gap: 2px; height: 144px; border-bottom: 0.5px solid var(--twui-border); }
.twui-usage-day { flex: 1 1 0; display: flex; align-items: flex-end; justify-content: center; min-width: 0; height: 100%; padding: 0; border: 0; background: none; }
.twui-usage-day:focus-visible { outline: var(--twui-focus-width) solid var(--twui-focus); outline-offset: -2px; }
.twui-usage-bar { display: block; width: 100%; max-width: 24px; border-radius: 4px 4px 0 0; background: var(--twui-fg); }
.twui-usage-day:hover .twui-usage-bar, .twui-usage-day:focus-visible .twui-usage-bar { opacity: 1; }
.twui-usage-ticks { display: flex; justify-content: space-between; gap: 12px; margin-top: 8px; color: var(--twui-fg-muted); font-size: 12px; line-height: 16px; }
.twui-usage-table-head { display: grid; gap: 6px; padding: 24px; }
.twui-usage-table-head > p { font-size: 12px; line-height: 16px; }
.twui-navigation-settings { --nav-pad: clamp(14px, 3%, 24px); display: grid; min-width: 0; container-type: inline-size; border: 1px solid var(--twui-border-strong); border-radius: var(--twui-radius-lg); background: var(--twui-bg); }
.twui-navigation-modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; padding: 6px 6px 0; border-radius: inherit; border-bottom-left-radius: 0; border-bottom-right-radius: 0; background: var(--twui-selector-fill); box-shadow: inset 0 -1px var(--twui-border); }
.twui-navigation-mode { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 9px 12px; border: 1px solid transparent; border-radius: var(--twui-radius-md) var(--twui-radius-md) 0 0; background: transparent; color: var(--twui-fg-muted); text-align: center; font: inherit; cursor: pointer; }
.twui-navigation-mode[aria-pressed="true"] { border-color: var(--twui-border) var(--twui-border) var(--twui-bg); background: var(--twui-bg); color: var(--twui-fg); }
.twui-navigation-mode:focus-visible { outline-offset: -4px; }
.twui-navigation-mode-icon { display: grid; place-items: center; flex: none; color: inherit; }
.twui-navigation-mode-copy { min-width: 0; }
.twui-navigation-mode-copy strong, .twui-navigation-upload strong { display: block; font-size: 13px; line-height: 20px; font-weight: 500; }
.twui-navigation-upload small { display: block; margin-top: 3px; color: var(--twui-fg-subtle); font-size: 12px; line-height: 18px; }
.twui-navigation-details { display: grid; min-width: 0; }
.twui-navigation-editor { display: grid; grid-template-columns: minmax(180px, .85fr) minmax(0, 1fr); gap: var(--nav-pad); padding: var(--nav-pad); align-items: start; }
.twui-navigation-fields { display: grid; gap: 24px; min-width: 0; }
.twui-navigation-fields .twui-select { width: 100%; }
.twui-navigation-fields .twui-select-trigger { width: 100%; box-sizing: border-box; min-height: 38px; justify-content: space-between; }
.twui-navigation-upload { display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; padding: 16px; border: 1px dashed var(--twui-border-strong); border-radius: var(--twui-radius-lg); background: transparent; color: var(--twui-fg); text-align: left; font: inherit; cursor: pointer; }
.twui-navigation-upload > span:nth-child(2) { flex: 1; min-width: 0; }
.twui-navigation-upload-logo { display: grid; place-items: center; width: 48px; height: 48px; flex: none; background: var(--twui-surface-muted); border: .5px solid var(--twui-border); border-radius: var(--twui-radius-md); }
.twui-navigation-upload > svg { color: var(--twui-fg-subtle); flex: none; }
.twui-navigation-upload[data-dragging] { background: var(--twui-hover); border-color: var(--twui-fg-muted); }
.twui-navigation-mode:disabled, .twui-navigation-upload:disabled { opacity: .55; cursor: default; }
@media (hover: hover) { .twui-navigation-mode:hover:not(:disabled):not([aria-pressed="true"]) { background: var(--twui-hover); color: var(--twui-fg); } .twui-navigation-upload:hover:not(:disabled) { background: var(--twui-hover); border-color: var(--twui-border-strong); } }
.twui-navigation-preview { padding: 14px; border-radius: var(--twui-radius-lg); background: var(--twui-surface-muted); min-width: 0; }
.twui-navigation-preview-label { display: block; margin-bottom: 14px; color: var(--twui-fg-muted); font-size: 12px; }
.twui-navigation-preview-shell { padding: 16px 8px; background: var(--twui-bg); border: .5px solid var(--twui-border); border-radius: var(--twui-radius-md); }
.twui-navigation-preview-ghost { display: flex; gap: 8px; align-items: center; margin: 0 10px 20px; }
.twui-navigation-preview-ghost span:first-child { width: 18px; height: 18px; border-radius: 5px; background: var(--twui-fill-strong); }
.twui-navigation-preview-ghost span:last-child { width: 64px; height: 7px; border-radius: 3px; background: var(--twui-fill-strong); }
.twui-navigation-preview-rows { display: grid; gap: 4px; max-height: 240px; overflow-y: auto; }
.twui-navigation-preview-row { display: flex; gap: 8px; align-items: center; padding: 8px 10px; border-radius: var(--twui-radius-sm); font-size: 13px; line-height: 20px; color: var(--twui-fg); }
.twui-navigation-preview-row[data-selected] { background: var(--twui-active); }
.twui-navigation-preview-row > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-navigation-preview-icon { display: flex; flex: none; }
.twui-navigation-preview-lines { display: grid; gap: 15px; padding: 22px 10px 6px; }
.twui-navigation-preview-lines span { width: 65%; height: 6px; border-radius: 3px; background: var(--twui-fill); }
.twui-navigation-preview-lines span:nth-child(2) { width: 48%; }
.twui-navigation-preview-lines span:nth-child(3) { width: 57%; }
.twui-navigation-preview > p { margin: 12px 0 0; }
.twui-navigation-team-note { display: grid; gap: 10px; padding-top: 6px; }
.twui-navigation-team-note > svg { color: var(--twui-fg-subtle); }
.twui-navigation-team-note h3 { font-size: 14px; font-weight: 500; margin: 0; }
.twui-navigation-team-note p { margin: 0; font-size: 13px; line-height: 22px; }
.twui-navigation-error, .twui-navigation-saved { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 12px; line-height: 20px; }
.twui-navigation-error { padding: 0 var(--nav-pad) 12px; color: var(--twui-danger); }
.twui-navigation-saved { color: var(--twui-success); }
.twui-navigation-footer { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; padding: 14px var(--nav-pad); border-top: 1px solid var(--twui-border); background: var(--twui-surface-muted); border-radius: 0 0 var(--twui-radius-lg) var(--twui-radius-lg); }
@container (max-width: 440px) { .twui-navigation-editor { grid-template-columns: minmax(0, 1fr); } .twui-navigation-mode { padding-inline: 6px; } }
.twui-device-table-wrap { overflow-x: auto; }
.twui-device-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; line-height: 20px; }
.twui-device-table th, .twui-device-table td { padding: 8px 10px; border-bottom: 0.5px solid var(--twui-border); vertical-align: middle; }
.twui-device-table thead th { background: var(--twui-surface-muted); color: var(--twui-fg-muted); font-size: 12px; font-weight: 400; white-space: nowrap; }
.twui-device-table tbody th { font-weight: 500; }
.twui-device-table tbody tr:last-child > * { border-bottom: 0; }
.twui-device-name { display: flex; align-items: center; gap: 8px; min-width: 120px; overflow-wrap: anywhere; }
.twui-device-name > .twui-muted { display: flex; flex: none; }
.twui-device-activity { color: var(--twui-fg-subtle); font-size: 12px; font-variant-numeric: tabular-nums; }
.twui-device-table tr > :last-child { text-align: right; width: 1%; white-space: nowrap; }
.twui-device-actions { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
.twui-usage-table-wrap { overflow-x: auto; }
.twui-usage-table table { width: 100%; border-collapse: collapse; color: var(--twui-fg); font-size: 14px; line-height: 20px; text-align: left; white-space: nowrap; }
.twui-usage-table th { padding: 10px 20px; border-top: 0.5px solid var(--twui-border); border-bottom: 0.5px solid var(--twui-border); background: var(--twui-surface-muted); color: var(--twui-fg-muted); font-size: 12px; line-height: 16px; font-weight: 500; }
.twui-usage-table td { padding: 12px 20px; border-bottom: 0.5px solid var(--twui-border); }
.twui-usage-table tbody tr:last-child td { border-bottom: 0; }
.twui-usage-number { text-align: right; font-variant-numeric: tabular-nums; }
.twui-usage-points { font-weight: 500; }
.twui-usage-name { min-width: 176px; }
.twui-usage-model { display: flex; align-items: center; gap: 8px; min-width: 0; }
.twui-usage-name strong { min-width: 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.twui-provider-mark { display: inline-grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 4px; background: var(--twui-mark-plate, #f4f4f5); }
.twui-provider-mark[data-fallback] { background: var(--twui-surface-muted); color: var(--twui-fg-muted); }
.twui-provider-mark > svg { width: 14px; height: 14px; }
.twui-provider-mark > span { font-size: 9px; line-height: 1; font-weight: 700; }
.twui-usage-track { height: 4px; max-width: 208px; margin-top: 8px; border-radius: 2px; overflow: hidden; background: var(--twui-surface-muted); }
.twui-usage-track > span { display: block; height: 100%; border-radius: inherit; background: var(--twui-fg); opacity: 0.7; }
.twui-usage-note { padding: 8px 20px; border-top: 0.5px solid var(--twui-border); color: var(--twui-fg-muted); font-size: 12px; line-height: 16px; }
.twui-usage-empty { padding: 24px; color: var(--twui-fg-muted); font-size: 14px; line-height: 20px; text-align: center; }

/* Card */
.twui-card { border: 0.5px solid var(--twui-card-stroke); border-radius: var(--twui-radius-xl); background: var(--twui-card-fill); padding: 12px 14px; }

/* Panel: header, nav and content share one centred column */
.twui-panel { height: 100%; min-height: 0; display: flex; flex-direction: column; background: var(--twui-bg); container-type: inline-size; }
.twui-panel-header, .twui-panel-nav { background: var(--twui-surface); }
.twui-panel-header { border-bottom: 0.5px solid var(--twui-border); }
.twui-panel-header, .twui-panel-nav, .twui-panel-footer { flex: none; }
.twui-panel-column { max-width: 1008px; margin: 0 auto; padding: 0 24px; }
.twui-panel-header > .twui-panel-column { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding-top: 12px; padding-bottom: 12px; }
.twui-panel-nav .twui-tabs { border-bottom: 0; }
.twui-panel-nav { border-bottom: 0.5px solid var(--twui-border); }
.twui-panel-body { flex: 1; min-height: 0; overflow-y: auto; }
.twui-panel-content { display: grid; gap: 12px; align-content: start; padding-top: 20px; padding-bottom: 32px; }
.twui-panel[data-centered] .twui-panel-body { display: grid; place-items: center; }
.twui-panel[data-centered] .twui-panel-content { width: 100%; }

/* Shell: a navigation column on the left, the page on the right, as DSH's own windows. */
.twui-shell { height: 100%; min-height: 0; display: flex; background: var(--twui-bg); container-type: inline-size; }
.twui-shell-nav { width: 240px; flex: none; display: flex; flex-direction: column; min-height: 0; background: var(--twui-surface-muted); border-right: 0.5px solid var(--twui-border); transition: width .2s ease; }
.twui-shell-nav-head { padding: 0 0 12px; }
.twui-shell-nav-list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding: 4px 12px; }
.twui-shell-nav-foot { display: flex; flex-direction: column; flex: none; }
.twui-nav-account { position: relative; display: flex; align-items: center; border-top: 0.5px solid var(--twui-border); }
.twui-nav-account:hover, .twui-nav-account:focus-within { background: var(--twui-hover); }
.twui-nav-profile { display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 40px; flex: 1; padding: 16px 56px 16px 22px; border: 0; border-radius: 0; background: transparent; color: var(--twui-fg); font: inherit; text-align: left; cursor: pointer; }
.twui-nav-profile:hover { background: var(--twui-hover); }
.twui-nav-profile-text { display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: 1.3; }
.twui-nav-profile-text > strong, .twui-nav-profile-text > small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-nav-profile-text > strong { font-size: 14px; font-weight: 500; }
.twui-nav-profile-text > small { color: var(--twui-fg-muted); font-size: 12px; }
.twui-nav-settings { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); display: inline-flex; flex: none; }
.twui-nav-settings .twui-btn:hover { background: transparent; box-shadow: none; }
.twui-nav-settings .twui-btn[aria-current="page"] { background: transparent; color: var(--twui-fg); }
.twui-nav-settings-count { position: absolute; top: -2px; right: -2px; display: grid; place-items: center; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px; background: var(--twui-warning); color: var(--twui-bg); font-size: 10px; pointer-events: none; }
.twui-budget-body { display: flex; align-items: center; gap: 6px; min-width: 0; }
.twui-budget-track { display: block; flex: none; width: 64px; height: 4px; overflow: hidden; border-radius: 2px; background: var(--twui-skeleton); }
.twui-budget-track > span { display: block; height: 100%; border-radius: inherit; background: var(--twui-brand); transition: width .2s ease; }
.twui-budget-track[aria-valuenow="100"] > span { background: var(--twui-danger); }
.twui-nav-item-with-action { position: relative; display: flex; align-items: center; gap: 2px; min-width: 0; border-radius: var(--twui-radius-md); }
.twui-nav-item-with-action > .twui-nav-count { box-sizing: content-box; padding-inline-end: 10px; }
.twui-nav-item-with-action:hover { background: var(--twui-hover); }
.twui-nav-item-with-action:has([aria-current="page"]) { background: var(--twui-fill); }
.twui-nav-item-with-action .twui-nav-item, .twui-nav-item-with-action .twui-nav-item:hover, .twui-nav-item-with-action .twui-nav-item[aria-current="page"] { background: transparent; }
.twui-nav-item-with-action > .twui-tooltip-anchor:first-child { min-width: 0; flex: 1; }
.twui-nav-item-action { display: inline-flex; align-items: center; justify-content: center; gap: 4px; flex: none; min-width: 24px; height: 24px; margin-inline-end: 4px; padding: 0 6px; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg-muted); font-size: 12px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.twui-nav-item-action:hover { background: var(--twui-bg); color: var(--twui-fg); }
.twui-nav-item { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; min-height: 36px; padding: 0 10px; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
.twui-nav-item:hover { background: var(--twui-hover); }
.twui-nav-item[aria-current="page"] { background: var(--twui-fill); font-weight: 500; }
.twui-nav-item > svg { color: var(--twui-fg-muted); }
.twui-nav-item[aria-current="page"] > svg { color: var(--twui-fg); }
.twui-nav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-nav-count { margin-left: auto; display: inline-flex; align-items: center; justify-content: center; min-width: 6px; gap: 6px; font-size: 12px; font-weight: 400; color: var(--twui-fg-subtle); font-variant-numeric: tabular-nums; }
.twui-nav-divider { height: 1px; margin: 6px 10px; border: 0; background: var(--twui-border); }
.twui-nav-children { position: relative; display: grid; gap: 2px; }
.twui-nav-children::before { content: ''; position: absolute; top: 4px; bottom: 4px; left: 18px; width: 1px; background: var(--twui-border); }
.twui-nav-sub { position: relative; display: flex; align-items: center; gap: 6px; width: 100%; min-height: 30px; padding: 0 10px 0 36px; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg-muted); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.twui-nav-sub[data-icon] { padding-inline-start: 34px; }
.twui-nav-children .twui-nav-sub { width: calc(100% - 26px); margin-inline-start: 26px; padding-inline-start: 10px; }
.twui-nav-sub:hover { background: var(--twui-hover); color: var(--twui-fg); }
.twui-nav-sub[aria-current="page"] { background: var(--twui-fill); color: var(--twui-fg); font-weight: 500; }
.twui-nav-sub[aria-current="page"]::before { content: ''; position: absolute; left: 0; top: 7px; bottom: 7px; width: 2px; border-radius: 1px; background: var(--twui-brand); }
.twui-nav-note { display: flex; align-items: center; gap: 8px; min-height: 28px; padding: 0 10px; font-size: 12px; color: var(--twui-fg-muted); }
.twui-nav-note > .twui-nav-label { flex: 1; }
.twui-nav-team { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 0; }
.twui-nav-team-text { display: grid; min-width: 0; flex: 1; line-height: 1.3; }
.twui-nav-team-text > small { font-size: 12px; color: var(--twui-fg-muted); padding-inline: 2px; }
.twui-nav-team-text > strong { padding-inline: 2px; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-nav-team-switch { height: 100%; padding: 0; }
.twui-nav-team-switch > .twui-select { width: 100%; height: 100%; min-width: 0; }
.twui-nav-team .twui-select-trigger { height: 100%; min-height: 68px; padding: 16px 56px 16px 22px; gap: 10px; border: 0; border-radius: 0; background: transparent; font-size: 14px; font-weight: 600; }
.twui-nav-team .twui-select-trigger > .twui-nav-team-text { white-space: normal; }
.twui-nav-team .twui-select-trigger > svg { flex: none; opacity: 0; transition: opacity .15s; }
.twui-nav-team-header:hover .twui-select-trigger > svg, .twui-nav-team-header:focus-within .twui-select-trigger > svg, .twui-nav-team .twui-select-trigger[aria-expanded="true"] > svg { opacity: 1; }
.twui-nav-team-text > small { font-weight: 400; }
.twui-nav-team .twui-select-trigger:hover:not(:disabled), .twui-nav-team .twui-select-trigger[aria-expanded="true"] { background: var(--twui-hover); }
.twui-nav-team-mark { display: inline-flex; flex: none; padding: 0; border: 0; border-radius: var(--twui-radius-md); background: transparent; }
.twui-tile-media > img { display: block; width: 100%; height: 100%; object-fit: contain; }
/* A mark drawn for a light page (a connector's brand) sits on the light plate provider marks use, in both themes. */
.twui-tile-media > img.twui-plated { box-sizing: border-box; padding: 22%; background: var(--twui-mark-plate, #f4f4f5); border-radius: inherit; }
.twui-shell-main { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--twui-surface); }
.twui-shell-header { flex: none; display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 28px; border-bottom: 0.5px solid var(--twui-border); }
.twui-shell-heading { display: flex; align-items: baseline; gap: 12px; min-width: 0; }
.twui-shell-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; white-space: nowrap; }
.twui-shell-meta { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--twui-fg-muted); }
.twui-shell-actions { align-self: center; margin-left: auto; flex-wrap: nowrap; }
.twui-shell-body { flex: 1; min-height: 0; overflow-y: auto; }
/* No header: the page's own columns run from the top of the panel to its foot (100cqh is the body's height). */
.twui-shell[data-bare] .twui-shell-body { container: twui-shell-body / size; }
.twui-shell[data-bare] .twui-shell-content { padding: 0; gap: 0; }
.twui-shell-content { display: grid; gap: 20px; align-content: start; padding: 24px 28px 32px; }
.twui-shell-content > * { min-width: 0; }
.twui-columns { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 28px; align-items: start; }
.twui-columns > * { display: grid; gap: 24px; align-content: start; min-width: 0; }
.twui-readable { max-width: 820px; }
.twui-shell-hint { display: grid; gap: 12px; max-width: 560px; }
.twui-kbd { display: inline-block; padding: 0 6px; border: 1px solid var(--twui-border-strong); border-bottom-width: 2px; border-radius: 4px; font-family: var(--twui-mono); font-size: 12px; line-height: 18px; }
@container (max-width: 1080px) {
  .twui-columns { grid-template-columns: minmax(0, 1fr); }
}
/* Team identity and its independent controls share one full-width surface. */
.twui-nav-team-header { position: relative; flex: none; width: 100%; height: 68px; }
.twui-nav-team-header[data-switchable]:hover, .twui-nav-team-header[data-switchable]:focus-within { background: var(--twui-hover); }
.twui-nav-team-single { width: 100%; height: 100%; min-height: 68px; padding: 16px 56px 16px 22px; border: 0; border-radius: 0; background: transparent; color: var(--twui-fg); font: inherit; text-align: left; }
.twui-nav-collapse { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg-muted); cursor: pointer; }
.twui-nav-collapse:hover { background: var(--twui-bg); color: var(--twui-fg); box-shadow: 0 0 0 1px var(--twui-border), 0 1px 3px #0001; }
.twui-nav-expand { display: none; place-items: center; width: 100%; height: 100%; border: 0; border-radius: 0; background: transparent; color: var(--twui-fg); cursor: pointer; }
.twui-nav-expand-icon { display: none; }
.twui-nav-expand:hover .twui-nav-expand-mark, .twui-nav-expand:focus-visible .twui-nav-expand-mark { display: none; }
.twui-nav-expand:hover .twui-nav-expand-icon, .twui-nav-expand:focus-visible .twui-nav-expand-icon { display: inline-flex; }
.twui :is(.twui-nav-profile, .twui-nav-expand, .twui-nav-team-single, .twui-nav-collapse) { outline-offset: -2px; }
@media (hover: none) { .twui-nav-team .twui-select-trigger > svg { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .twui-shell-nav, .twui-nav-team .twui-select-trigger > svg { transition: none; } }
.twui-shell[data-nav-collapsed="true"] .twui-shell-nav { width: 60px; align-items: stretch; }
.twui-shell[data-nav-collapsed="true"] .twui-shell-nav-head { padding: 0 0 12px; }
.twui-shell[data-nav-collapsed="true"] .twui-shell-nav-list { padding-inline: 8px; overflow-x: hidden; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-account { width: 100%; flex-direction: column; padding: 8px 0; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-profile { width: 100%; min-height: 40px; flex: none; justify-content: center; padding: 5px; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-settings { position: relative; right: auto; top: auto; transform: none; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-settings .twui-tooltip-anchor { display: inline-flex; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-item { width: 44px; height: 40px; min-height: 40px; padding: 0; justify-content: center; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-item-action { display: none; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-item-with-action { width: 44px; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-item-with-action > .twui-tooltip-anchor:first-child { flex: none; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-label, .twui-shell[data-nav-collapsed="true"] .twui-nav-team-text, .twui-shell[data-nav-collapsed="true"] .twui-nav-profile-text { display: none; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-children, .twui-shell[data-nav-collapsed="true"] .twui-nav-sub, .twui-shell[data-nav-collapsed="true"] .twui-nav-team, .twui-shell[data-nav-collapsed="true"] .twui-nav-collapse { display: none; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-expand { display: grid; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-note { flex-direction: column; justify-content: center; gap: 4px; padding: 0; }
.twui-shell[data-nav-collapsed="true"] .twui-nav-count { position: absolute; top: 8px; right: 8px; padding: 0; }
.twui-shell[data-nav-collapsed="true"] [data-wide-only] { display: none; }
@container (max-width: 720px) {
.twui-shell:not([data-nav-collapsed="false"]) .twui-shell-nav { width: 60px; align-items: stretch; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-shell-nav-head { padding: 0 0 12px; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-shell-nav-list { padding-inline: 8px; overflow-x: hidden; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-account { width: 100%; flex-direction: column; padding: 8px 0; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-profile { width: 100%; min-height: 40px; flex: none; justify-content: center; padding: 5px; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-settings { position: relative; right: auto; top: auto; transform: none; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-settings .twui-tooltip-anchor { display: inline-flex; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-item { width: 44px; height: 40px; min-height: 40px; padding: 0; justify-content: center; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-item-action { display: none; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-item-with-action { width: 44px; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-item-with-action > .twui-tooltip-anchor:first-child { flex: none; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-label, .twui-shell:not([data-nav-collapsed="false"]) .twui-nav-team-text, .twui-shell:not([data-nav-collapsed="false"]) .twui-nav-profile-text { display: none; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-children, .twui-shell:not([data-nav-collapsed="false"]) .twui-nav-sub, .twui-shell:not([data-nav-collapsed="false"]) .twui-nav-team, .twui-shell:not([data-nav-collapsed="false"]) .twui-nav-collapse { display: none; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-expand { display: grid; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-note { flex-direction: column; justify-content: center; gap: 4px; padding: 0; }
.twui-shell:not([data-nav-collapsed="false"]) .twui-nav-count { position: absolute; top: 8px; right: 8px; padding: 0; }
.twui-shell:not([data-nav-collapsed="false"]) [data-wide-only] { display: none; }
.twui-shell-header { padding-inline: 16px; }
.twui-shell-content { padding: 16px; }
}

/* A settings page inside DSH's own settings window: its tabs over grouped rows. */
.twui-settings { display: grid; gap: 16px; align-content: start; background: transparent; container-type: inline-size; }
.twui-settings .twui-page-title { font-size: 16px; line-height: 24px; font-weight: 500; letter-spacing: 0; }
.twui-settings .twui-account { max-width: none; }

/* Custom selects: the popup stays in the theme root and flips near the viewport edge. */
.twui-select { position: relative; min-width: 0; max-width: 100%; }
.twui-select-trigger { box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 34px; padding: 0 12px; border: 0.5px solid var(--twui-control-stroke); border-radius: var(--twui-radius-md); font: inherit; font-size: 13px; line-height: 1.5; text-align: start; color: var(--twui-fg); background: var(--twui-selector-fill); cursor: pointer; }
.twui-select-trigger > svg { color: var(--twui-fg-subtle); }
.twui .twui-select-trigger:focus-visible { outline: none; border-color: var(--twui-accent); }
.twui-select-trigger > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (hover: hover) { .twui-select-trigger:hover:not(:disabled) { background: var(--twui-hover); } }
.twui-select-trigger[aria-expanded="true"] { background: var(--twui-hover); }
.twui-select-trigger:disabled { color: var(--twui-fg-subtle); cursor: default; }
.twui-select[data-split] { display: inline-flex; align-items: stretch; border: 0.5px solid transparent; border-radius: var(--twui-radius-md); background: transparent; }
.twui-select[data-split]:hover, .twui-select[data-split]:focus-within { border-color: var(--twui-control-stroke); background: var(--twui-selector-fill); }
.twui-select-primary { display: flex; align-items: center; min-width: 0; min-height: 33px; padding: 0 12px; border: 0; border-radius: calc(var(--twui-radius-md) - 0.5px) 0 0 calc(var(--twui-radius-md) - 0.5px); background: transparent; color: var(--twui-fg); font: inherit; font-size: 13px; cursor: pointer; }
.twui .twui-select-primary:focus-visible { outline: none; }
.twui-select-primary > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (hover: hover) { .twui-select-primary:hover:not(:disabled) { background: var(--twui-hover); } }
.twui-select-primary:disabled { color: var(--twui-fg-subtle); cursor: default; }
.twui-select[data-split] > .twui-select-trigger { width: 34px; flex: none; justify-content: center; padding: 0; min-height: 33px; border: 0; border-left: 0.5px solid transparent; border-radius: 0 calc(var(--twui-radius-md) - 0.5px) calc(var(--twui-radius-md) - 0.5px) 0; background: transparent; }
.twui-select[data-split]:hover > .twui-select-trigger, .twui-select[data-split]:focus-within > .twui-select-trigger { border-left-color: var(--twui-control-stroke); }
.twui-select[data-split] > .twui-select-trigger[aria-expanded="true"] { background: var(--twui-hover); }
@media (hover: hover) { .twui-select[data-split] > .twui-select-trigger:hover:not(:disabled) { background: var(--twui-hover); } }
/* DSH's dropdown card: the translucent menu fill, its blur and its prominent elevation, rows of 34px. */
.twui-select-menu { position: absolute; z-index: 30; top: calc(100% + 4px); left: 0; box-sizing: border-box; min-width: 100%; width: max-content; max-width: min(360px, 80cqw); max-height: min(288px, 45vh); overflow-y: auto; padding: 4px; border: 0; border-radius: var(--twui-radius-lg); background: var(--dsw-specific-menu, var(--twui-surface)); -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, none); backdrop-filter: var(--dsw-menu-backdrop-filter, none); --dsw-elevation-stroke-color: var(--dsw-alias-border-l1, transparent); color: var(--twui-fg); box-shadow: var(--dsw-elevation-prominent, 0 0 0 0.5px var(--twui-border), 0 8px 28px color-mix(in srgb, var(--twui-fg) 15%, transparent)); }
.twui-select-menu[data-side="top"] { top: auto; bottom: calc(100% + 4px); }
/* The active option carries listbox focus, not a second ring around the popup. */
.twui .twui-select-menu:focus-visible { outline: none; }
.twui-select-option { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 34px; box-sizing: border-box; padding: 6px 8px; border-radius: var(--twui-radius-md); font-size: 13px; line-height: 20px; cursor: pointer; overflow-wrap: anywhere; }
.twui-select-option > span { display: grid; gap: 2px; }
.twui-select-option small { font-size: 12px; color: var(--twui-fg-subtle); }
.twui-select-option[data-active] { background: var(--twui-hover); }
.twui-select-option > svg { flex: none; color: var(--twui-fg); }
.twui-select-menu { animation: twui-fade-in .12s ease-out; }
@media (prefers-reduced-motion: reduce) { .twui-select-menu { animation: none; } }
.twui-select-option[aria-disabled="true"] { opacity: .4; cursor: not-allowed; }

/* Screen composition */
.twui-panel-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2px 16px; min-height: 32px; padding: 2px 12px; border-top: 0.5px solid var(--twui-border); background: var(--twui-surface); color: var(--twui-fg-muted); font-size: 11px; }
.twui-shell-footer { flex: none; }
.twui-footer-identity { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; min-width: 0; }
.twui-footer-name { font-weight: 500; }
.twui-footer-connection { min-width: 0; max-width: 100%; }
.twui-footer-connection > svg { flex-shrink: 0; }
.twui-footer-actions { margin-left: auto; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
.twui-footer-actions .twui-badge { background: transparent; font-size: 11px; height: 20px; padding: 0 4px; }
.twui-footer-actions .twui-btn { font-size: 11px; height: 24px; padding-inline: 6px; }
.twui-footer-actions .twui-update { border-radius: 99px; font-variant-numeric: tabular-nums; gap: 5px; }
.twui-footer-actions .twui-update:is([data-state="available"],[data-state="restart"],[data-state="applied"]) { background: var(--twui-brand); color: var(--twui-brand-fg); padding-inline: 10px; font-weight: 600; }
.twui-footer-actions .twui-update[data-state="available"]:hover { background: var(--twui-link); }
.twui-update-body { display: grid; gap: 14px; font-size: 13px; line-height: 1.6; }
.twui-update-body a { justify-self: start; display: inline-flex; gap: 5px; align-items: center; }
.twui-update-versions { display: flex; gap: 12px; align-items: center; padding: 14px; background: var(--twui-card-fill); border-radius: var(--twui-radius-md); color: var(--twui-fg-muted); font-size: 12px; }
.twui-update-versions div { flex: 1; min-width: 0; text-align: center; overflow-wrap: anywhere; }
.twui-update-versions strong { display: block; color: var(--twui-fg); font-size: 16px; font-variant-numeric: tabular-nums; }
.twui-update-versions svg + div strong { color: var(--twui-link); }
.twui-update-track { height: 4px; border-radius: 4px; background: var(--twui-skeleton); overflow: hidden; }
.twui-update-track::before { content: ''; display: block; height: 100%; width: 40%; background: var(--twui-link); border-radius: inherit; }
@media (prefers-reduced-motion: no-preference) { .twui-update-track::before { animation: twui-update-slide 1.1s ease-in-out infinite alternate; } }
@keyframes twui-update-slide { to { transform: translateX(150%); } }
.twui-footer-service { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-footer-service svg { margin-inline-end: 6px; vertical-align: middle; }
.twui-nav-team-signal { display: inline-block; margin-left: 6px; vertical-align: 2px; }
.twui-page-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; letter-spacing: 0; }
.twui-team-name > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-resource-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; justify-content: space-between; }
.twui-resource-toolbar .twui-tabs { flex: 1 1 auto; }
.twui-resource-toolbar .twui-segmented { flex: 0 1 auto; }
/* Artifacts: the console's list/grid browser, first-run guide and full-height reading stage. */
.twui-artifacts { gap: 16px; }
.twui-artifact-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 12px 24px; }
.twui-artifact-list-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 12px; }
.twui-artifact-list-actions > .twui-input { width: 240px; height: 36px; }
.twui-header-search { width: 220px; max-width: 30cqw; height: 32px; }
.twui-artifact-tabs { display: flex; align-items: flex-end; gap: 12px; border-bottom: 0.5px solid var(--twui-border); }
.twui-artifact-tabs > .twui-tabs { flex: 1; min-width: 0; gap: 24px; border-bottom: 0; }
.twui-artifact-layout { display: flex; flex: none; gap: 2px; width: max-content; padding: 2px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-md); }
.twui-artifact-layout .twui-btn { width: 26px; height: 26px; min-height: 26px; padding: 0; color: var(--twui-fg-muted); }
.twui-artifact-layout .twui-btn[aria-checked="true"] { background: var(--twui-fill); color: var(--twui-fg); }
.twui-artifact-list, .twui-artifact-grid { margin: 0; padding: 0; list-style: none; transition: opacity .15s; }
.twui-artifact-list[data-stale], .twui-artifact-grid[data-stale] { opacity: .5; }
.twui-artifact-list { display: flex; flex-direction: column; }
.twui-artifact-list > li { border-bottom: 0.5px solid var(--twui-border); }
.twui-artifact-list > li:last-child { border-bottom: 0; }
.twui-artifact-row { display: flex; align-items: center; gap: 16px; width: 100%; padding: 12px 8px; border: 0; border-radius: var(--twui-radius-md); background: transparent; color: var(--twui-fg); font: inherit; text-align: start; cursor: pointer; }
.twui-artifact-row:hover { background: var(--twui-hover); }
.twui-artifact-row > .twui-tile { width: 40px; height: 40px; flex: none; }
.twui-artifact-row-main, .twui-artifact-card-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 5px; }
.twui-artifact-row-title { overflow: hidden; color: var(--twui-fg); font-size: 14px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.twui-artifact-row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; color: var(--twui-fg-muted); font-size: 12px; line-height: 18px; }
.twui-artifact-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px; }
.twui-artifact-grid > li { min-width: 0; }
.twui-artifact-card { display: flex; width: 100%; min-width: 0; flex-direction: column; gap: 8px; padding: 0; border: 0; border-radius: var(--twui-radius-lg); background: transparent; color: var(--twui-fg); font: inherit; text-align: start; cursor: pointer; }
.twui-artifact-card-copy { padding: 0 2px; }
.twui-artifact-updated { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.twui-artifact-time { flex-shrink: 0; margin-inline-start: auto; color: var(--twui-fg-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.twui-home-table { margin: 0; padding: 0; overflow: hidden; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); list-style: none; }
.twui-home-table > li + li { border-top: 0.5px solid var(--twui-border); }
.twui-home-table .twui-artifact-row { gap: 12px; padding: 10px 14px; border-radius: 0; }
.twui-home-table .twui-artifact-row:not(button) { cursor: default; }
.twui-home-table .twui-artifact-row > .twui-tile { width: 24px; height: 24px; border: 0; background: transparent; }
.twui-home-table .twui-artifact-row > .twui-tile svg { width: 18px; height: 18px; }
.twui-home-table .twui-artifact-row:disabled { cursor: default; opacity: 0.6; }
.twui-home-model-start { display: inline-flex; flex-shrink: 0; align-items: center; gap: 6px; padding: 5px 10px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-md); color: var(--twui-brand); font-size: 12px; font-weight: 500; }
.twui-home-presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
.twui-home-preset { display: flex; min-width: 0; min-height: 176px; flex-direction: column; gap: 12px; padding: 16px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: var(--twui-card-fill); color: var(--twui-fg); font: inherit; text-align: start; cursor: pointer; }
.twui-home-preset:hover:not(:disabled) { background: var(--twui-hover); }
.twui-home-preset:focus-visible { outline: 2px solid var(--twui-focus); outline-offset: 2px; }
.twui-home-preset:disabled { cursor: default; opacity: 0.65; }
.twui-home-preset-head { display: flex; align-items: center; gap: 12px; min-width: 0; }
.twui-home-preset-avatar, .twui-home-preset-avatar > svg { display: block; width: 36px; height: 36px; flex: none; }
.twui-home-preset-title { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 14px; font-weight: 500; overflow-wrap: anywhere; }
.twui-home-preset-desc { display: -webkit-box; overflow: hidden; color: var(--twui-fg-muted); font-size: 13px; line-height: 20px; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.twui-home-preset-problem { color: var(--twui-warning-label); font-size: 12px; line-height: 18px; }
.twui-home-preset-action { display: flex; align-items: center; gap: 6px; margin-top: auto; color: var(--twui-brand); font-size: 13px; }
.twui-artifact-card:hover .twui-artifact-row-title { text-decoration: underline; }
.twui-artifact-preview { position: relative; display: block; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: var(--twui-surface-muted); transition: border-color .15s, box-shadow .15s; }
.twui-artifact-card:hover .twui-artifact-preview { border-color: var(--twui-border-strong); box-shadow: var(--dsw-elevation-prominent, 0 6px 20px color-mix(in srgb, var(--twui-fg) 8%, transparent)); }
.twui-artifact-preview-frame { position: absolute; top: 0; left: 0; max-width: none; border: 0; background: #fff; pointer-events: none; transform-origin: top left; }
.twui-artifact-preview-empty { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; color: var(--twui-fg-muted); }
.twui-artifact-more { display: flex; justify-content: center; }
.twui-badge > svg { flex: none; }

/* First run: a guide and a local sample, not an empty dead end. */
.twui-artifact-first { display: grid; gap: 24px; padding: 8px 0 32px; }
.twui-artifact-first-head { display: grid; gap: 8px; max-width: 760px; }
.twui-artifact-first-head h2 { margin: 0; font-size: 20px; line-height: 28px; }
.twui-artifact-first-head p { margin: 0; color: var(--twui-fg-muted); line-height: 22px; }
.twui-artifact-first-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.twui-artifact-first-steps > li { display: grid; gap: 4px; padding: 16px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); }
.twui-artifact-first-steps span { color: var(--twui-fg-muted); font-size: 12px; }
.twui-artifact-first-steps strong { font-size: 14px; font-weight: 500; }
.twui-artifact-first-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px; align-items: start; }
.twui-artifact-first-columns > section { display: grid; min-width: 0; gap: 12px; align-content: start; }
.twui-artifact-first-columns h3 { margin: 0; font-size: 14px; font-weight: 500; }
.twui-artifact-prompts { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.twui-artifact-prompts > li { display: flex; align-items: center; gap: 12px; padding: 10px 8px 10px 14px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); font-size: 13px; line-height: 20px; }
.twui-artifact-prompts > li > span { flex: 1; }
.twui-artifact-sample-preview { position: relative; display: block; width: 100%; overflow: hidden; padding: 0; border: 1px dashed var(--twui-border-strong); border-radius: var(--twui-radius-lg); background: #fff; cursor: pointer; }
.twui-artifact-sample-preview > iframe { position: absolute; top: 0; left: 0; border: 0; pointer-events: none; transform-origin: top left; }
.twui-artifact-sample-preview > span { position: absolute; top: 8px; right: 8px; padding: 2px 8px; border-radius: 999px; background: #18181b; color: #fff; font-size: 12px; }
.twui-artifact-sample-preview:hover { border-color: var(--twui-accent); }

/* One artifact: a single toolbar, an edge-to-edge stage and a collapsible rail. */
.twui-artifact-page { display: flex; height: 100cqh; min-height: 480px; flex-direction: column; background: var(--twui-surface); }
.twui-artifact-page-message { display: grid; height: auto; min-height: 100cqh; align-content: start; gap: 16px; padding: 24px; }
.twui-artifact-page-message > .twui-btn { justify-self: start; }
.twui-artifact-header { display: flex; flex: none; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 8px 12px; border-bottom: 0.5px solid var(--twui-border); }
.twui-artifact-heading, .twui-artifact-actions, .twui-artifact-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.twui-artifact-heading { flex: 1 1 320px; }
.twui-artifact-actions { justify-content: flex-end; }
.twui-artifact-divider { width: 1px; height: 20px; flex: none; background: var(--twui-border); }
.twui-artifact-title { min-width: 0; flex: 0 1 auto; margin: 0; overflow: hidden; color: var(--twui-fg); font-size: 16px; font-weight: 600; line-height: 24px; text-overflow: ellipsis; white-space: nowrap; }
.twui-artifact-title > button { max-width: 100%; padding: 2px 4px; border: 0; border-radius: var(--twui-radius-sm); background: none; color: inherit; font: inherit; text-align: start; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: text; }
.twui-artifact-title > button:hover { background: var(--twui-hover); }
.twui-artifact-title > .twui-input { width: min(28rem, 70cqw); height: 32px; }
.twui-artifact-current-version { flex: none; font-size: 12px; white-space: nowrap; }
.twui-artifact-workspace { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1; min-height: 0; overflow: hidden; }
.twui-artifact-workspace[data-rail] { grid-template-columns: minmax(0, 1fr) 340px; }
.twui-artifact-stage { display: flex; min-width: 0; min-height: 0; flex-direction: column; gap: 12px; }
.twui-artifact-stage[data-compare] { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 12px; overflow: auto; background: var(--twui-surface-muted); }
.twui-artifact-compare-pane { display: flex; min-width: 0; min-height: 0; flex-direction: column; gap: 8px; }
.twui-artifact-compare-pane > .twui-input { align-self: flex-start; width: auto; min-width: 130px; height: 32px; }
.twui-artifact-frame { display: block; width: 100%; height: 100%; min-height: 320px; flex: 1; border: 0; border-radius: 0; background: #fff; }
.twui-artifact-stage[data-compare] .twui-artifact-frame { border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); }
.twui-artifact-stage-loading { display: grid; flex: 1; align-items: start; padding: 24px; }
.twui-artifact-stage-message { margin: 0; padding: 24px; }
.twui-artifact-rail { display: flex; min-width: 0; min-height: 0; flex-direction: column; gap: 24px; overflow-y: auto; padding: 20px; border-left: 0.5px solid var(--twui-border); background: var(--twui-surface); color: var(--twui-fg); font-size: 13px; line-height: 20px; }
.twui-artifact-rail > section { display: grid; flex: none; gap: 8px; align-content: start; }
.twui-artifact-rail h3 { margin: 0; font-size: 12px; font-weight: 500; color: var(--twui-fg-subtle); }
.twui-artifact-rail p { margin: 0; overflow-wrap: anywhere; }
.twui-artifact-section-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.twui-artifact-note { margin: 0; padding: 10px 12px; border-radius: var(--twui-radius-md); background: var(--twui-surface-muted); overflow-wrap: anywhere; }
.twui-artifact-session-link { justify-self: start; margin-top: 2px; font-size: 13px; }
.twui-artifact-versions { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
.twui-artifact-versions > li { display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 10px; }
.twui-artifact-timeline { display: flex; height: 100%; box-sizing: border-box; flex-direction: column; align-items: center; padding-top: 7px; }
.twui-artifact-timeline::after { content: ""; width: 1px; flex: 1; margin-top: 4px; background: var(--twui-border); }
.twui-artifact-versions > li:last-child .twui-artifact-timeline::after { background: transparent; }
.twui-artifact-versions .twui-artifact-dot { width: 10px; height: 10px; flex: none; border: 2px solid var(--twui-border-strong); border-radius: 50%; background: var(--twui-bg); }
.twui-artifact-versions [aria-current="true"] .twui-artifact-dot { border-color: var(--twui-brand); background: var(--twui-brand); }
.twui-artifact-versions button.twui-artifact-version { display: grid; width: 100%; gap: 2px; padding: 2px 0 6px; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.twui-artifact-versions button.twui-artifact-version:hover { color: var(--twui-brand); }
.twui-artifact-version-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; }
.twui-artifact-version-line > .twui-subtle { font-size: 12px; overflow-wrap: anywhere; }
.twui-artifact-delete-row { margin-top: auto; padding-top: 16px; }
.twui-artifact-delete { color: var(--twui-danger); }
@container twui-shell-body (max-width: 1000px) {
  .twui-artifact-page { height: auto; min-height: 100cqh; }
  .twui-artifact-workspace, .twui-artifact-workspace[data-rail] { grid-template-columns: minmax(0, 1fr); overflow: visible; }
  .twui-artifact-stage { height: 70vh; min-height: 420px; }
  .twui-artifact-stage[data-compare] { height: auto; min-height: 70vh; grid-template-columns: minmax(0, 1fr); }
  .twui-artifact-compare-pane { min-height: 60vh; }
  .twui-artifact-rail { overflow: visible; border-top: 0.5px solid var(--twui-border); border-left: 0; }
}
@container (max-width: 720px) {
  .twui-artifact-list-head, .twui-artifact-list-actions { align-items: stretch; flex-direction: column; }
  .twui-artifact-list-actions > .twui-input { width: 100%; }
  .twui-artifact-list-actions > .twui-btn { align-self: flex-end; }
  .twui-artifact-tabs { align-items: flex-end; gap: 6px; }
  .twui-artifact-tabs > .twui-tabs { gap: 16px; }
  .twui-artifact-first-steps, .twui-artifact-first-columns { grid-template-columns: minmax(0, 1fr); }
  .twui-artifact-grid { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }
  .twui-artifact-header { align-items: flex-start; }
  .twui-artifact-actions { justify-content: flex-start; }
  .twui-artifact-current-version { flex-basis: 100%; }
}
.twui-artifact-pick { display: grid; gap: 6px; margin: 0; padding: 0; border: 0; }
.twui-artifact-pick > label { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-md); cursor: pointer; }
.twui-artifact-pick > label:has(input:checked) { border-color: var(--twui-accent); background: var(--twui-hover); }
.twui-artifact-people { display: grid; gap: 2px; max-height: 160px; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.twui-artifact-people > li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px; border-radius: var(--twui-radius-sm); }
.twui-artifact-people > li:hover { background: var(--twui-hover); }
/* Knowledge as the console lays it out: the space's tree in a column, the page beside it; the home alone. */
.twui-kb { container: twui-kb / inline-size; }
.twui-kb-grid { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; }
.twui-kb-grid:not([data-home]) { min-height: 100cqh; }
/* The home is a page as the panel's others: under its header, the shell's padding, across the width. */
.twui-kb-grid[data-home] { grid-template-columns: minmax(0, 1fr); }
.twui-kb-page { container: twui-kb-page / inline-size; min-width: 0; }
/* Beside the tree, a page has its own padding; a document runs edge to edge, its bar and cover across the column. */
.twui-kb-grid:not([data-home]) > .twui-kb-page > :not(.twui-kb-doc) { padding: 24px 28px 32px; }
.twui-kb-tree { position: sticky; top: 0; z-index: 4; box-sizing: border-box; display: grid; align-content: start; gap: 8px; height: 100cqh; overflow-y: auto; padding: 16px 12px; border-right: 0.5px solid var(--twui-border); background: var(--twui-surface); font-size: 13px; }
@container twui-kb (max-width: 640px) {
  .twui-kb-grid { grid-template-columns: minmax(0, 1fr); }
  .twui-kb-tree { position: static; height: auto; border-right: 0; border-bottom: 0.5px solid var(--twui-border); }
}
.twui-kb-space-documents ul { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.twui-kb-document-row { min-height: 64px; align-items: flex-start; gap: 10px; padding-top: 10px; padding-bottom: 10px; }
.twui-kb-document-row > .twui-kb-glyph { width: 32px; height: 32px; margin-top: 1px; font-size: 22px; }
.twui-kb-document-row > .twui-kb-glyph svg { width: 22px; height: 22px; }
.twui-kb-document-copy { display: flex; flex: 1; flex-direction: column; gap: 4px; min-width: 0; }
.twui-kb-document-title { display: flex; align-items: center; gap: 4px; min-width: 0; font-size: 14px; font-weight: 500; line-height: 22px; }
.twui-kb-document-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; color: var(--twui-fg-muted); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.twui-kb-document-meta > span + span::before { content: '·'; margin-inline-end: 8px; color: var(--twui-fg-subtle); }
.twui-kb-document-author { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.twui-kb-document-time { flex-shrink: 0; margin-inline-start: auto; padding-top: 26px; color: var(--twui-fg-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.twui-kb-tree ul { display: grid; gap: 1px; margin: 0; padding: 0; list-style: none; }
.twui-kb-tree section { display: grid; gap: 2px; }
.twui-kb-row, .twui-kb-space { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 28px; padding: 3px 8px; border: 0; border-radius: var(--twui-radius-sm); background: none; color: var(--twui-fg); font: inherit; text-align: start; cursor: pointer; }
.twui-kb-row:hover, .twui-kb-space:hover { background: var(--twui-hover); }
.twui-kb-row[aria-current="page"], .twui-kb-space[aria-current="page"] { background: var(--twui-hover); color: var(--twui-brand); font-weight: 500; }
.twui-kb-space { font-weight: 600; }
.twui-kb-glyph { display: inline-flex; flex: none; width: 16px; justify-content: center; color: var(--twui-fg-subtle); }
.twui-kb-label { min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-kb-tree-head { display: flex; align-items: flex-start; gap: 2px; padding: 0 2px; }
.twui-kb-tree-title { display: grid; gap: 2px; min-width: 0; flex: 1; }
.twui-kb-tree-title h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-kb-tree-title p { display: flex; align-items: center; gap: 4px; margin: 0; font-size: 12px; }
.twui-kb-column-button { position: relative; display: inline-grid; place-items: center; flex: none; width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--twui-radius-sm); background: none; color: var(--twui-fg-muted); cursor: pointer; }
.twui-kb-column-button:hover, .twui-kb-column-button[aria-current="page"] { background: var(--twui-hover); color: var(--twui-fg); }
.twui-kb-dot { position: absolute; top: 4px; right: 4px; width: 6px; height: 6px; border-radius: 50%; background: var(--twui-warning); }
.twui-kb-tree-bar { display: flex; align-items: center; gap: 2px; min-height: 32px; color: var(--twui-fg-muted); }
.twui-kb-tree-bar > :first-child { flex: 1; min-width: 0; }
.twui-kb-tree-bar-label { padding: 0 4px; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-kb-folder { display: flex; align-items: center; gap: 2px; border-radius: var(--twui-radius-sm); }
.twui-kb-folder > .twui-kb-row, .twui-kb-folder > .twui-kb-space { flex: 1; min-width: 0; padding-inline-start: 4px; }
.twui-kb-folder > .twui-menu-anchor { opacity: 0; }
.twui-kb-folder:hover > .twui-menu-anchor, .twui-kb-folder > .twui-menu-anchor:focus-within, .twui-kb-folder > .twui-menu-anchor:has([aria-expanded="true"]) { opacity: 1; }
.twui-kb-folder:hover { background: var(--twui-hover); }
.twui-kb-folder:hover > .twui-kb-row:hover { background: none; }
.twui-kb-attention { margin-inline-start: 4px; }
.twui-kb-glyph .teamwork-kui-glyph { display: inline-flex; background: transparent; }
.twui-menu-anchor { position: relative; display: inline-flex; flex: none; }
.twui-menu { position: absolute; top: calc(100% + 4px); right: 0; z-index: 20; display: grid; min-width: 180px; padding: 4px; border-radius: var(--twui-radius-md); background: var(--twui-card-fill); box-shadow: 0 0 0 0.5px var(--twui-border), 0 8px 24px rgba(0, 0, 0, 0.14); }
.twui-menu-heading { padding: 6px 8px; color: var(--twui-fg-subtle); font-size: 12px; }
.twui-menu > div + div:has(> .twui-menu-heading) { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--twui-border); }
.twui-menu > div > button > span { flex: 1; }
.twui-menu > div > button { width: 100%; display: flex; align-items: center; gap: 8px; padding: 6px 8px; border: 0; border-radius: var(--twui-radius-sm); background: none; color: var(--twui-fg); font: inherit; font-size: 13px; text-align: start; white-space: nowrap; cursor: pointer; }
.twui-menu > div > button:hover, .twui-menu > div > button:focus-visible { background: var(--twui-hover); outline: none; }
.twui-menu > div > button[data-danger] { color: var(--twui-danger, #c2261d); }
.twui-kb-doc { container-type: inline-size; display: grid; gap: 0; }
/* The top spans the page, as the console's: its cover is as wide as the document's column (the container), from the bar down. */
.twui-kb-top { padding: 32px 32px 16px; }
.twui-kb-doc-body { padding: 0 32px 32px; }
.twui-kb-history { display: grid; gap: 16px; padding: 32px; }
@container twui-kb-page (max-width: 720px) { .twui-kb-top, .twui-kb-doc-body, .twui-kb-history { padding-inline: 16px; } }
.twui-kb-top .kui { background: transparent; }
/* As the console's page column: its properties stand 16px under the cover. */
.twui-kb-top .teamwork-kui { display: flex; flex-direction: column; gap: 16px; }
.twui-kb-doc-head { position: sticky; top: 0; z-index: 3; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-height: 48px; box-sizing: border-box; padding: 6px 16px; border-bottom: 1px solid var(--twui-border); background: var(--twui-bg); font-size: 13px; }
.twui-kb-back { display: inline-flex; align-items: center; gap: 4px; flex: none; max-width: 160px; padding: 4px 6px; border: 0; border-radius: var(--twui-radius-sm); background: none; color: var(--twui-fg-muted); font: inherit; cursor: pointer; }
.twui-kb-back span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-kb-back:hover { background: var(--twui-hover); color: var(--twui-fg); }
.twui-kb-sep { flex: none; width: 1px; height: 18px; background: var(--twui-border); }
.twui-kb-crumb { display: flex; align-items: center; gap: 4px; min-width: 0; flex: 0 1 auto; }
.twui-kb-crumb > span { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.twui-kb-crumb strong { min-width: 0; font-weight: 600; color: var(--twui-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-kb-version { display: inline-flex; align-items: center; gap: 4px; min-width: 0; white-space: nowrap; }
.twui-kb-doc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; margin-inline-start: auto; }
/* The reading action stays near the reader's pointer instead of competing with the document's edit toolbar. */
.twui-kb-doc-ask { position: fixed; right: 28px; bottom: 28px; z-index: 4; height: 40px; padding-inline: 16px; border-radius: 20px; box-shadow: 0 4px 16px color-mix(in srgb, var(--twui-fg) 18%, transparent); }
.twui-kb-toggle { position: relative; display: inline-flex; }
.twui-kb-count { position: absolute; top: -2px; right: -2px; min-width: 16px; padding: 0 4px; border-radius: 8px; background: var(--twui-fg); color: var(--twui-bg); font-size: 10px; line-height: 16px; text-align: center; pointer-events: none; }
.twui-kb-doc-body { display: grid; gap: 24px; align-items: start; }
.twui-kb-doc-body[data-rail] { grid-template-columns: minmax(0, 1fr) 248px; }
.twui-kb-main { display: grid; gap: 16px; min-width: 0; }
.twui-kb-title { margin: 0; font-size: 30px; font-weight: 700; line-height: 36px; letter-spacing: -0.01em; color: inherit; overflow-wrap: anywhere; }
.twui-kb-title .twui-kb-title-link, .twui-kb-title .twui-kb-title-link:hover { color: inherit; }
.twui-kb-title .twui-kb-title-link { font-weight: inherit; }
.twui-kb-rail { position: sticky; top: 60px; display: grid; gap: 16px; max-height: calc(100vh - 140px); overflow-y: auto; }
.twui-kb-below { display: grid; gap: 16px; padding-top: 16px; border-top: 1px solid var(--twui-border); font-size: 13px; }
.twui-kb-below h3 { margin: 0 0 6px; font-size: 13px; font-weight: 600; color: var(--twui-fg); }
.twui-confirm .twui-kb-settings { padding: 0; border: 0; }
.twui-confirm .twui-kb-settings > h3:first-child { display: none; }
@container twui-kb-page (max-width: 720px) {
  .twui-kb-doc-body[data-rail] { grid-template-columns: minmax(0, 1fr); }
  .twui-kb-rail { position: static; max-height: none; }
  .twui-kb-outline { display: none; }
  .twui-kb-version { display: none; }
  .twui-kb-doc-ask { right: 16px; bottom: 16px; }
}
.twui-kb-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px; }
.twui-kb-head > div { min-width: 0; flex: 1 1 16rem; }
.twui-kb-head > .twui-kb-editbar-actions { flex: 0 0 auto; justify-content: flex-end; }
.twui-kb-head h2 { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; color: var(--twui-fg); overflow-wrap: anywhere; }
.twui-kb-head p { margin: 4px 0 0; }
.twui-kb-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; }
.twui-shell-header:has(.twui-kb-space-meta) { flex-wrap: wrap; }
.twui-shell-heading:has(.twui-kb-space-meta) { flex-wrap: wrap; gap: 2px 12px; }
.twui-shell-heading:has(.twui-kb-space-meta) .twui-shell-title { white-space: normal; overflow-wrap: anywhere; }
.twui-kb-space-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
.twui-kb-space-actions { justify-content: flex-end; }
.twui-kb-crumbs { font-size: 12px; }
.twui-kb-h3 { margin: 0; font-size: 13px; font-weight: 600; color: var(--twui-fg); }
.twui-kb-title-link { padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.twui-kb-title-link:hover { color: var(--twui-brand); }
.twui-kb-text { min-width: 0; font-size: 16px; line-height: 1.7; }
.twui-kb-text .kui { background: transparent; }
.twui-kb-plain { margin: 0; white-space: pre-wrap; font-family: inherit; font-size: 14px; line-height: 22px; }
.twui-kb-feed { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; font-size: 13px; line-height: 20px; }
.twui-kb-feed > li { display: grid; border-bottom: 1px solid var(--twui-border); }
.twui-kb-feed > li:last-child { border-bottom: 0; }
.twui-kb-feed > li > :is(button, div) { display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 8px; border: 0; border-radius: var(--twui-radius-md); background: none; color: inherit; font: inherit; text-align: start; }
.twui-kb-feed > li > button { cursor: pointer; }
.twui-kb-feed > li > button:hover { background: var(--twui-hover); }
.twui-kb-feed > li > button:hover strong { color: var(--twui-brand); }
.twui-kb-feed-text { display: grid; gap: 1px; min-width: 0; flex: 1; overflow-wrap: anywhere; }
/* The home as the console's: what changed, by day, beside what waits on the member and the spaces. */
.twui-kb-empty-guide { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; max-width: 560px; margin: 48px auto; padding: 24px; color: var(--twui-fg-muted); }
.twui-kb-empty-guide h2 { margin: 0; color: var(--twui-fg); font-size: 22px; line-height: 30px; }
.twui-kb-empty-guide p { margin: 0; font-size: 14px; line-height: 22px; }
.twui-kb-home { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
@container twui-kb (max-width: 720px) { .twui-kb-home { grid-template-columns: minmax(0, 1fr); } }
.twui-kb-changes > div { display: grid; gap: 4px; }
.twui-kb-day { margin: 8px 0 0; font-size: 12px; font-weight: 500; }
.twui-kb-tile { display: inline-grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: var(--twui-radius-md); background: var(--twui-surface-muted); color: var(--twui-fg-muted); overflow: hidden; }
.twui-kb-tile[data-agent] { background: color-mix(in srgb, var(--twui-brand) 14%, transparent); color: var(--twui-brand); }
.twui-kb-tile[data-person] { background: none; border-radius: 50%; }
.twui-kb-card { display: grid; gap: 8px; padding: 12px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: var(--twui-card-fill, var(--twui-surface)); font-size: 13px; line-height: 20px; }
.twui-kb-card-head { display: flex; align-items: center; gap: 2px; }
.twui-kb-card-head > h3 { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; }
.twui-kb-card-note { margin: 0; }
.twui-kb-card-list { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
.twui-kb-card-list > li > :is(button, div) { display: flex; align-items: flex-start; gap: 8px; width: 100%; padding: 6px; border: 0; border-radius: var(--twui-radius-sm); background: none; color: inherit; font: inherit; text-align: start; }
.twui-kb-card-list > li > button { cursor: pointer; }
.twui-kb-card-list > li > button:hover { background: var(--twui-hover); }
.twui-kb-card-list > li > * > svg { flex: none; margin-top: 3px; color: var(--twui-fg-subtle); }
.twui-kb-card-list > li > * > span:last-child { display: grid; gap: 1px; min-width: 0; overflow-wrap: anywhere; }
.twui-kb-card-actions { display: flex; flex-wrap: wrap; gap: 12px; }
.twui-kb-card-foot { display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px; border-top: 1px solid var(--twui-border); }
.twui-kb-dot-inline { display: inline-block; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--twui-warning); }
.twui-kb-brand { display: inline-grid; place-items: center; flex: none; width: 20px; height: 20px; margin-top: 0; border-radius: var(--twui-radius-sm); background: color-mix(in srgb, var(--twui-brand) 14%, transparent); color: var(--twui-brand); }
.twui-kb-clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.twui-kb-spaces, .twui-kb-recent { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; font-size: 13px; line-height: 20px; }
.twui-kb-spaces button { display: grid; gap: 1px; width: 100%; padding: 8px; border: 0; border-radius: var(--twui-radius-md); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.twui-kb-spaces button:hover, .twui-kb-recent button:hover { background: var(--twui-hover); }
.twui-kb-spaces-name { display: flex; align-items: center; gap: 6px; min-width: 0; }
.twui-kb-spaces-name strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-kb-reading { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.twui-kb-recent { gap: 0; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-md); overflow: hidden; }
.twui-kb-recent > li + li { border-top: 1px solid var(--twui-border); }
.twui-kb-recent button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 6px 12px; border: 0; border-radius: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.twui-kb-recent button > .twui-subtle:last-child { flex: none; font-size: 12px; }
/* A suggested change as the console's: the change, and beside it who suggested it and why. */
.twui-kb-notice { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin: 12px 0 0; padding: 8px 12px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-md); background: var(--twui-surface-muted); font-size: 13px; }
.twui-kb-notice > span { flex: 1; min-width: 0; }
.twui-kb-proposal { display: grid; grid-template-columns: minmax(0, 1fr) 240px; gap: 24px; align-items: start; }
@container twui-kb-page (max-width: 720px) { .twui-kb-proposal { grid-template-columns: minmax(0, 1fr); } }
.twui-kb-proposal-side { display: grid; gap: 16px; font-size: 13px; line-height: 20px; }
.twui-kb-proposal-side h3 { margin: 0 0 4px; font-size: 12px; font-weight: 500; color: var(--twui-fg-subtle); }
.twui-kb-proposal-side p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.twui-kb-proposer { display: flex; align-items: center; gap: 10px; }
.twui-kb-proposer > div { display: grid; min-width: 0; }
/* Editing in place: how the save stands, in the page's bar; a heading's link, a comment on words picked out. */
.twui-kb-slot { display: contents; }
.twui-kb-savestate { display: inline-flex; align-items: center; gap: 6px; margin-inline-end: 4px; font-size: 12px; }
.twui-kb-savestate .twui-kbd { margin-inline-start: 6px; }
.twui-kb-anchor { position: fixed; z-index: 4; display: inline-grid; place-items: center; width: 22px; height: 22px; padding: 0; transform: translate(-130%, -50%); border: 0; border-radius: var(--twui-radius-sm); background: var(--twui-bg); color: var(--twui-fg-subtle); cursor: pointer; }
.twui-kb-anchor:hover { background: var(--twui-hover); color: var(--twui-fg); }
.twui-kb-quote { position: fixed; z-index: 40; transform: translateX(-50%); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16); }
.twui-kb-links { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
.twui-kb-links button, .twui-kb-links a { padding: 0; border: 0; background: none; color: var(--twui-accent); font: inherit; text-align: start; cursor: pointer; text-decoration: none; }
.twui-kb-links button:hover, .twui-kb-links a:hover { text-decoration: underline; }
.twui-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.twui-kb-editbar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 0; background: var(--twui-bg); border-bottom: 1px solid var(--twui-border); font-size: 12px; }
.twui-kb-editbar-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-inline-start: auto; }
.twui-kb-conflict { display: grid; gap: 8px; padding: 10px 12px; border: 1px solid var(--twui-warning); border-radius: var(--twui-radius-md); background: var(--twui-surface-muted); font-size: 13px; }
.twui-kb-conflict p { display: flex; gap: 6px; align-items: flex-start; margin: 0; }
.twui-kb-conflict .twui-kb-editbar-actions { margin-inline-start: 0; }
.twui-kb-text[data-editing] { min-height: 240px; }
.twui-kb-propose { display: flex; gap: 8px; align-items: center; }
.twui-kb-propose > :first-child { flex: 1; }
.twui-kb-comments { display: grid; gap: 8px; }
.twui-kb-comments h3 { display: flex; gap: 6px; align-items: baseline; }
.twui-kb-thread { display: grid; gap: 6px; padding: 8px 10px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-md); font-size: 13px; cursor: pointer; }
.twui-kb-thread[data-active], .twui-kb-thread[data-new] { border-color: var(--twui-accent); cursor: default; }
.twui-kb-thread blockquote { margin: 0; padding-inline-start: 8px; border-inline-start: 2px solid var(--twui-warning); color: var(--twui-fg-subtle); overflow-wrap: anywhere; }
.twui-kb-thread textarea { width: 100%; resize: vertical; font: inherit; }
.twui-kb-comment { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 6px; align-items: start; }
.twui-kb-comment p { grid-column: 1; margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.twui-kb-comment > button { grid-column: 2; grid-row: 1 / span 2; }
.twui-kb-reply { display: flex; gap: 6px; align-items: center; }
.twui-kb-reply > :first-child { flex: 1; }
.twui-kb-create-space-input { height: 36px; font-size: 14px; }
.twui-kb-field { display: grid; gap: 4px; font-size: 13px; }
.twui-kb-folders { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; font-size: 13px; }
.twui-kb-folders li { display: flex; align-items: center; gap: 6px; }
.twui-kb-settings { width: 100%; max-width: 42rem; }
.twui-kb-settings-page > .twui-kb-head { max-width: 42rem; }
fieldset.twui-kb-field { min-width: 0; margin: 0; padding: 0; border: 0; }
.twui-field-label { display: block; padding: 0; color: var(--twui-fg); font-size: 13px; font-weight: 500; }
.twui-kb-choice-list { display: grid; gap: 8px; margin-top: 8px; }
.twui-kb-choice-list > button { display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 12px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: transparent; color: var(--twui-fg); font: inherit; text-align: start; cursor: pointer; }
.twui-kb-choice-list > button:hover { background: var(--twui-hover); }
.twui-kb-choice-list > button[data-active] { border-color: var(--twui-accent); background: var(--twui-fill); }
.twui-kb-choice-list > button > span { display: grid; flex: 1; gap: 2px; }
.twui-kb-choice-list strong { font-size: 13px; font-weight: 500; }
.twui-kb-choice-list small { color: var(--twui-fg-muted); font-size: 12px; line-height: 18px; }
.twui-kb-member-picker { display: grid; gap: 8px; padding: 12px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-lg); }
.twui-kb-member-options, .twui-kb-member-selected { margin: 0; padding: 0; list-style: none; }
.twui-kb-member-options { max-height: 160px; overflow-y: auto; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-md); }
.twui-kb-member-options button { width: 100%; padding: 8px 12px; border: 0; background: transparent; color: var(--twui-fg); font: inherit; font-size: 13px; text-align: start; cursor: pointer; }
.twui-kb-member-options button:hover { background: var(--twui-hover); }
.twui-kb-member-selected { display: grid; gap: 4px; }
.twui-kb-member-selected li { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 36px; padding: 4px 8px; border-radius: var(--twui-radius-md); font-size: 13px; }
.twui-kb-member-selected li:hover { background: var(--twui-hover); }
.twui-kb-settings-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-top: 16px; border-top: 1px solid var(--twui-border); }
.twui-kb-access { width: 100%; border-collapse: collapse; font-size: 13px; }
.twui-kb-access th, .twui-kb-access td { padding: 4px 6px; border-bottom: 1px solid var(--twui-border); text-align: start; }
/* A list of entries, as DSH's plugin rows: no frame, on the page ground, one
   hairline apart, the icon in a 40px hairline square. A row that opens takes
   DSH's hover fill. Standing alone, an entry stays a settings card. */
:is(.twui-list, .twui-resource-list) { display: flex; flex-direction: column; }
:is(.twui-list, .twui-resource-list) > .twui-item { border: 0; border-bottom: 0.5px solid var(--twui-border); border-radius: 0; box-shadow: none; background: transparent; }
:is(.twui-list, .twui-resource-list) > .twui-item:last-child { border-bottom: 0; }
:is(.twui-list, .twui-resource-list) .twui-item-main { padding: 12px 2px; gap: 2px 16px; align-items: center; }
:is(.twui-list, .twui-resource-list) .twui-tile { width: 40px; height: 40px; align-self: start; }
:is(.twui-list, .twui-resource-list) .twui-item-subtitle { min-width: 0; overflow-wrap: anywhere; }
:is(.twui-list, .twui-resource-list) .twui-item-tags { margin-top: 8px; }
:is(.twui-list, .twui-resource-list) .twui-item-body { border-top: 0; padding: 0 2px 12px 58px; }
:is(.twui-list, .twui-resource-list) .twui-item-main[data-no-icon] + .twui-item-body { padding-left: 2px; }
:is(.twui-list, .twui-resource-list) > .twui-item[data-clickable] { border-radius: var(--twui-radius-md); }
@media (hover: hover) { :is(.twui-list, .twui-resource-list) > .twui-item[data-clickable]:hover { border-color: var(--twui-border); background: var(--twui-hover); } }
:is(.twui-list, .twui-resource-list) .twui-item-trigger::after { border-radius: var(--twui-radius-md); }
.twui-model-modalities { display: inline-flex; align-items: center; gap: 6px; color: var(--twui-fg-muted); margin-inline-end: 4px; }
/* The one entry a screen leads with (the team assistant): a strong border, and the team's navy as a bar and on its tile. */
/* The resources list, as DSH's plugin cards: no rules between rows, a 48px hairline tile, the hover surface reaching
   8px past the content, the description in one tertiary line. */
.twui-resource-list { gap: 2px; }
.twui-resource-list > .twui-item { margin: 0 -8px; border: 0; border-radius: var(--twui-radius-xl); }
.twui-resource-list > .twui-item:last-child { border-bottom: 0; }
.twui-resource-list .twui-item-main { padding: 8px; gap: 2px 14px; }
.twui-resource-list .twui-tile:not(.twui-tile-media) { width: 48px; height: 48px; border-color: var(--dsw-alias-border-l3, var(--twui-border-strong)); border-radius: var(--twui-radius-lg, 14px); color: var(--twui-fg-muted); }
.twui-resource-list .twui-tile-media { width: 48px; height: 48px; }
.twui-resource-list .twui-item-desc { margin-top: 4px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.twui-resource-list .twui-item-body { padding: 0 8px 12px 70px; }
.twui-resource-list .twui-item-main[data-no-icon] + .twui-item-body { padding-left: 8px; }
.twui-resource-list > .twui-item[data-clickable] { border-radius: var(--twui-radius-xl); }
.twui-resource-list .twui-item-trigger::after { border-radius: var(--twui-radius-xl); }
@media (hover: hover) { .twui-resource-list > .twui-item[data-clickable]:hover { background: var(--twui-hover); } }
.twui-resource-list > .twui-item[data-clickable]:active { background: var(--dsw-alias-interactive-bg-active, var(--twui-hover)); }
.twui-archive-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; }
.twui-archive-toolbar p { margin: 0; }
.twui-archive-toolbar > .twui-input { width: min(100%, 320px); }
.twui-archive-list, .twlp .twui-archive-loop-list { border: 1px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: var(--twui-surface); }
.twui-archive-list > * + * { border-top: 1px solid var(--twui-border); }
.twui-archive-list .twui-item { margin: 0; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
.twui-archive-list .twui-item-main { padding: 16px; align-items: center; }
.twui-archive-list .twui-item-title { display: grid; gap: 5px; overflow-wrap: anywhere; }
.twui-archive-list .twui-item-actions { align-items: center; }
.twui-archive-list .twui-item-actions .twui-btn[data-variant="ghost"] { color: var(--twui-danger); }
.twui-archive-destination { display: grid; gap: 6px; margin: 0 16px 16px; padding: 12px; background: var(--twui-hover); border-radius: var(--twui-radius-md); }
.twui-archive-destination select { width: min(100%, 320px); min-height: 36px; border: 1px solid var(--twui-border); border-radius: var(--twui-radius-sm); padding-inline: 8px; background: var(--twui-surface); color: inherit; font: inherit; }
.twui-archive-destination small { color: var(--twui-fg-muted); }
.twlp .twui-archive-loop-list { padding-inline: 14px; }
@container (max-width: 560px) {
  .twui-archive-toolbar > .twui-input { width: 100%; }
  .twui-archive-list .twui-item-actions { grid-column: 1 / -1; justify-content: flex-start; }
}
/* A group of the list after the first, as DSH's plugin groups: a head, then its cards. */
.twui-resource-group { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; }
.twui-resource-group > .twui-group-head { margin-bottom: 4px; }
/* A page that opens on a group (the plugins page) starts it at the content's edge, not a section's gap below. */
.twui-resource-group:first-child { margin-top: 0; }
/* A team's entries of any kind, as compact row-shaped cards: the mark, the name with its few tags over two lines of
   description and one line of facts, then the one action that matters now and a "…" menu. Three or more to a row
   where they fit, one in a narrow panel. */
.twui-team-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px; margin-top: 4px; }
.twui-team-card { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; min-width: 0; padding: 12px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: var(--twui-card-fill); }
.twui-team-card > .twui-tile { width: 40px; height: 40px; align-self: start; }
.twui-team-card-body { display: flex; min-width: 0; flex-direction: column; gap: 2px; }
.twui-team-card-title { display: flex; align-items: center; gap: 6px; min-width: 0; }
.twui-team-card-title > .twui-item-title { display: block; flex: 0 1 auto; min-width: 4em; overflow: hidden; font-size: 14px; line-height: 20px; text-overflow: ellipsis; white-space: nowrap; }
.twui-team-card-title > .twui-badge { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.twui-team-card-desc { display: -webkit-box; margin: 0; overflow: hidden; color: var(--twui-fg-subtle); font-size: 12px; line-height: 17px; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.twui-team-card-meta { display: flex; align-items: center; gap: 4px 10px; min-width: 0; overflow: hidden; color: var(--twui-fg-subtle); font-size: 11px; line-height: 16px; white-space: nowrap; }
.twui-team-card-meta > * { flex: none; }
.twui-team-card-meta > .twui-badge { padding: 0 6px; font-size: 11px; line-height: 16px; }
.twui-team-card-meta > span:not(.twui-badge) { overflow: hidden; text-overflow: ellipsis; flex: 0 1 auto; min-width: 0; }
.twui-team-card-actions { display: flex; align-items: center; gap: 2px; }
/* A table of things on this computer (Table, TableRow): rows share the table's columns through subgrid, so names,
   identifiers, statuses and actions line up; a narrow panel stacks each row instead. */
.twui-table { display: grid; grid-template-columns: minmax(180px, 2.2fr) minmax(0, 1.5fr) minmax(0, 1.3fr) auto; container-type: inline-size; margin-top: 4px; border: 0.5px solid var(--twui-border); border-radius: var(--twui-radius-lg); background: var(--twui-card-fill); overflow: hidden; }
.twui-table-row { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; align-items: center; column-gap: 16px; padding: 8px 12px; border-top: 0.5px solid var(--twui-border); }
.twui-table-row:first-child { border-top: 0; }
.twui-table-head { padding-block: 6px; color: var(--twui-fg-subtle); font-size: 11px; font-weight: 500; line-height: 16px; }
.twui-table-name { display: flex; align-items: center; gap: 10px; min-width: 0; }
.twui-table-name > .twui-tile { width: 32px; height: 32px; flex: none; }
.twui-table-name-text { display: flex; min-width: 0; flex-direction: column; }
.twui-table-title { overflow: hidden; color: var(--twui-fg); font-size: 13px; font-weight: 500; line-height: 18px; text-overflow: ellipsis; white-space: nowrap; }
.twui-table-desc { overflow: hidden; color: var(--twui-fg-subtle); font-size: 12px; line-height: 17px; text-overflow: ellipsis; white-space: nowrap; }
.twui-table-detail { min-width: 0; overflow: hidden; color: var(--twui-fg-subtle); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.twui-table-status { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; min-width: 0; }
.twui-table-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
.twui-table-extra { grid-column: 1 / -1; padding-top: 8px; }
.twui-table-extra:empty { display: none; }
@container (max-width: 640px) {
  .twui-table-head { display: none; }
  .twui-table-row { grid-template-columns: minmax(0, 1fr) auto; row-gap: 4px; }
  .twui-table-name { grid-column: 1 / -1; }
  .twui-table-detail, .twui-table-status { grid-column: 1 / -1; padding-left: 42px; }
  .twui-table-detail:empty, .twui-table-status:empty { display: none; }
  .twui-table-actions { grid-column: 1 / -1; justify-content: flex-start; padding-left: 42px; }
}
/* What a share confirmation says of the thing shared: three lines at most, the rest on hover. */
.twui-share-summary { display: -webkit-box; margin: 0; overflow: hidden; color: var(--twui-fg-subtle); font-size: 12px; line-height: 17px; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.twui-status-line { margin: 0; font-size: 13px; line-height: 20px; color: var(--twui-fg-subtle); }
/* The knowledge on this computer, as DSH's account card: one settings card, a medium line over tertiary ones. */
.twui-knowledge-summary { display: grid; gap: 4px; }
.twui-knowledge-summary > strong { font-size: 14px; line-height: 22px; font-weight: 500; }
.twui-knowledge-summary > span, .twui-knowledge-summary > p { margin: 0; font-size: 12px; line-height: 18px; color: var(--twui-fg-subtle); }
.twui-tile.twui-tile-media { background: none; overflow: hidden; }
.twui-tile-media > svg { display: block; width: 100%; height: 100%; }
.twui-loading-identity, .twui-loading-nav-items { pointer-events: none; }
.twui-loading-identity :is(.twui-nav-collapse, .twui-nav-profile), .twui-loading-nav-items .twui-nav-item { cursor: default; }
.twui-loading-identity :is(strong, small) { display: flex; align-items: center; min-height: 1.3em; }
.twui-loading-avatar, .twui-loading-nav-icon { display: inline-flex; flex: none; }
.twui-loading-avatar > .twui-skeleton { border-radius: 50%; }
.twui-loading-settings { display: grid; place-items: center; width: 36px; height: 36px; }
.twui-loading-nav-items { display: contents; }
.twui-loading-rows { display: grid; gap: 0; min-width: 0; }
.twui-loading-row { display: flex; align-items: center; gap: 12px; min-height: 76px; padding: 12px 4px; }
.twui-loading-row + .twui-loading-row { border-top: 0.5px solid var(--twui-border); }
.twui-loading-row > :first-child { flex: none; }
.twui-loading-row > div { display: grid; gap: 10px; flex: 1; min-width: 0; }
.twui-loading-document { width: 100%; max-width: 880px; padding: 20px 0; }
.twui-loading-space { display: grid; gap: 20px; }
.twui-loading-totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
.twui-loading-chart { height: 140px; display: flex; align-items: flex-end; justify-content: space-between; gap: 6px; margin-top: 20px; }
.twui-account-page { display: grid; gap: 28px; width: 100%; max-width: 800px; }
.twui-account-page .twui-account { max-width: none; }
.twui-account-sync-server { margin-left: 6px; color: var(--twui-fg-muted); font-size: 12px; font-weight: 400; overflow-wrap: anywhere; }
.twui-account-team-list { display: grid; }
.twui-account-team-row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border: 0; border-radius: 0; background: transparent; }
.twui-account-team-row + .twui-account-team-row { border-top: 0.5px solid var(--twui-border); }
.twui-account-team-row > .twui-team-icon { transform:translateY(-2px); }
.twui-account-team-details { flex:1; min-width:0; display:grid; row-gap:0; }
.twui-account-team-path .twui-btn { min-height:18px; height:18px; padding-block:0; }
.twui-account-team-details > .twui-account-team-identity { margin-bottom:-3px; }
.twui-account-team-identity strong.twui-item-title { line-height:17px; }
.twui-account-team-path code.twui-home-local-path { line-height:16px; }
.twui-account-team-path { display:grid; grid-template-columns:minmax(0,auto) 28px; justify-content:start; align-items:center; gap:4px; }
.twui-account-team-identity { min-width: 0; display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
.twui-account-team-identity .twui-item-title { overflow-wrap: anywhere; }
.twui-account-team-row > .twui-btn, .twui-account-team-row > .twui-switch { flex: none; }
.twui-remote-scope { min-width: 0; }
.twui-remote-scope .twui-setting-rows { overflow-wrap: anywhere; }
.twui-setting-rows + .twui-remote-scope { border-top: 0.5px solid var(--twui-border); padding-top: 14px; }
.twui-account { display: grid; gap: 16px; width: 100%; max-width: 720px; }
.twui-settings-loading { display: grid; gap: 24px; }
.twui-setting-skeleton-row { display: grid; grid-template-columns: 32px minmax(0, 1fr) 60px; gap: 12px; align-items: center; }
.twui-account-identity > .twui-stack { flex: 1; min-width: 0; }
.twui-home-settings-sections { display: grid; gap: 20px; }
.twui-home-settings-sections > :not(:first-child) { padding-top: 16px; border-top: 0.5px solid var(--twui-border); }
.twui-home-team-settings .twui-detail-section-head { flex-wrap: wrap; }
.twui-home-team-settings .twui-section-desc, .twui-home-team-settings .twui-muted { font-size: 12px; }
.twui-home-team-settings .twui-setting-row { flex-wrap: wrap; }
:is(.twui-home-workspace-line, .twui-home-space-path-line) { display: grid; grid-template-columns: minmax(0, 1fr) 28px; align-items: center; gap: 10px; }
.twui-workspace-section .twui-home-workspace-line { grid-template-columns: minmax(0, 1fr) 28px auto; gap: 0 8px; }
.twui-home-workspace-line > .twui-home-space-name { grid-column: 1 / 3; }
.twui-home-workspace-line > .twui-home-local-path { grid-column: 1; grid-row: 2; }
.twui-home-workspace-line > button:not(.twui-workspace-change) { grid-column: 2; grid-row: 2; }
.twui-workspace-section .twui-workspace-change { grid-column: 3; grid-row: 1 / 3; align-self: center; padding-inline: 8px; }
.twui-directory-browser { display:grid; gap:10px; min-width:0; }
.twui-directory-location { display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:center; gap:8px; padding:8px; border:1px solid var(--twui-border); border-radius:8px; }
.twui-directory-location code { font-size:13px; color:var(--twui-fg); }
.twui-directory-entries > p { margin: 12px 8px; }
.twui-directory-entries button > svg:last-child { margin-left:auto; }
.twui-directory-entries { display:grid; max-height:45vh; overflow:auto; }
.twui-directory-entries button { justify-content:flex-start; overflow-wrap:anywhere; text-align:start; }
code.twui-home-local-path { position: relative; }
.twui-home-path-measure { position: absolute; visibility: hidden; width: max-content; }
.twui-home-local-path { min-width: 0; overflow: hidden; color: var(--twui-fg-subtle); font-family: var(--twui-mono); font-size: 11px; line-height: 20px; text-overflow: ellipsis; white-space: nowrap; }
.twui-home-space-rows { display: grid; margin: 0; padding: 0; list-style: none; }
.twui-home-space-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 12px 0; border-bottom: 0.5px solid var(--twui-border); }
.twui-home-space-details { display: grid; min-width: 0; }
.twui-home-space-row:last-child { border-bottom: 0; }
.twui-home-space-name { display: flex; align-items: baseline; min-width: 0; gap: 8px; }
.twui-home-space-name > span { min-width: 0; overflow: hidden; color: var(--twui-fg); font-size: 14px; line-height: 16px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
@container (max-width: 520px) {
  .twui-home-workspace-line { gap: 8px; }
}

.twui-page-toolbar a.twui-btn { text-decoration: none; }
.twui-account h3 { font-size: 15px; font-weight: 600; }
.twui-account-identity { display: flex; align-items: center; gap: 10px; min-height: 44px; overflow-wrap: anywhere; }
.twui-account-identity strong { font-size: 14px; font-weight: 500; }
.twui-account-identity p { margin: 0; color: var(--twui-fg-subtle); }
.twui-account-identity > :first-child { flex-shrink: 0; }
.twui-account-profile { flex-wrap: wrap; gap: 14px; padding: 8px 0; }
.twui-account-profile-copy { flex: 1; min-width: 160px; display: grid; gap: 2px; }
.twui-account-profile-copy strong { font-size: 18px; line-height: 24px; font-weight: 600; }
.twui-account-profile-copy .twui-account-handle { font-size: 12px; }
.twui-account-profile-action { flex: none; margin-left: auto; white-space: nowrap; }
.twui-sign-out { border-top: 0.5px solid var(--twui-border); padding-top: 12px; }
.twui-sign-out-actions { display: flex; justify-content: flex-end; }
.twui-sign-out-lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.twui-sign-out-list { display: grid; gap: 6px; align-content: start; }
.twui-sign-out-list h4 { margin: 0; font-size: 12px; font-weight: 600; }
.twui-sign-out-list ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; }
.twui-sign-out-list li > span { display: block; color: var(--twui-fg-muted); font-size: 12px; }
.twui-panel-content { gap: 16px; padding-top: 28px; }
@container (max-width: 680px) {
  .twui-panel-column { padding-inline: 16px; }
}
@media (pointer: coarse) {
  .twui-select-trigger, .twui-select-primary, .twui-select-option, .twui-btn { min-height: 44px; height: auto; }
  .twui-select[data-split] > .twui-select-trigger { width: 44px; }
  .twui-input { min-height: 44px; font-size: 16px; }
}
`;
