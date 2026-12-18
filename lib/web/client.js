window.__ModuleLoader__.load({ id: "@dsh-teamwork/dsh-teamwork", factory: (require) => { var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/web/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/web/host.ts
var workspaceAt = (dsh, path) => path ? dsh.workspaces.list.getSnapshot().items.find((workspace) => workspace.path === path) : void 0;
var PANEL_ID = "dsh-teamwork";
function currentSessionTracker(list) {
  let last;
  return () => {
    const open2 = Object.values(list.getSnapshot().byId).find((s) => (s.retainedBy?.mainView ?? 0) > 0);
    if (open2) last = open2.id;
    return last;
  };
}

// src/web/SidebarBrandIcon.tsx
var import_react7 = require("react");

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/root.tsx
var import_react = require("react");

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/styles.ts
var STYLE_ELEMENT_ID = "dsh-teamwork-ui-styles";
var css = String.raw`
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

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/root.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function ensureStyles(doc = document) {
  const existing = doc.getElementById(STYLE_ELEMENT_ID);
  if (existing) {
    if (existing.textContent !== css) existing.textContent = css;
    return;
  }
  const style = doc.createElement("style");
  style.id = STYLE_ELEMENT_ID;
  style.textContent = css;
  doc.head.appendChild(style);
}
function UIRoot({ className, ...props }) {
  (0, import_react.useInsertionEffect)(() => ensureStyles(), []);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ...props, className: join("twui", className) });
}
function join(...names) {
  return names.filter(Boolean).join(" ");
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/brand.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var BRAND_FLUKE = "M185.89 163.76C162.65 148.53 128.19 148.57 93.22 161.01C68.77 169.86 48.13 170.02 31.16 163.85C49.59 192.62 84.41 213.93 127.56 217.69C158.83 220.04 182.52 219.82 192.45 234.01L198.98 312.7L249.02 299.3L215.33 227.88C216.83 210.63 237.46 198.97 263.37 181.3C298.85 156.47 318.35 120.6 319.93 86.47C308.32 100.31 290.36 110.48 264.77 115.04C228.26 121.76 198.39 138.96 185.89 163.76Z";
var BRAND_SURFACE = "M-6.66 286.12L-4.69 285.14L-2.69 284.13L-0.66 283.12L1.41 282.11L3.52 281.13L5.66 280.19L7.83 279.31L10.05 278.49L12.3 277.77L14.59 277.16L16.91 276.66L19.26 276.3L21.62 276.07L24 276L26.38 276.07L28.74 276.3L31.09 276.66L33.41 277.16L35.7 277.77L37.95 278.49L40.17 279.31L42.34 280.19L44.48 281.13L46.59 282.11L48.66 283.12L50.69 284.13L52.69 285.14L54.66 286.12L56.59 287.06L58.48 287.94L60.34 288.76L62.17 289.5L63.95 290.16L65.7 290.72L67.41 291.18L69.09 291.54L70.74 291.8L72.38 291.95L74 292L75.62 291.95L77.26 291.8L78.91 291.54L80.59 291.18L82.3 290.72L84.05 290.16L85.83 289.5L87.66 288.76L89.52 287.94L91.41 287.06L93.34 286.12L95.31 285.14L97.31 284.13L99.34 283.12L101.41 282.11L103.52 281.13L105.66 280.19L107.83 279.31L110.05 278.49L112.3 277.77L114.59 277.16L116.91 276.66L119.26 276.3L121.62 276.07L124 276L126.38 276.07L128.74 276.3L131.09 276.66L133.41 277.16L135.7 277.77L137.95 278.49L140.17 279.31L142.34 280.19L144.48 281.13L146.59 282.11L148.66 283.12L150.69 284.13L152.69 285.14L154.66 286.12L156.59 287.06L158.48 287.94L160.34 288.76L162.17 289.5L163.95 290.16L165.7 290.72L167.41 291.18L169.09 291.54L170.74 291.8L172.38 291.95L174 292L175.62 291.95L177.26 291.8L178.91 291.54L180.59 291.18L182.3 290.72L184.05 290.16L185.83 289.5L187.66 288.76L189.52 287.94L191.41 287.06L193.34 286.12L195.31 285.14L197.31 284.13L199.34 283.12L201.41 282.11L203.52 281.13L205.66 280.19L207.83 279.31L210.05 278.49L212.3 277.77L214.59 277.16L216.91 276.66L219.26 276.3L221.62 276.07L224 276L226.38 276.07L228.74 276.3L231.09 276.66L233.41 277.16L235.7 277.77L237.95 278.49L240.17 279.31L242.34 280.19L244.48 281.13L246.59 282.11L248.66 283.12L250.69 284.13L252.69 285.14L254.66 286.12L256.59 287.06L258.48 287.94L260.34 288.76L262.17 289.5L263.95 290.16L265.7 290.72L267.41 291.18L269.09 291.54L270.74 291.8L272.38 291.95L274 292L275.62 291.95L277.26 291.8L278.91 291.54L280.59 291.18L282.3 290.72L284.05 290.16L285.83 289.5L287.66 288.76L289.52 287.94L291.41 287.06L293.34 286.12L295.31 285.14L297.31 284.13L299.34 283.12L301.41 282.11L303.52 281.13L305.66 280.19L307.83 279.31L310.05 278.49L312.3 277.77L314.59 277.16L316.91 276.66L319.26 276.3L321.62 276.07L324 276L326.38 276.07L328.74 276.3L331.09 276.66L333.41 277.16L335.7 277.77L337.95 278.49L340.17 279.31L342.34 280.19L344.48 281.13L346.59 282.11L348.66 283.12L350.69 284.13L352.69 285.14L354.66 286.12L356.59 287.06L358.48 287.94L360.34 288.76L362.17 289.5L363.95 290.16L365.7 290.72L367.41 291.18L369.09 291.54L370.74 291.8L372.38 291.95L374 292L375.62 291.95L377.26 291.8L378.91 291.54L380.59 291.18L382.3 290.72L384.05 290.16L385.83 289.5L387.66 288.76L389.52 287.94L391.41 287.06L393.34 286.12L395.31 285.14L397.31 284.13L399.34 283.12L401.41 282.11L406.59 292.94L404.66 293.88L402.69 294.86L400.69 295.87L398.66 296.88L396.59 297.89L394.48 298.87L392.34 299.81L390.17 300.69L387.95 301.51L385.7 302.23L383.41 302.84L381.09 303.34L378.74 303.7L376.38 303.93L374 304L371.62 303.93L369.26 303.7L366.91 303.34L364.59 302.84L362.3 302.23L360.05 301.51L357.83 300.69L355.66 299.81L353.52 298.87L351.41 297.89L349.34 296.88L347.31 295.87L345.31 294.86L343.34 293.88L341.41 292.94L339.52 292.06L337.66 291.24L335.83 290.5L334.05 289.84L332.3 289.28L330.59 288.82L328.91 288.46L327.26 288.2L325.62 288.05L324 288L322.38 288.05L320.74 288.2L319.09 288.46L317.41 288.82L315.7 289.28L313.95 289.84L312.17 290.5L310.34 291.24L308.48 292.06L306.59 292.94L304.66 293.88L302.69 294.86L300.69 295.87L298.66 296.88L296.59 297.89L294.48 298.87L292.34 299.81L290.17 300.69L287.95 301.51L285.7 302.23L283.41 302.84L281.09 303.34L278.74 303.7L276.38 303.93L274 304L271.62 303.93L269.26 303.7L266.91 303.34L264.59 302.84L262.3 302.23L260.05 301.51L257.83 300.69L255.66 299.81L253.52 298.87L251.41 297.89L249.34 296.88L247.31 295.87L245.31 294.86L243.34 293.88L241.41 292.94L239.52 292.06L237.66 291.24L235.83 290.5L234.05 289.84L232.3 289.28L230.59 288.82L228.91 288.46L227.26 288.2L225.62 288.05L224 288L222.38 288.05L220.74 288.2L219.09 288.46L217.41 288.82L215.7 289.28L213.95 289.84L212.17 290.5L210.34 291.24L208.48 292.06L206.59 292.94L204.66 293.88L202.69 294.86L200.69 295.87L198.66 296.88L196.59 297.89L194.48 298.87L192.34 299.81L190.17 300.69L187.95 301.51L185.7 302.23L183.41 302.84L181.09 303.34L178.74 303.7L176.38 303.93L174 304L171.62 303.93L169.26 303.7L166.91 303.34L164.59 302.84L162.3 302.23L160.05 301.51L157.83 300.69L155.66 299.81L153.52 298.87L151.41 297.89L149.34 296.88L147.31 295.87L145.31 294.86L143.34 293.88L141.41 292.94L139.52 292.06L137.66 291.24L135.83 290.5L134.05 289.84L132.3 289.28L130.59 288.82L128.91 288.46L127.26 288.2L125.62 288.05L124 288L122.38 288.05L120.74 288.2L119.09 288.46L117.41 288.82L115.7 289.28L113.95 289.84L112.17 290.5L110.34 291.24L108.48 292.06L106.59 292.94L104.66 293.88L102.69 294.86L100.69 295.87L98.66 296.88L96.59 297.89L94.48 298.87L92.34 299.81L90.17 300.69L87.95 301.51L85.7 302.23L83.41 302.84L81.09 303.34L78.74 303.7L76.38 303.93L74 304L71.62 303.93L69.26 303.7L66.91 303.34L64.59 302.84L62.3 302.23L60.05 301.51L57.83 300.69L55.66 299.81L53.52 298.87L51.41 297.89L49.34 296.88L47.31 295.87L45.31 294.86L43.34 293.88L41.41 292.94L39.52 292.06L37.66 291.24L35.83 290.5L34.05 289.84L32.3 289.28L30.59 288.82L28.91 288.46L27.26 288.2L25.62 288.05L24 288L22.38 288.05L20.74 288.2L19.09 288.46L17.41 288.82L15.7 289.28L13.95 289.84L12.17 290.5L10.34 291.24L8.48 292.06L6.59 292.94L4.66 293.88L2.69 294.86L0.69 295.87L-1.34 296.88Z";
var BRAND_SWELL = "M-5.18 331.11L-3.2 330.5L-1.2 329.87L0.82 329.24L2.85 328.62L4.91 328.02L6.97 327.45L9.06 326.93L11.16 326.44L13.27 326.02L15.4 325.66L17.54 325.38L19.69 325.17L21.84 325.04L24 325L26.16 325.04L28.31 325.17L30.46 325.38L32.6 325.66L34.73 326.02L36.84 326.44L38.94 326.93L41.03 327.45L43.09 328.02L45.15 328.62L47.18 329.24L49.2 329.87L51.2 330.5L53.18 331.11L55.15 331.71L57.09 332.28L59.03 332.81L60.94 333.3L62.84 333.73L64.73 334.11L66.6 334.43L68.46 334.68L70.31 334.86L72.16 334.96L74 335L75.84 334.96L77.69 334.86L79.54 334.68L81.4 334.43L83.27 334.11L85.16 333.73L87.06 333.3L88.97 332.81L90.91 332.28L92.85 331.71L94.82 331.11L96.8 330.5L98.8 329.87L100.82 329.24L102.85 328.62L104.91 328.02L106.97 327.45L109.06 326.93L111.16 326.44L113.27 326.02L115.4 325.66L117.54 325.38L119.69 325.17L121.84 325.04L124 325L126.16 325.04L128.31 325.17L130.46 325.38L132.6 325.66L134.73 326.02L136.84 326.44L138.94 326.93L141.03 327.45L143.09 328.02L145.15 328.62L147.18 329.24L149.2 329.87L151.2 330.5L153.18 331.11L155.15 331.71L157.09 332.28L159.03 332.81L160.94 333.3L162.84 333.73L164.73 334.11L166.6 334.43L168.46 334.68L170.31 334.86L172.16 334.96L174 335L175.84 334.96L177.69 334.86L179.54 334.68L181.4 334.43L183.27 334.11L185.16 333.73L187.06 333.3L188.97 332.81L190.91 332.28L192.85 331.71L194.82 331.11L196.8 330.5L198.8 329.87L200.82 329.24L202.85 328.62L204.91 328.02L206.97 327.45L209.06 326.93L211.16 326.44L213.27 326.02L215.4 325.66L217.54 325.38L219.69 325.17L221.84 325.04L224 325L226.16 325.04L228.31 325.17L230.46 325.38L232.6 325.66L234.73 326.02L236.84 326.44L238.94 326.93L241.03 327.45L243.09 328.02L245.15 328.62L247.18 329.24L249.2 329.87L251.2 330.5L253.18 331.11L255.15 331.71L257.09 332.28L259.03 332.81L260.94 333.3L262.84 333.73L264.73 334.11L266.6 334.43L268.46 334.68L270.31 334.86L272.16 334.96L274 335L275.84 334.96L277.69 334.86L279.54 334.68L281.4 334.43L283.27 334.11L285.16 333.73L287.06 333.3L288.97 332.81L290.91 332.28L292.85 331.71L294.82 331.11L296.8 330.5L298.8 329.87L300.82 329.24L302.85 328.62L304.91 328.02L306.97 327.45L309.06 326.93L311.16 326.44L313.27 326.02L315.4 325.66L317.54 325.38L319.69 325.17L321.84 325.04L324 325L326.16 325.04L328.31 325.17L330.46 325.38L332.6 325.66L334.73 326.02L336.84 326.44L338.94 326.93L341.03 327.45L343.09 328.02L345.15 328.62L347.18 329.24L349.2 329.87L351.2 330.5L353.18 331.11L355.15 331.71L357.09 332.28L359.03 332.81L360.94 333.3L362.84 333.73L364.73 334.11L366.6 334.43L368.46 334.68L370.31 334.86L372.16 334.96L374 335L375.84 334.96L377.69 334.86L379.54 334.68L381.4 334.43L383.27 334.11L385.16 333.73L387.06 333.3L388.97 332.81L390.91 332.28L392.85 331.71L394.82 331.11L396.8 330.5L398.8 329.87L400.82 329.24L402.85 328.62L405.15 336.29L403.18 336.89L401.2 337.5L399.2 338.13L397.18 338.76L395.15 339.38L393.09 339.98L391.03 340.55L388.94 341.07L386.84 341.56L384.73 341.98L382.6 342.34L380.46 342.62L378.31 342.83L376.16 342.96L374 343L371.84 342.96L369.69 342.83L367.54 342.62L365.4 342.34L363.27 341.98L361.16 341.56L359.06 341.07L356.97 340.55L354.91 339.98L352.85 339.38L350.82 338.76L348.8 338.13L346.8 337.5L344.82 336.89L342.85 336.29L340.91 335.72L338.97 335.19L337.06 334.7L335.16 334.27L333.27 333.89L331.4 333.57L329.54 333.32L327.69 333.14L325.84 333.04L324 333L322.16 333.04L320.31 333.14L318.46 333.32L316.6 333.57L314.73 333.89L312.84 334.27L310.94 334.7L309.03 335.19L307.09 335.72L305.15 336.29L303.18 336.89L301.2 337.5L299.2 338.13L297.18 338.76L295.15 339.38L293.09 339.98L291.03 340.55L288.94 341.07L286.84 341.56L284.73 341.98L282.6 342.34L280.46 342.62L278.31 342.83L276.16 342.96L274 343L271.84 342.96L269.69 342.83L267.54 342.62L265.4 342.34L263.27 341.98L261.16 341.56L259.06 341.07L256.97 340.55L254.91 339.98L252.85 339.38L250.82 338.76L248.8 338.13L246.8 337.5L244.82 336.89L242.85 336.29L240.91 335.72L238.97 335.19L237.06 334.7L235.16 334.27L233.27 333.89L231.4 333.57L229.54 333.32L227.69 333.14L225.84 333.04L224 333L222.16 333.04L220.31 333.14L218.46 333.32L216.6 333.57L214.73 333.89L212.84 334.27L210.94 334.7L209.03 335.19L207.09 335.72L205.15 336.29L203.18 336.89L201.2 337.5L199.2 338.13L197.18 338.76L195.15 339.38L193.09 339.98L191.03 340.55L188.94 341.07L186.84 341.56L184.73 341.98L182.6 342.34L180.46 342.62L178.31 342.83L176.16 342.96L174 343L171.84 342.96L169.69 342.83L167.54 342.62L165.4 342.34L163.27 341.98L161.16 341.56L159.06 341.07L156.97 340.55L154.91 339.98L152.85 339.38L150.82 338.76L148.8 338.13L146.8 337.5L144.82 336.89L142.85 336.29L140.91 335.72L138.97 335.19L137.06 334.7L135.16 334.27L133.27 333.89L131.4 333.57L129.54 333.32L127.69 333.14L125.84 333.04L124 333L122.16 333.04L120.31 333.14L118.46 333.32L116.6 333.57L114.73 333.89L112.84 334.27L110.94 334.7L109.03 335.19L107.09 335.72L105.15 336.29L103.18 336.89L101.2 337.5L99.2 338.13L97.18 338.76L95.15 339.38L93.09 339.98L91.03 340.55L88.94 341.07L86.84 341.56L84.73 341.98L82.6 342.34L80.46 342.62L78.31 342.83L76.16 342.96L74 343L71.84 342.96L69.69 342.83L67.54 342.62L65.4 342.34L63.27 341.98L61.16 341.56L59.06 341.07L56.97 340.55L54.91 339.98L52.85 339.38L50.82 338.76L48.8 338.13L46.8 337.5L44.82 336.89L42.85 336.29L40.91 335.72L38.97 335.19L37.06 334.7L35.16 334.27L33.27 333.89L31.4 333.57L29.54 333.32L27.69 333.14L25.84 333.04L24 333L22.16 333.04L20.31 333.14L18.46 333.32L16.6 333.57L14.73 333.89L12.84 334.27L10.94 334.7L9.03 335.19L7.09 335.72L5.15 336.29L3.18 336.89L1.2 337.5L-0.8 338.13L-2.82 338.76ZM-4.63 367.72L-2.64 367.29L-0.64 366.85L1.37 366.41L3.39 365.98L5.41 365.57L7.45 365.18L9.5 364.81L11.55 364.48L13.62 364.19L15.68 363.95L17.76 363.76L19.84 363.61L21.92 363.53L24 363.5L26.08 363.53L28.16 363.61L30.24 363.76L32.32 363.95L34.38 364.19L36.45 364.48L38.5 364.81L40.55 365.18L42.59 365.57L44.61 365.98L46.63 366.41L48.64 366.85L50.64 367.29L52.63 367.72L54.61 368.15L56.59 368.55L58.55 368.93L60.5 369.27L62.45 369.58L64.38 369.86L66.32 370.08L68.24 370.26L70.16 370.39L72.08 370.47L74 370.5L75.92 370.47L77.84 370.39L79.76 370.26L81.68 370.08L83.62 369.86L85.55 369.58L87.5 369.27L89.45 368.93L91.41 368.55L93.39 368.15L95.37 367.72L97.36 367.29L99.36 366.85L101.37 366.41L103.39 365.98L105.41 365.57L107.45 365.18L109.5 364.81L111.55 364.48L113.62 364.19L115.68 363.95L117.76 363.76L119.84 363.61L121.92 363.53L124 363.5L126.08 363.53L128.16 363.61L130.24 363.76L132.32 363.95L134.38 364.19L136.45 364.48L138.5 364.81L140.55 365.18L142.59 365.57L144.61 365.98L146.63 366.41L148.64 366.85L150.64 367.29L152.63 367.72L154.61 368.15L156.59 368.55L158.55 368.93L160.5 369.27L162.45 369.58L164.38 369.86L166.32 370.08L168.24 370.26L170.16 370.39L172.08 370.47L174 370.5L175.92 370.47L177.84 370.39L179.76 370.26L181.68 370.08L183.62 369.86L185.55 369.58L187.5 369.27L189.45 368.93L191.41 368.55L193.39 368.15L195.37 367.72L197.36 367.29L199.36 366.85L201.37 366.41L203.39 365.98L205.41 365.57L207.45 365.18L209.5 364.81L211.55 364.48L213.62 364.19L215.68 363.95L217.76 363.76L219.84 363.61L221.92 363.53L224 363.5L226.08 363.53L228.16 363.61L230.24 363.76L232.32 363.95L234.38 364.19L236.45 364.48L238.5 364.81L240.55 365.18L242.59 365.57L244.61 365.98L246.63 366.41L248.64 366.85L250.64 367.29L252.63 367.72L254.61 368.15L256.59 368.55L258.55 368.93L260.5 369.27L262.45 369.58L264.38 369.86L266.32 370.08L268.24 370.26L270.16 370.39L272.08 370.47L274 370.5L275.92 370.47L277.84 370.39L279.76 370.26L281.68 370.08L283.62 369.86L285.55 369.58L287.5 369.27L289.45 368.93L291.41 368.55L293.39 368.15L295.37 367.72L297.36 367.29L299.36 366.85L301.37 366.41L303.39 365.98L305.41 365.57L307.45 365.18L309.5 364.81L311.55 364.48L313.62 364.19L315.68 363.95L317.76 363.76L319.84 363.61L321.92 363.53L324 363.5L326.08 363.53L328.16 363.61L330.24 363.76L332.32 363.95L334.38 364.19L336.45 364.48L338.5 364.81L340.55 365.18L342.59 365.57L344.61 365.98L346.63 366.41L348.64 366.85L350.64 367.29L352.63 367.72L354.61 368.15L356.59 368.55L358.55 368.93L360.5 369.27L362.45 369.58L364.38 369.86L366.32 370.08L368.24 370.26L370.16 370.39L372.08 370.47L374 370.5L375.92 370.47L377.84 370.39L379.76 370.26L381.68 370.08L383.62 369.86L385.55 369.58L387.5 369.27L389.45 368.93L391.41 368.55L393.39 368.15L395.37 367.72L397.36 367.29L399.36 366.85L401.37 366.41L403.39 365.98L404.61 371.85L402.63 372.28L400.64 372.71L398.64 373.15L396.63 373.59L394.61 374.02L392.59 374.43L390.55 374.82L388.5 375.19L386.45 375.52L384.38 375.81L382.32 376.05L380.24 376.24L378.16 376.39L376.08 376.47L374 376.5L371.92 376.47L369.84 376.39L367.76 376.24L365.68 376.05L363.62 375.81L361.55 375.52L359.5 375.19L357.45 374.82L355.41 374.43L353.39 374.02L351.37 373.59L349.36 373.15L347.36 372.71L345.37 372.28L343.39 371.85L341.41 371.45L339.45 371.07L337.5 370.73L335.55 370.42L333.62 370.14L331.68 369.92L329.76 369.74L327.84 369.61L325.92 369.53L324 369.5L322.08 369.53L320.16 369.61L318.24 369.74L316.32 369.92L314.38 370.14L312.45 370.42L310.5 370.73L308.55 371.07L306.59 371.45L304.61 371.85L302.63 372.28L300.64 372.71L298.64 373.15L296.63 373.59L294.61 374.02L292.59 374.43L290.55 374.82L288.5 375.19L286.45 375.52L284.38 375.81L282.32 376.05L280.24 376.24L278.16 376.39L276.08 376.47L274 376.5L271.92 376.47L269.84 376.39L267.76 376.24L265.68 376.05L263.62 375.81L261.55 375.52L259.5 375.19L257.45 374.82L255.41 374.43L253.39 374.02L251.37 373.59L249.36 373.15L247.36 372.71L245.37 372.28L243.39 371.85L241.41 371.45L239.45 371.07L237.5 370.73L235.55 370.42L233.62 370.14L231.68 369.92L229.76 369.74L227.84 369.61L225.92 369.53L224 369.5L222.08 369.53L220.16 369.61L218.24 369.74L216.32 369.92L214.38 370.14L212.45 370.42L210.5 370.73L208.55 371.07L206.59 371.45L204.61 371.85L202.63 372.28L200.64 372.71L198.64 373.15L196.63 373.59L194.61 374.02L192.59 374.43L190.55 374.82L188.5 375.19L186.45 375.52L184.38 375.81L182.32 376.05L180.24 376.24L178.16 376.39L176.08 376.47L174 376.5L171.92 376.47L169.84 376.39L167.76 376.24L165.68 376.05L163.62 375.81L161.55 375.52L159.5 375.19L157.45 374.82L155.41 374.43L153.39 374.02L151.37 373.59L149.36 373.15L147.36 372.71L145.37 372.28L143.39 371.85L141.41 371.45L139.45 371.07L137.5 370.73L135.55 370.42L133.62 370.14L131.68 369.92L129.76 369.74L127.84 369.61L125.92 369.53L124 369.5L122.08 369.53L120.16 369.61L118.24 369.74L116.32 369.92L114.38 370.14L112.45 370.42L110.5 370.73L108.55 371.07L106.59 371.45L104.61 371.85L102.63 372.28L100.64 372.71L98.64 373.15L96.63 373.59L94.61 374.02L92.59 374.43L90.55 374.82L88.5 375.19L86.45 375.52L84.38 375.81L82.32 376.05L80.24 376.24L78.16 376.39L76.08 376.47L74 376.5L71.92 376.47L69.84 376.39L67.76 376.24L65.68 376.05L63.62 375.81L61.55 375.52L59.5 375.19L57.45 374.82L55.41 374.43L53.39 374.02L51.37 373.59L49.36 373.15L47.36 372.71L45.37 372.28L43.39 371.85L41.41 371.45L39.45 371.07L37.5 370.73L35.55 370.42L33.62 370.14L31.68 369.92L29.76 369.74L27.84 369.61L25.92 369.53L24 369.5L22.08 369.53L20.16 369.61L18.24 369.74L16.32 369.92L14.38 370.14L12.45 370.42L10.5 370.73L8.55 371.07L6.59 371.45L4.61 371.85L2.63 372.28L0.64 372.71L-1.36 373.15L-3.37 373.59Z";
var BRAND_SEA = "M-4 291.5L-2 290.5L0 289.5L2 288.5L4 287.53L6 286.59L8 285.71L10 284.9L12 284.17L14 283.53L16 282.99L18 282.56L20 282.25L22 282.06L24 282L26 282.06L28 282.25L30 282.56L32 282.99L34 283.53L36 284.17L38 284.9L40 285.71L42 286.59L44 287.53L46 288.5L48 289.5L50 290.5L52 291.5L54 292.47L56 293.41L58 294.29L60 295.1L62 295.83L64 296.47L66 297.01L68 297.44L70 297.75L72 297.94L74 298L76 297.94L78 297.75L80 297.44L82 297.01L84 296.47L86 295.83L88 295.1L90 294.29L92 293.41L94 292.47L96 291.5L98 290.5L100 289.5L102 288.5L104 287.53L106 286.59L108 285.71L110 284.9L112 284.17L114 283.53L116 282.99L118 282.56L120 282.25L122 282.06L124 282L126 282.06L128 282.25L130 282.56L132 282.99L134 283.53L136 284.17L138 284.9L140 285.71L142 286.59L144 287.53L146 288.5L148 289.5L150 290.5L152 291.5L154 292.47L156 293.41L158 294.29L160 295.1L162 295.83L164 296.47L166 297.01L168 297.44L170 297.75L172 297.94L174 298L176 297.94L178 297.75L180 297.44L182 297.01L184 296.47L186 295.83L188 295.1L190 294.29L192 293.41L194 292.47L196 291.5L198 290.5L200 289.5L202 288.5L204 287.53L206 286.59L208 285.71L210 284.9L212 284.17L214 283.53L216 282.99L218 282.56L220 282.25L222 282.06L224 282L226 282.06L228 282.25L230 282.56L232 282.99L234 283.53L236 284.17L238 284.9L240 285.71L242 286.59L244 287.53L246 288.5L248 289.5L250 290.5L252 291.5L254 292.47L256 293.41L258 294.29L260 295.1L262 295.83L264 296.47L266 297.01L268 297.44L270 297.75L272 297.94L274 298L276 297.94L278 297.75L280 297.44L282 297.01L284 296.47L286 295.83L288 295.1L290 294.29L292 293.41L294 292.47L296 291.5L298 290.5L300 289.5L302 288.5L304 287.53L306 286.59L308 285.71L310 284.9L312 284.17L314 283.53L316 282.99L318 282.56L320 282.25L322 282.06L324 282L326 282.06L328 282.25L330 282.56L332 282.99L334 283.53L336 284.17L338 284.9L340 285.71L342 286.59L344 287.53L346 288.5L348 289.5L350 290.5L352 291.5L354 292.47L356 293.41L358 294.29L360 295.1L362 295.83L364 296.47L366 297.01L368 297.44L370 297.75L372 297.94L374 298L376 297.94L378 297.75L380 297.44L382 297.01L384 296.47L386 295.83L388 295.1L390 294.29L392 293.41L394 292.47L396 291.5L398 290.5L400 289.5L402 288.5L404 287.53L404 404L-4 404Z";
var BRAND_INDIGO = "#1E2F6D";
var BRAND_PAPER = "#F8F5EF";
var SEA_DEEP = "#111A42";
var SEA_SURFACE = "#7B91D4";
var SEA_SWELL = "#2B3F86";
function BrandMark({ size: size2 = 32, title }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "svg",
    {
      width: size2,
      height: size2,
      viewBox: "0 0 400 400",
      role: title ? "img" : void 0,
      "aria-label": title,
      "aria-hidden": title ? void 0 : true,
      style: { flex: "none", borderRadius: "22%", display: "block" },
      children: [
        title && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("title", { children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { width: "400", height: "400", fill: BRAND_INDIGO }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: BRAND_PAPER, d: BRAND_FLUKE }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: SEA_DEEP, d: BRAND_SEA }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: SEA_SURFACE, d: BRAND_SURFACE }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: SEA_SWELL, d: BRAND_SWELL })
      ]
    }
  );
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/concept-icons.ts
var CONCEPT_ICONS = {
  loops: {
    viewBox: "0 0 24 24",
    lucide: true,
    body: '<circle cx="9" cy="7" r="4"></circle><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"></path><path d="m15.5 12.5 2 2 4.5-4.5"></path><path d="M19.5 1Q20 4 23 4.5Q20 5 19.5 8Q19 5 16 4.5Q19 4 19.5 1Z"></path>'
  },
  presets: {
    viewBox: "0 0 16 16",
    lucide: false,
    body: '<path d="M6.51867 12.3282C7.29816 12.6011 8.16475 12.6514 9.02269 12.4216C9.57879 12.2726 10.0784 12.0185 10.5087 11.6888C10.7819 12.0555 11.1606 12.3304 11.5913 12.4805C10.9688 13.029 10.2149 13.4478 9.35911 13.6771C8.13946 14.0038 6.90632 13.8971 5.82126 13.4533C6.15821 13.1562 6.4021 12.7652 6.51867 12.3282ZM9.17629 2.89409C11.1101 3.34433 12.739 4.81872 13.2889 6.87043C13.4219 7.3665 13.4811 7.8649 13.4774 8.35466C13.0924 8.13213 12.6422 8.01837 12.1741 8.05276L12.1711 8.05257C12.1539 7.77199 12.109 7.48889 12.0334 7.20684C11.6363 5.72533 10.5048 4.6372 9.13549 4.22844C9.25559 3.87667 9.29214 3.49087 9.22309 3.09892C9.2108 3.02922 9.19451 2.96108 9.17629 2.89409ZM4.7311 3.89107L4.78302 4.11879C4.87648 4.4488 5.04146 4.74263 5.25579 4.98896C3.98078 6.01355 3.35848 7.72904 3.8089 9.41059C3.81828 9.44559 3.82866 9.48025 3.83885 9.51479C3.38217 9.61268 2.98548 9.84137 2.68107 10.1556C2.63414 10.022 2.5897 9.88632 2.55244 9.74726C1.93301 7.43489 2.86717 5.07173 4.71504 3.76697L4.7311 3.89107Z" fill="currentColor"></path><path d="M7.99136 5.28105C8.87501 5.28105 9.59136 4.56471 9.59136 3.68105C9.59136 2.7974 8.87501 2.08105 7.99136 2.08105C7.1077 2.08105 6.39136 2.7974 6.39136 3.68105C6.39136 4.56471 7.1077 5.28105 7.99136 5.28105Z" stroke="currentColor"></path><path d="M3.94009 12.9417C4.82374 12.9417 5.54009 12.2254 5.54009 11.3417C5.54009 10.458 4.82374 9.7417 3.94009 9.7417C3.05643 9.7417 2.34009 10.458 2.34009 11.3417C2.34009 12.2254 3.05643 12.9417 3.94009 12.9417Z" stroke="currentColor"></path><path d="M12.0851 12.9417C12.9688 12.9417 13.6851 12.2254 13.6851 11.3417C13.6851 10.458 12.9688 9.7417 12.0851 9.7417C11.2015 9.7417 10.4851 10.458 10.4851 11.3417C10.4851 12.2254 11.2015 12.9417 12.0851 12.9417Z" stroke="currentColor"></path>'
  },
  plugins: {
    viewBox: "0 0 16 16",
    lucide: false,
    body: '<path d="M7.84457 5.06199C11.6605 4.93876 14.7962 6.14848 14.8484 7.76397C14.8875 8.97461 13.1838 10.0696 10.7215 10.5942" stroke="currentColor"></path><path d="M5.12742 8.07731C5.00419 4.26138 6.21391 1.12568 7.8294 1.07351C9.04004 1.03441 10.135 2.73808 10.6596 5.20037" stroke="currentColor"></path><path d="M8.02457 10.6802C4.20865 10.8034 1.07294 9.5937 1.02077 7.97821C0.981678 6.76758 2.68535 5.67262 5.14763 5.14798" stroke="currentColor"></path><path d="M10.7476 7.89535C10.8708 11.7113 9.66109 14.847 8.0456 14.8991C6.83496 14.9382 5.74 13.2346 5.21536 10.7723" stroke="currentColor"></path>'
  },
  skills: {
    viewBox: "0 0 17 17",
    lucide: false,
    body: '<path d="M4.57788 5.77124H10.7029" stroke="currentColor"></path><path d="M4.57788 8.89819H7.91879" stroke="currentColor"></path><path d="M12.1404 1.19446C12.9442 1.19446 13.6404 1.81999 13.6404 2.64465V8.89856H12.6404V2.64465C12.6404 2.42015 12.4411 2.19446 12.1404 2.19446H3.14038C2.83968 2.19446 2.64038 2.42015 2.64038 2.64465V13.0929C2.64082 13.3172 2.84001 13.5421 3.14038 13.5421H8.88159V14.5421H3.14038C2.33675 14.5421 1.6408 13.9172 1.64038 13.0929V2.64465C1.64038 1.81999 2.33651 1.19446 3.14038 1.19446H12.1404Z" fill="currentColor"></path><path d="M12.0051 15.1056C12.0051 13.6395 10.8166 12.451 9.35059 12.451C10.8166 12.451 12.0051 11.2626 12.0051 9.79651C12.0051 11.2626 13.1936 12.451 14.6597 12.451C13.1936 12.451 12.0051 13.6395 12.0051 15.1056Z" stroke="currentColor"></path>'
  },
  mcp: {
    viewBox: "0 0 16 16",
    lucide: false,
    body: '<path d="M6 1.5V4.5M10 1.5V4.5" stroke="currentColor"></path><path d="M3.5 4.5H12.5V7A3.5 3.5 0 0 1 9 10.5H7A3.5 3.5 0 0 1 3.5 7Z" stroke="currentColor"></path><path d="M8 10.5V14.5" stroke="currentColor"></path>'
  }
};

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/icons.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var ART = {
  loops: CONCEPT_ICONS.loops,
  preset: CONCEPT_ICONS.presets,
  plugin: CONCEPT_ICONS.plugins,
  skill: CONCEPT_ICONS.skills,
  mcp: CONCEPT_ICONS.mcp,
  check: { viewBox: "0 0 16 16", body: '<path d="M2.25 8.5L5.49732 11.7473C5.90519 12.1552 6.57263 12.1344 6.95426 11.7018L13.75 4" stroke="currentColor"></path>' },
  alert: { viewBox: "0 0 16 16", body: '<g stroke-linecap="round" stroke-linejoin="round"><path d="M6.87 2.6a1.33 1.33 0 0 1 2.26 0l5.34 9.33A1.33 1.33 0 0 1 13.33 14H2.67a1.33 1.33 0 0 1-1.14-2.07Z" stroke="currentColor"></path><path d="M8 6v3m0 2.33h.01" stroke="currentColor"></path></g>' },
  info: { viewBox: "0 0 14 14", body: '<path d="M12.5757 7.00012C12.5757 3.92085 10.0794 1.42463 7.00012 1.42456C3.9208 1.42456 1.42456 3.9208 1.42456 7.00012C1.42463 10.0794 3.92085 12.5757 7.00012 12.5757C10.0793 12.5756 12.5756 10.0793 12.5757 7.00012ZM13.8002 7.00012C13.8001 10.7559 10.7559 13.8001 7.00012 13.8002C3.2443 13.8002 0.199291 10.7559 0.199219 7.00012C0.199219 3.24426 3.24426 0.199219 7.00012 0.199219C10.7559 0.199291 13.8002 3.2443 13.8002 7.00012Z" fill="currentColor"></path><path d="M7.6127 3.18921V4.55986H6.38735V3.18921H7.6127Z" fill="currentColor"></path><path d="M7.6127 5.68921V10.8109H6.38735V5.68921H7.6127Z" fill="currentColor"></path>' },
  chevronDown: { viewBox: "0 0 16 16", body: '<path d="M4 6L7.29289 9.29289C7.68342 9.68342 8.31658 9.68342 8.70711 9.29289L12 6" stroke="currentColor"></path>' },
  chevronUp: { viewBox: "0 0 16 16", body: '<path d="M12 10L8.70711 6.70711C8.31658 6.31658 7.68342 6.31658 7.29289 6.70711L4 10" stroke="currentColor"></path>' },
  chevronRight: { viewBox: "0 0 16 16", body: '<path d="M6 12L9.29289 8.70711C9.68342 8.31658 9.68342 7.68342 9.29289 7.29289L6 4" stroke="currentColor"></path>' },
  chevronsUpDown: { viewBox: "0 0 16 16", body: '<g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m5.1 6 2.9-2.9L10.9 6"></path><path d="m5.1 10 2.9 2.9 2.9-2.9"></path></g>' },
  arrowRight: { viewBox: "0 0 16 16", body: '<path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></path>' },
  close: { viewBox: "0 0 16 16", body: '<path d="M2.5 2.5L13.5 13.5" stroke="currentColor"></path><path d="M13.5 2.5L2.5 13.5" stroke="currentColor"></path>' },
  warning: { viewBox: "0 0 16 16", body: '<path d="M8 14.5C11.5899 14.5 14.5 11.5899 14.5 8C14.5 4.41015 11.5899 1.5 8 1.5C4.41015 1.5 1.5 4.41015 1.5 8C1.5 11.5899 4.41015 14.5 8 14.5Z" stroke="currentColor"></path><path d="M8 4.29199V9.79199" stroke="currentColor"></path><path d="M8 10.708V11.708" stroke="currentColor"></path>' },
  user: { viewBox: "0 0 16 16", body: '<path d="M8 8.25C9.51878 8.25 10.75 7.01878 10.75 5.5C10.75 3.98122 9.51878 2.75 8 2.75C6.48122 2.75 5.25 3.98122 5.25 5.5C5.25 7.01878 6.48122 8.25 8 8.25Z" stroke="currentColor"></path><path d="M2.5 14.5C2.5 11.5 5.25 10.25 8 10.25C10.75 10.25 13.5 11.5 13.5 14.5" stroke="currentColor"></path>' },
  slidersHorizontal: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-3M14 20H3M14 2v4M8 10v4M18 18v4"></path>' },
  // The web platform's glyphs (lucide), for the modules and features the panel shares with it.
  home: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>' },
  shapes: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"></path><rect x="3" y="14" width="7" height="7" rx="1"></rect><circle cx="17.5" cy="17.5" r="3.5"></circle>' },
  library: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="8" height="18" x="3" y="3" rx="1"></rect><path d="M7 3v18"></path><path d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"></path>' },
  chartColumn: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="M18 17V9"></path><path d="M13 17V5"></path><path d="M8 17v-3"></path>' },
  layers: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"></path><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"></path><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"></path>' },
  settings: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"></path><circle cx="12" cy="12" r="3"></circle>' },
  atSign: { viewBox: "0 0 24 24", lucide: true, body: '<circle cx="12" cy="12" r="4"></circle><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"></path>' },
  pullRequest: { viewBox: "0 0 24 24", lucide: true, body: '<circle cx="5" cy="6" r="3"></circle><path d="M5 9v12"></path><circle cx="19" cy="18" r="3"></circle><path d="m15 9-3-3 3-3"></path><path d="M12 6h5a2 2 0 0 1 2 2v7"></path>' },
  fileText: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>' },
  smartphone: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect><path d="M12 18h.01"></path>' },
  laptop: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"></path><path d="M20.054 15.987H3.946"></path>' },
  shieldCheck: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path>' },
  refresh: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M8 16H3v5"></path>' },
  arrowLeft: { viewBox: "0 0 16 16", body: '<path d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></path>' },
  trash: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path><path d="M10 11v6"></path><path d="M14 11v6"></path>' },
  archive: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="20" height="5" x="2" y="3" rx="1"></rect><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"></path>' },
  restore: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>' },
  columns: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M12 3v18"></path>' },
  layoutGrid: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="7" height="7" x="3" y="3" rx="1"></rect><rect width="7" height="7" x="14" y="3" rx="1"></rect><rect width="7" height="7" x="14" y="14" rx="1"></rect><rect width="7" height="7" x="3" y="14" rx="1"></rect>' },
  list: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M8 6h13M8 12h13M8 18h13"></path><path d="M3 6h.01M3 12h.01M3 18h.01"></path>' },
  panelLeftClose: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M9 3v18M16 9l-3 3 3 3"></path>' },
  panelLeftOpen: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M9 3v18M14 9l3 3-3 3"></path>' },
  panelRightClose: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M15 3v18M9 9l3 3-3 3"></path>' },
  panelRightOpen: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M15 3v18M12 9l-3 3 3 3"></path>' },
  lock: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>' },
  mailPlus: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8"></path><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path><path d="M19 16v6"></path><path d="M16 19h6"></path>' },
  users: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>' },
  usersRound: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M18 21a8 8 0 0 0-16 0"></path><circle cx="10" cy="8" r="5"></circle><path d="M22 20c0-3.5-2-6.5-5-8"></path>' },
  external: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>' },
  logout: { viewBox: "0 0 24 24", lucide: true, body: '<path d="m16 17 5-5-5-5"></path><path d="M21 12H9"></path><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>' },
  plus: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M5 12h14"></path><path d="M12 5v14"></path>' },
  search: { viewBox: "0 0 24 24", lucide: true, body: '<path d="m21 21-4.34-4.34"></path><circle cx="11" cy="11" r="8"></circle>' },
  server: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"></rect><rect width="20" height="8" x="2" y="14" rx="2" ry="2"></rect><line x1="6" x2="6.01" y1="6" y2="6"></line><line x1="6" x2="6.01" y1="18" y2="18"></line>' },
  bot: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M12 8V4H8"></path><rect width="16" height="12" x="4" y="8" rx="2"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path>' },
  messageSquare: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"></path>' },
  history: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path>' },
  more: { viewBox: "0 0 24 24", lucide: true, body: '<circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle>' },
  pencil: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path>' },
  folder: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>' },
  folderPlus: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M12 10v6"></path><path d="M9 13h6"></path><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>' },
  folderInput: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"></path><path d="M2 13h10"></path><path d="m9 16 3-3-3-3"></path>' },
  filePlus: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M9 15h6"></path><path d="M12 18v-6"></path>' },
  table: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M12 3v18"></path><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path>' },
  copy: { viewBox: "0 0 24 24", lucide: true, body: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>' },
  link: { viewBox: "0 0 24 24", lucide: true, body: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>' },
  paperclip: { viewBox: "0 0 24 24", lucide: true, body: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>' }
};
function Icon({ name, size: size2 = 16, label, weight = "regular" }) {
  const art = ART[name];
  const stroke = (weight === "medium" ? 1.3 : 1) * (art.lucide ? 1.5 : 1);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "svg",
    {
      width: size2,
      height: size2,
      viewBox: art.viewBox,
      fill: "none",
      strokeWidth: stroke,
      ...art.lucide ? { stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } : {},
      role: label ? "img" : void 0,
      "aria-label": label,
      "aria-hidden": label ? void 0 : true,
      style: { flex: "none", display: "block" },
      dangerouslySetInnerHTML: { __html: art.body }
    }
  );
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/controls.tsx
var import_react3 = require("react");

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/tooltip.tsx
var import_react2 = require("react");
var import_react_dom = require("react-dom");
var import_jsx_runtime4 = require("react/jsx-runtime");
var GAP = { vertical: 8, horizontal: 10 };
var MARGIN = 12;
function Tooltip({ label, side = "top", when, describe: describe2 = true, children }) {
  const id = (0, import_react2.useId)();
  const wrapper = (0, import_react2.useRef)(null);
  const bubble = (0, import_react2.useRef)(null);
  const [anchor, setAnchor] = (0, import_react2.useState)(null);
  const timer2 = (0, import_react2.useRef)();
  const anchorElement = () => wrapper.current?.firstElementChild;
  const show = () => {
    const el = anchorElement();
    if (!el || label === void 0 || label === null || label === "") return;
    if (when && !when(el)) return;
    setAnchor(el.getBoundingClientRect());
  };
  const hide = () => {
    clearTimeout(timer2.current);
    setAnchor(null);
  };
  (0, import_react2.useEffect)(() => () => clearTimeout(timer2.current), []);
  (0, import_react2.useLayoutEffect)(() => {
    const el = bubble.current;
    if (!anchor || !el) return;
    const { width, height } = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const fits = (s) => s === "top" ? anchor.top - GAP.vertical - height >= MARGIN : s === "bottom" ? anchor.bottom + GAP.vertical + height <= vh - MARGIN : s === "right" ? anchor.right + GAP.horizontal + width <= vw - MARGIN : anchor.left - GAP.horizontal - width >= MARGIN;
    const opposite = { top: "bottom", bottom: "top", right: "left", left: "right" };
    const placed = fits(side) || !fits(opposite[side]) ? side : opposite[side];
    const clamp = (value, size2, limit) => Math.min(Math.max(value, MARGIN), Math.max(MARGIN, limit - MARGIN - size2));
    let left, top;
    if (placed === "top" || placed === "bottom") {
      left = clamp(anchor.left + anchor.width / 2 - width / 2, width, vw);
      top = placed === "top" ? anchor.top - GAP.vertical - height : anchor.bottom + GAP.vertical;
    } else {
      top = clamp(anchor.top + anchor.height / 2 - height / 2, height, vh);
      left = placed === "right" ? anchor.right + GAP.horizontal : anchor.left - GAP.horizontal - width;
    }
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.dataset.side = placed;
    el.style.visibility = "visible";
  }, [anchor, side]);
  const child = describe2 ? (0, import_react2.cloneElement)(children, { "aria-describedby": [children.props["aria-describedby"], `${id}-hint`].filter(Boolean).join(" ") }) : children;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    "span",
    {
      ref: wrapper,
      className: "twui-tooltip-anchor",
      onPointerEnter: (event) => {
        if (event.pointerType !== "touch") show();
      },
      onPointerLeave: hide,
      onFocus: (event) => {
        let keyboard = true;
        try {
          keyboard = event.target.matches(":focus-visible");
        } catch {
        }
        if (keyboard) show();
      },
      onBlur: hide,
      onClickCapture: hide,
      onKeyDown: (event) => {
        if (event.key === "Escape" && anchor) hide();
      },
      children: [
        child,
        describe2 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { id: `${id}-hint`, hidden: true, children: label }),
        anchor && typeof document !== "undefined" && (0, import_react_dom.createPortal)(
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "span",
            {
              ref: bubble,
              className: "twui twui-tooltip",
              role: "tooltip",
              "aria-hidden": "true",
              "data-side": side,
              style: { left: anchor.left, top: anchor.top, visibility: "hidden" },
              children: label
            }
          ),
          document.body
        )
      ]
    }
  );
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/controls.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var Button = (0, import_react3.forwardRef)(function Button2({ variant = "secondary", size: size2 = "md", icon, trailingIcon, block = false, busy = false, disabled, className, children, type = "button", title, ...props }, ref) {
  const iconSize = size2 === "sm" ? 14 : 16;
  const button = /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "button",
    {
      ...props,
      ref,
      type,
      className: join("twui-btn", className),
      "data-variant": variant,
      "data-size": size2,
      "data-block": block || void 0,
      "data-icon-only": !children || void 0,
      disabled: disabled || busy,
      "aria-busy": busy || void 0,
      children: [
        busy ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Spinner, {}) : icon && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: icon, size: iconSize }),
        children,
        trailingIcon && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: trailingIcon, size: iconSize - 2 })
      ]
    }
  );
  return title ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tooltip, { label: title, children: button }) : button;
});
var Input = (0, import_react3.forwardRef)(
  function Input2({ className, size: size2 = "md", icon, ...props }, ref) {
    if (!icon) return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { ...props, ref, "data-size": size2, className: join("twui-input", className) });
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: join("twui-input twui-input-framed", className), "data-size": size2, "data-disabled": props.disabled ? true : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-input-icon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: icon, size: size2 === "lg" ? 16 : 14 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { ...props, ref, className: "twui-input-bare" })
    ] });
  }
);
function Field({ label, hint, error, htmlFor, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "twui-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { className: "twui-label", htmlFor, children: label }),
    children,
    error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "twui-hint", "data-tone": "danger", role: "alert", children: error }) : hint && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "twui-hint", children: hint })
  ] });
}
function Badge({ tone = "neutral", dot = false, outline = false, title, children }) {
  const badge = /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "twui-badge", "data-tone": tone, "data-outline": outline || void 0, children: [
    dot && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-badge-dot", "aria-hidden": "true" }),
    children
  ] });
  return title ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tooltip, { label: title, children: badge }) : badge;
}
function Switch({ checked, onChange, label, disabled = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    "button",
    {
      type: "button",
      role: "switch",
      className: "twui-switch",
      "aria-checked": checked,
      "aria-label": label,
      disabled,
      onClick: () => onChange(!checked),
      children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-switch-thumb", "aria-hidden": "true" })
    }
  );
}
function Spinner({ label, size: size2 = 14 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    "svg",
    {
      className: "twui-spinner",
      width: size2,
      height: size2,
      viewBox: "0 0 24 24",
      role: label ? "status" : void 0,
      "aria-label": label,
      "aria-hidden": label ? void 0 : true,
      children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("g", { className: "twui-spinner-motion", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("circle", { className: "twui-spinner-track", cx: "12", cy: "12", r: "9.5" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("circle", { className: "twui-spinner-arc", cx: "12", cy: "12", r: "9.5" })
      ] })
    }
  );
}
function Skeleton({ width = "100%", height = 12 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-skeleton", "aria-hidden": "true", style: { display: "block", width, height } });
}
function Tabs({ items, value, onChange, label, endAligned }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "twui-tabs", role: "tablist", "aria-label": label, children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "button",
    {
      type: "button",
      role: "tab",
      className: "twui-tab",
      "data-align-end": item.id === endAligned || void 0,
      "aria-selected": item.id === value,
      onClick: () => onChange(item.id),
      children: [
        item.label,
        item.count !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-tab-count", children: item.count })
      ]
    },
    item.id
  )) });
}
function SegmentedTabs({ items, value, onChange, label, size: size2 = "sm" }) {
  const selected = Math.max(0, items.findIndex((item) => item.id === value));
  const onKeyDown = (event, index) => {
    const next = event.key === "ArrowLeft" ? (index + items.length - 1) % items.length : event.key === "ArrowRight" ? (index + 1) % items.length : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : void 0;
    if (next === void 0) return;
    event.preventDefault();
    event.currentTarget.parentElement?.querySelectorAll('[role="tab"]')[next]?.focus();
    const item = items[next];
    if (item && item.id !== value) onChange(item.id);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "div",
    {
      className: "twui-segmented",
      role: "tablist",
      "aria-label": label,
      "data-size": size2,
      style: { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "span",
          {
            className: "twui-segmented-indicator",
            "aria-hidden": "true",
            style: { width: `calc((100% - 2 * var(--twui-segmented-inset)) / ${items.length})`, transform: `translateX(${selected * 100}%)` }
          }
        ),
        items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            className: "twui-segmented-tab",
            "aria-selected": item.id === value,
            tabIndex: item.id === value ? 0 : -1,
            onClick: () => {
              if (item.id !== value) onChange(item.id);
            },
            onKeyDown: (event) => onKeyDown(event, index),
            children: [
              item.label,
              item.count !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-segmented-count", children: item.count })
            ]
          },
          item.id
        ))
      ]
    }
  );
}
function StepMark({ state, size: size2 = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "twui-step", "data-state": state, "aria-hidden": "true", style: { width: size2, height: size2 }, children: state === "done" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "check", size: size2 - 2, weight: "medium" }) });
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/layout.tsx
var import_react4 = require("react");
var import_react_dom2 = require("react-dom");
var import_jsx_runtime6 = require("react/jsx-runtime");
function Portal({ into, children }) {
  return into ? (0, import_react_dom2.createPortal)(children, into) : null;
}
function Panel({ header, nav, footer, children, label, centered = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(UIRoot, { className: "twui-panel", role: "region", "aria-label": label, "data-centered": centered || void 0, children: [
    header && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("header", { className: "twui-panel-header", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-panel-column", children: header }) }),
    nav && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-panel-nav", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-panel-column", children: nav }) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-panel-body", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-panel-column twui-panel-content", children }) }),
    footer && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("footer", { className: "twui-panel-footer", children: footer })
  ] });
}
function Shell({ label, navLabel, navHead, nav, navFoot, title, meta, actions, footer, bare = false, navCollapsed, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(UIRoot, { className: "twui-shell", role: "region", "aria-label": label, "data-bare": bare || void 0, "data-nav-collapsed": navCollapsed === void 0 ? void 0 : String(navCollapsed), children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("nav", { className: "twui-shell-nav", "aria-label": navLabel, children: [
      navHead && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-shell-nav-head", children: navHead }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-shell-nav-list", children: nav }),
      navFoot && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-shell-nav-foot", children: navFoot })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-shell-main", children: [
      bare ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h1", { className: "twui-sr-only", children: title }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("header", { className: "twui-shell-header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-shell-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h1", { className: "twui-shell-title", children: title }),
          meta && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-shell-meta", children: meta })
        ] }),
        actions && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-row twui-shell-actions", children: actions })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-shell-body", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-shell-content", children }) }),
      footer && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("footer", { className: "twui-panel-footer twui-shell-footer", children: footer })
    ] })
  ] });
}
var labelHidden = (anchor) => anchor.querySelector(".twui-nav-label")?.getClientRects().length === 0;
function NavItem({ icon, label, current = false, count, signal, warning, onClick, action }) {
  const description = [signal?.label, warning].filter(Boolean).join(" · ");
  const dot = signal && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: signal.level === "action" ? "twui-signal-dot" : "twui-info-dot", "aria-hidden": "true" });
  const item = /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Tooltip, { label: description ? `${label} · ${description}` : label, side: "right", describe: false, when: description ? void 0 : labelHidden, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", className: "twui-nav-item", "aria-current": current ? "page" : void 0, "aria-label": label, "aria-description": description || void 0, onClick, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon, size: 16 }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-nav-label", children: label }),
    (count !== void 0 || !action && signal || warning && !signal) && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "twui-nav-count", children: [
      warning && !signal && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "alert", size: 13 }),
      !action && dot,
      count !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-nav-label", children: count })
    ] })
  ] }) });
  if (!action) return item;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-nav-item-with-action", children: [
    item,
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Tooltip, { label: action.label, side: "right", describe: false, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", className: "twui-nav-item-action", "aria-label": action.label, onClick: action.onClick, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: action.icon ?? "plus", size: 14 }),
      action.text && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: action.text })
    ] }) }),
    dot && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-nav-count", children: dot })
  ] });
}
function NavSubItem({ label, icon, current = false, update, onClick }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", className: "twui-nav-sub", "data-icon": icon ? "" : void 0, "aria-current": current ? "page" : void 0, onClick, children: [
    icon && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon, size: 12 }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-nav-label", children: label }),
    update && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-nav-count", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-info-dot", role: "img", "aria-label": update, title: update }) })
  ] });
}
function Card({ children, padding }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-card", style: padding === void 0 ? void 0 : { padding }, children });
}
function SectionTitle({ id, title, note, action, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-group-head", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-group-line", "data-note": note ? "" : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h3", { id, className: "twui-group-title", children: title }),
      note && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-group-note", children: note }),
      action && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-group-more", children: action })
    ] }),
    children && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-group-desc", children })
  ] });
}
function EntityRow({ icon, media, title, meta, time, trailing, onActivate, disabled = false, tooltip }) {
  const content = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    media ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-tile twui-tile-media", children: media }) : icon && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-tile", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon, size: 18 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "twui-artifact-row-main", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-artifact-row-title", children: title }),
      meta !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-artifact-row-meta", children: meta })
    ] }),
    trailing ?? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-artifact-time", children: time })
  ] });
  return onActivate ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "twui-artifact-row", onClick: onActivate, disabled, title: tooltip, children: content }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-artifact-row", title: tooltip, children: content });
}
function Table({ label, columns, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-table", role: "table", "aria-label": label, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-table-row twui-table-head", role: "row", children: [
      columns.map((column) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { role: "columnheader", children: column }, column)),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { role: "columnheader" })
    ] }),
    children
  ] });
}
function TableRow({ icon, media, title, description, detail, status, actions, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-table-row", role: "row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-table-name", role: "cell", children: [
      media ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-tile twui-tile-media", children: media }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-tile", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon ?? "plugin", size: 16 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-table-name-text", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-table-title", children: title }),
        description && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-table-desc", title: description, children: description })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-table-detail twui-mono", role: "cell", children: detail }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-table-status", role: "cell", children: status }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-table-actions", role: "cell", children: actions }),
    children && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-table-extra", role: "cell", children })
  ] });
}
function Item({ icon, media, title, subtitle, description, tags, actions, notice, children, onActivate }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("article", { className: "twui-item", "data-clickable": onActivate ? true : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-item-main", "data-no-icon": icon || media ? void 0 : true, children: [
      media ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-tile twui-tile-media", children: media }) : icon && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-tile", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon, size: 18 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { style: { minWidth: 0 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("h3", { className: "twui-item-title", children: [
          onActivate ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "twui-item-trigger", onClick: onActivate, children: title }) : title,
          subtitle && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-item-subtitle", children: subtitle })
        ] }),
        description && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-item-desc", children: description }),
        tags && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-item-tags", children: tags })
      ] }),
      actions && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-item-actions", children: actions }),
      notice && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-item-notice", children: notice })
    ] }),
    children
  ] });
}
var toneIcon = { warning: "alert", danger: "alert", success: "check" };
function Notice({ tone = "neutral", children }) {
  const icon = toneIcon[tone];
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("p", { className: "twui-notice", "data-tone": tone, children: [
    icon && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon, size: 14 }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children })
  ] });
}
function Banner({ tone = "neutral", title, children, action }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-banner", "data-tone": tone, role: tone === "danger" ? "alert" : "status", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-banner-icon", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: tone === "neutral" ? "info" : "alert", size: 16 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-banner-body", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-banner-title", children: title }),
      children && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-banner-text", children })
    ] }),
    action
  ] });
}
function DefinitionList({ items }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("dl", { className: "twui-dl", children: items.map(([term, value], i) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("dt", { children: term }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("dd", { children: value })
  ] }, i)) });
}
var FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
function Confirm({ title, description, children, confirmLabel, cancelLabel, onConfirm, onCancel, busy = false, tone, wide, confirmDisabled = false, confirmDanger = false }) {
  const dialog = (0, import_react4.useRef)(null);
  const titleId = (0, import_react4.useId)();
  const cancel = (0, import_react4.useRef)(onCancel);
  cancel.current = onCancel;
  (0, import_react4.useEffect)(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialog.current;
    (node?.querySelector("[data-autofocus]") ?? node)?.focus();
    return () => {
      if (before?.isConnected) before.focus();
    };
  }, []);
  const dismiss = () => {
    if (!busy) cancel.current();
  };
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      return;
    }
    if (event.key !== "Tab" || !dialog.current) return;
    const items = [...dialog.current.querySelectorAll(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  const layer = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui twui-modal", role: "presentation", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-modal-mask", "aria-hidden": "true", onClick: dismiss }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
      "div",
      {
        ref: dialog,
        className: "twui-confirm",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": titleId,
        tabIndex: -1,
        "data-tone": tone,
        "data-wide": wide || void 0,
        "aria-busy": busy || void 0,
        onKeyDown,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-confirm-content", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-confirm-header", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("h2", { id: titleId, className: "twui-confirm-title", children: [
                tone === "warning" && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-confirm-warning", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "warning", size: 18 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: title })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "twui-confirm-close", "aria-label": cancelLabel, title: cancelLabel, disabled: busy, onClick: dismiss, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "close", size: 14 }) })
            ] }),
            description && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-confirm-description", children: description }),
            children && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-confirm-body", children })
          ] }),
          onConfirm && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-confirm-footer", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { disabled: busy, onClick: dismiss, children: cancelLabel }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { variant: "primary", className: confirmDanger ? "twui-confirm-danger" : void 0, busy, disabled: confirmDisabled, onClick: onConfirm, children: confirmLabel })
          ] })
        ]
      }
    )
  ] });
  return typeof document === "undefined" ? layer : (0, import_react_dom2.createPortal)(layer, document.body);
}
function ErrorState({ title, children, action }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(EmptyState, { icon: "warning", title, action, alert: true, children });
}
function StatusNotice({ children, action }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-status-notice", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { role: "alert", children }),
    action
  ] });
}
function Disclosure({ title, defaultOpen = false, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("details", { className: "twui-disclosure", open: defaultOpen || void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("summary", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "twui-disclosure-chevron", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-when": "closed", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "chevronDown", size: 14 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-when": "open", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "chevronUp", size: 14 }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: title })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-disclosure-body", children })
  ] });
}
function EmptyState({ icon = "info", title, children, action, alert = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "twui-empty", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-empty-icon", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: icon, size: 24 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-empty-title", role: alert ? "alert" : void 0, children: title }),
    children && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-empty-text", children }),
    action && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-empty-action", children: action })
  ] });
}
function Toast({ tone = "neutral", children }) {
  const toast = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui twui-toast", "data-tone": tone, role: tone === "danger" ? "alert" : "status", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-toast-icon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: tone === "danger" ? "alert" : "check", size: 16 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-toast-text", children })
  ] });
  return typeof document === "undefined" ? toast : (0, import_react_dom2.createPortal)(toast, document.body);
}
function DetailSection({ title, count, action, description, children }) {
  const id = (0, import_react4.useId)();
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "twui-detail-section", "aria-labelledby": id, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-section-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h3", { id, className: "twui-section-title", children: title }),
      count !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-section-count", children: count }),
      action && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-section-action", children: action })
    ] }),
    description && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-section-desc", children: description }),
    children
  ] });
}
function SettingRow({ title, description, children, below }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("li", { className: "twui-setting-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-setting-line", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-setting-title", children: title }),
        description && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "twui-setting-desc", children: description })
      ] }),
      children && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-setting-control", children })
    ] }),
    below && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-setting-below", children: below })
  ] });
}
function PageHeader({ title, description, actions }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-page-head", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "twui-page-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h2", { className: "twui-page-title", children: title }),
      description && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "twui-page-intro", children: description })
    ] }),
    actions && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "twui-page-toolbar", children: actions })
  ] });
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/select.tsx
var import_react5 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
function Select({ id, label, value, options, onChange, onActivate, triggerContent, disabled = false }) {
  const generated = (0, import_react5.useId)();
  const listId = `${id ?? generated}-options`;
  const root = (0, import_react5.useRef)(null);
  const trigger = (0, import_react5.useRef)(null);
  const list = (0, import_react5.useRef)(null);
  const [open2, setOpen] = (0, import_react5.useState)(false);
  const [active, setActive] = (0, import_react5.useState)(0);
  const [side, setSide] = (0, import_react5.useState)("bottom");
  const [height, setHeight] = (0, import_react5.useState)(288);
  const search = (0, import_react5.useRef)({ text: "", at: 0 });
  const selected = options.findIndex((o) => o.value === value);
  const close = (focus = false) => {
    setOpen(false);
    if (focus) trigger.current?.focus();
  };
  const move = (from, direction) => {
    for (let step = 1; step <= options.length; step++) {
      const next = (from + step * direction + options.length) % options.length;
      if (!options[next].disabled) {
        setActive(next);
        return;
      }
    }
  };
  const show = (edge) => {
    if (disabled || !options.some((o) => !o.disabled)) return;
    const first = options.findIndex((o) => !o.disabled), last = options.map((o) => !o.disabled).lastIndexOf(true);
    const next = edge === "first" ? first : edge === "last" ? last : selected >= 0 && !options[selected].disabled ? selected : first;
    setActive(next);
    setOpen(true);
  };
  (0, import_react5.useEffect)(() => {
    if (!open2) return;
    const rect = root.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom, above = rect.top;
      const top = below < 250 && above > below;
      setSide(top ? "top" : "bottom");
      setHeight(Math.max(48, Math.min(288, (top ? above : below) - 12)));
    }
    list.current?.focus();
    const outside = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open2]);
  (0, import_react5.useEffect)(() => {
    if (open2) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, open2]);
  (0, import_react5.useEffect)(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  (0, import_react5.useEffect)(() => {
    if (!open2 || options[active] && !options[active].disabled) return;
    const next = selected >= 0 && !options[selected].disabled ? selected : options.findIndex((o) => !o.disabled);
    if (next < 0) close(true);
    else setActive(next);
  }, [options, selected, active, open2]);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "twui-select", "data-split": !!onActivate || void 0, role: onActivate ? "group" : void 0, "aria-label": onActivate ? label : void 0, ref: root, onBlur: (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) close();
  }, children: [
    onActivate && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "twui-select-primary", disabled: disabled || selected < 0 || options[selected]?.disabled, onClick: () => {
      close();
      onActivate();
    }, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: options[selected]?.label ?? label }) }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      "button",
      {
        ref: trigger,
        id,
        type: "button",
        className: "twui-select-trigger",
        "aria-label": `${label}：${options[selected]?.label ?? ""}`,
        "aria-haspopup": "listbox",
        "aria-expanded": open2,
        "aria-controls": open2 ? listId : void 0,
        disabled,
        onClick: () => open2 ? close(true) : show(),
        onKeyDown: (e) => {
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            show(e.key === "Home" ? "first" : e.key === "End" ? "last" : void 0);
          }
        },
        children: [
          !onActivate && (triggerContent ?? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: options[selected]?.label ?? label })),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: "chevronDown", size: 14 })
        ]
      }
    ),
    open2 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      "div",
      {
        ref: list,
        id: listId,
        role: "listbox",
        "aria-label": label,
        tabIndex: -1,
        className: "twui-select-menu",
        "data-side": side,
        style: { maxHeight: height },
        "aria-activedescendant": `${listId}-${active}`,
        onKeyDown: (e) => {
          if (e.key === "Tab") {
            close(true);
            return;
          }
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close(true);
            return;
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            move(active, e.key === "ArrowDown" ? 1 : -1);
          } else if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            move(e.key === "Home" ? options.length - 1 : 0, e.key === "Home" ? 1 : -1);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const option = options[active];
            if (option && !option.disabled) {
              onChange(option.value);
              close(true);
            }
          } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const text = (Date.now() - search.current.at < 700 ? search.current.text : "") + e.key.toLocaleLowerCase();
            search.current = { text, at: Date.now() };
            const next = options.findIndex((o) => !o.disabled && o.label.toLocaleLowerCase().startsWith(text));
            if (next >= 0) setActive(next);
          }
        },
        children: options.map((option, index) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
          "div",
          {
            id: `${listId}-${index}`,
            role: "option",
            "aria-selected": option.value === value,
            "aria-disabled": option.disabled || void 0,
            "data-index": index,
            "data-active": index === active || void 0,
            className: "twui-select-option",
            onPointerMove: () => {
              if (!option.disabled) setActive(index);
            },
            onMouseDown: (e) => e.preventDefault(),
            onClick: () => {
              if (!option.disabled) {
                onChange(option.value);
                close(true);
              }
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: option.label }),
                option.description && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: option.description })
              ] }),
              option.value === value && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: "check", size: 14 })
            ]
          },
          option.value
        ))
      }
    )
  ] });
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/provider-mark.tsx
var import_react6 = require("react");

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/provider-art.ts
var markGradient = (fill2) => fill2.startsWith("gradient:") ? Number(fill2.slice(9)) : void 0;
var PROVIDER_MARKS = {
  openai: {
    shapes: [
      { d: "M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z", fill: "#000000", evenOdd: true }
    ]
  },
  anthropic: {
    shapes: [
      { d: "M13.827 3.52h3.603L24 20h-3.603l-6.57-16.48zm-7.258 0h3.767L16.906 20h-3.674l-1.343-3.461H5.017l-1.344 3.46H0L6.57 3.522zm4.132 9.959L8.453 7.687 6.205 13.48H10.7z", fill: "#000000", evenOdd: true }
    ]
  },
  google: {
    shapes: [
      { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z", fill: "#3186FF" },
      { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z", fill: "gradient:0" },
      { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z", fill: "gradient:1" },
      { d: "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z", fill: "gradient:2" }
    ],
    gradients: [
      { x1: "7", y1: "15.5", x2: "11", y2: "12", userSpace: true, stops: [{ offset: "0", color: "#08B962" }, { offset: "1", color: "#08B962", opacity: "0" }] },
      { x1: "8", y1: "5.5", x2: "11.5", y2: "11", userSpace: true, stops: [{ offset: "0", color: "#F94543" }, { offset: "1", color: "#F94543", opacity: "0" }] },
      { x1: "3.5", y1: "13.5", x2: "17.5", y2: "12", userSpace: true, stops: [{ offset: "0", color: "#FABC12" }, { offset: ".46", color: "#FABC12", opacity: "0" }] }
    ]
  },
  deepseek: {
    shapes: [
      { d: "M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 01-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 00-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 01-.465.137 9.597 9.597 0 00-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 001.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 011.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614zm1-6.44a.306.306 0 01.415-.287.302.302 0 01.2.288.306.306 0 01-.31.307.303.303 0 01-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 01-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 01.016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 01-.254-.078c-.11-.054-.2-.19-.114-.358.028-.054.16-.186.192-.21.356-.202.767-.136 1.146.016.352.144.618.408 1.001.782.391.451.462.576.685.914.176.265.336.537.445.848.067.195-.019.354-.25.452z", fill: "#4D6BFE" }
    ]
  },
  qwen: {
    shapes: [
      { d: "M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z", fill: "#082dff" }
    ]
  },
  kimi: {
    shapes: [
      { d: "M21.846 0a1.923 1.923 0 110 3.846H20.15a.226.226 0 01-.227-.226V1.923C19.923.861 20.784 0 21.846 0z", fill: "#1783FF" },
      { d: "M11.065 11.199l7.257-7.2c.137-.136.06-.41-.116-.41H14.3a.164.164 0 00-.117.051l-7.82 7.756c-.122.12-.302.013-.302-.179V3.82c0-.127-.083-.23-.185-.23H3.186c-.103 0-.186.103-.186.23V19.77c0 .128.083.23.186.23h2.69c.103 0 .186-.102.186-.23v-3.25c0-.069.025-.135.069-.178l2.424-2.406a.158.158 0 01.205-.023l6.484 4.772a7.677 7.677 0 003.453 1.283c.108.012.2-.095.2-.23v-3.06c0-.117-.07-.212-.164-.227a5.028 5.028 0 01-2.027-.807l-5.613-4.064c-.117-.078-.132-.279-.028-.381z", fill: "#000000" }
    ]
  },
  zhipu: {
    shapes: [
      { d: "M11.991 23.503a.24.24 0 00-.244.248.24.24 0 00.244.249.24.24 0 00.245-.249.24.24 0 00-.22-.247l-.025-.001zM9.671 5.365a1.697 1.697 0 011.099 2.132l-.071.172-.016.04-.018.054c-.07.16-.104.32-.104.498-.035.71.47 1.279 1.186 1.314h.366c1.309.053 2.338 1.173 2.286 2.523-.052 1.332-1.152 2.38-2.478 2.327h-.174c-.715.018-1.274.64-1.239 1.368 0 .124.018.23.053.337.209.373.54.658.96.8.75.23 1.517-.125 1.9-.782l.018-.035c.402-.64 1.17-.96 1.92-.711.854.284 1.378 1.226 1.099 2.167a1.661 1.661 0 01-2.077 1.102 1.711 1.711 0 01-.907-.711l-.017-.035c-.2-.323-.463-.58-.851-.711l-.056-.018a1.646 1.646 0 00-1.954.746 1.66 1.66 0 01-1.065.764 1.677 1.677 0 01-1.989-1.279c-.209-.906.332-1.83 1.257-2.043a1.51 1.51 0 01.296-.035h.018c.68-.071 1.151-.622 1.116-1.333a1.307 1.307 0 00-.227-.693 2.515 2.515 0 01-.366-1.403 2.39 2.39 0 01.366-1.208c.14-.195.21-.444.227-.693.018-.71-.506-1.261-1.186-1.332l-.07-.018a1.43 1.43 0 01-.299-.07l-.05-.019a1.7 1.7 0 01-1.047-2.114 1.68 1.68 0 012.094-1.101zm-5.575 10.11c.26-.264.639-.367.994-.27.355.096.633.379.728.74.095.362-.007.748-.267 1.013-.402.41-1.053.41-1.455 0a1.062 1.062 0 010-1.482zm14.845-.294c.359-.09.738.024.992.297.254.274.344.665.237 1.025-.107.36-.396.634-.756.718-.551.128-1.1-.22-1.23-.781a1.05 1.05 0 01.757-1.26zm-.064-4.39c.314.32.49.753.49 1.206 0 .452-.176.886-.49 1.206-.315.32-.74.5-1.185.5-.444 0-.87-.18-1.184-.5a1.727 1.727 0 010-2.412 1.654 1.654 0 012.369 0zm-11.243.163c.364.484.447 1.128.218 1.691a1.665 1.665 0 01-2.188.923c-.855-.36-1.26-1.358-.907-2.228a1.68 1.68 0 011.33-1.038c.593-.08 1.183.169 1.547.652zm11.545-4.221c.368 0 .708.2.892.524.184.324.184.724 0 1.048a1.026 1.026 0 01-.892.524c-.568 0-1.03-.47-1.03-1.048 0-.579.462-1.048 1.03-1.048zm-14.358 0c.368 0 .707.2.891.524.184.324.184.724 0 1.048a1.026 1.026 0 01-.891.524c-.569 0-1.03-.47-1.03-1.048 0-.579.461-1.048 1.03-1.048zm10.031-1.475c.925 0 1.675.764 1.675 1.706s-.75 1.705-1.675 1.705-1.674-.763-1.674-1.705c0-.942.75-1.706 1.674-1.706zm-2.626-.684c.362-.082.653-.356.761-.718a1.062 1.062 0 00-.238-1.028 1.017 1.017 0 00-.996-.294c-.547.14-.881.7-.752 1.257.13.558.675.907 1.225.783zm0 16.876c.359-.087.644-.36.75-.72a1.062 1.062 0 00-.237-1.019 1.018 1.018 0 00-.985-.301 1.037 1.037 0 00-.762.717c-.108.361-.017.754.239 1.028.245.263.606.377.953.305l.043-.01zM17.19 3.5a.631.631 0 00.628-.64c0-.355-.279-.64-.628-.64a.631.631 0 00-.628.64c0 .355.28.64.628.64zm-10.38 0a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64a.631.631 0 00-.628.64c0 .355.279.64.628.64zm-5.182 7.852a.631.631 0 00-.628.64c0 .354.28.639.628.639a.63.63 0 00.627-.606l.001-.034a.62.62 0 00-.628-.64zm5.182 9.13a.631.631 0 00-.628.64c0 .355.279.64.628.64a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64zm10.38.018a.631.631 0 00-.628.64c0 .355.28.64.628.64a.631.631 0 00.628-.64c0-.355-.279-.64-.628-.64zm5.182-9.148a.631.631 0 00-.628.64c0 .354.279.639.628.639a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64zm-.384-4.992a.24.24 0 00.244-.249.24.24 0 00-.244-.249.24.24 0 00-.244.249c0 .142.122.249.244.249zM11.991.497a.24.24 0 00.245-.248A.24.24 0 0011.99 0a.24.24 0 00-.244.249c0 .133.108.236.223.247l.021.001zM2.011 6.36a.24.24 0 00.245-.249.24.24 0 00-.244-.249.24.24 0 00-.244.249.24.24 0 00.244.249zm0 11.263a.24.24 0 00-.243.248.24.24 0 00.244.249.24.24 0 00.244-.249.252.252 0 00-.244-.248zm19.995-.018a.24.24 0 00-.245.248.24.24 0 00.245.25.24.24 0 00.244-.25.252.252 0 00-.244-.248z", fill: "#3859FF" }
    ]
  },
  doubao: {
    shapes: [
      { d: "M5.31 15.756c.172-3.75 1.883-5.999 2.549-6.739-3.26 2.058-5.425 5.658-6.358 8.308v1.12C1.501 21.513 4.226 24 7.59 24a6.59 6.59 0 002.2-.375c.353-.12.7-.248 1.039-.378.913-.899 1.65-1.91 2.243-2.992-4.877 2.431-7.974.072-7.763-4.5l.002.001z", fill: "#1E37FC" },
      { d: "M22.57 10.283c-1.212-.901-4.109-2.404-7.397-2.8.295 3.792.093 8.766-2.1 12.773a12.782 12.782 0 01-2.244 2.992c3.764-1.448 6.746-3.457 8.596-5.219 2.82-2.683 3.353-5.178 3.361-6.66a2.737 2.737 0 00-.216-1.084v-.002z", fill: "#37E1BE" },
      { d: "M14.303 1.867C12.955.7 11.248 0 9.39 0 7.532 0 5.883.677 4.545 1.807 2.791 3.29 1.627 5.557 1.5 8.125v9.201c.932-2.65 3.097-6.25 6.357-8.307.5-.318 1.025-.595 1.569-.829 1.883-.801 3.878-.932 5.746-.706-.222-2.83-.718-5.002-.87-5.617h.001z", fill: "#A569FF" },
      { d: "M17.305 4.961a199.47 199.47 0 01-1.08-1.094c-.202-.213-.398-.419-.586-.622l-1.333-1.378c.151.615.648 2.786.869 5.617 3.288.395 6.185 1.898 7.396 2.8-1.306-1.275-3.475-3.487-5.266-5.323z", fill: "#1E37FC" }
    ]
  },
  minimax: {
    shapes: [
      { d: "M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z", fill: "gradient:0" }
    ],
    gradients: [
      { x1: "0%", y1: "50.057%", x2: "100.182%", y2: "50.057%", stops: [{ offset: "0%", color: "#E2167E" }, { offset: "100%", color: "#FE603C" }] }
    ]
  },
  ollama: {
    shapes: [
      { d: "M7.905 1.09c.216.085.411.225.588.41.295.306.544.744.734 1.263.191.522.315 1.1.362 1.68a5.054 5.054 0 012.049-.636l.051-.004c.87-.07 1.73.087 2.48.474.101.053.2.11.297.17.05-.569.172-1.134.36-1.644.19-.52.439-.957.733-1.264a1.67 1.67 0 01.589-.41c.257-.1.53-.118.796-.042.401.114.745.368 1.016.737.248.337.434.769.561 1.287.23.934.27 2.163.115 3.645l.053.04.026.019c.757.576 1.284 1.397 1.563 2.35.435 1.487.216 3.155-.534 4.088l-.018.021.002.003c.417.762.67 1.567.724 2.4l.002.03c.064 1.065-.2 2.137-.814 3.19l-.007.01.01.024c.472 1.157.62 2.322.438 3.486l-.006.039a.651.651 0 01-.747.536.648.648 0 01-.54-.742c.167-1.033.01-2.069-.48-3.123a.643.643 0 01.04-.617l.004-.006c.604-.924.854-1.83.8-2.72-.046-.779-.325-1.544-.8-2.273a.644.644 0 01.18-.886l.009-.006c.243-.159.467-.565.58-1.12a4.229 4.229 0 00-.095-1.974c-.205-.7-.58-1.284-1.105-1.683-.595-.454-1.383-.673-2.38-.61a.653.653 0 01-.632-.371c-.314-.665-.772-1.141-1.343-1.436a3.288 3.288 0 00-1.772-.332c-1.245.099-2.343.801-2.67 1.686a.652.652 0 01-.61.425c-1.067.002-1.893.252-2.497.703-.522.39-.878.935-1.066 1.588a4.07 4.07 0 00-.068 1.886c.112.558.331 1.02.582 1.269l.008.007c.212.207.257.53.109.785-.36.622-.629 1.549-.673 2.44-.05 1.018.186 1.902.719 2.536l.016.019a.643.643 0 01.095.69c-.576 1.236-.753 2.252-.562 3.052a.652.652 0 01-1.269.298c-.243-1.018-.078-2.184.473-3.498l.014-.035-.008-.012a4.339 4.339 0 01-.598-1.309l-.005-.019a5.764 5.764 0 01-.177-1.785c.044-.91.278-1.842.622-2.59l.012-.026-.002-.002c-.293-.418-.51-.953-.63-1.545l-.005-.024a5.352 5.352 0 01.093-2.49c.262-.915.777-1.701 1.536-2.269.06-.045.123-.09.186-.132-.159-1.493-.119-2.73.112-3.67.127-.518.314-.95.562-1.287.27-.368.614-.622 1.015-.737.266-.076.54-.059.797.042zm4.116 9.09c.936 0 1.8.313 2.446.855.63.527 1.005 1.235 1.005 1.94 0 .888-.406 1.58-1.133 2.022-.62.375-1.451.557-2.403.557-1.009 0-1.871-.259-2.493-.734-.617-.47-.963-1.13-.963-1.845 0-.707.398-1.417 1.056-1.946.668-.537 1.55-.849 2.485-.849zm0 .896a3.07 3.07 0 00-1.916.65c-.461.37-.722.835-.722 1.25 0 .428.21.829.61 1.134.455.347 1.124.548 1.943.548.799 0 1.473-.147 1.932-.426.463-.28.7-.686.7-1.257 0-.423-.246-.89-.683-1.256-.484-.405-1.14-.643-1.864-.643zm.662 1.21l.004.004c.12.151.095.37-.056.49l-.292.23v.446a.375.375 0 01-.376.373.375.375 0 01-.376-.373v-.46l-.271-.218a.347.347 0 01-.052-.49.353.353 0 01.494-.051l.215.172.22-.174a.353.353 0 01.49.051zm-5.04-1.919c.478 0 .867.39.867.871a.87.87 0 01-.868.871.87.87 0 01-.867-.87.87.87 0 01.867-.872zm8.706 0c.48 0 .868.39.868.871a.87.87 0 01-.868.871.87.87 0 01-.867-.87.87.87 0 01.867-.872zM7.44 2.3l-.003.002a.659.659 0 00-.285.238l-.005.006c-.138.189-.258.467-.348.832-.17.692-.216 1.631-.124 2.782.43-.128.899-.208 1.404-.237l.01-.001.019-.034c.046-.082.095-.161.148-.239.123-.771.022-1.692-.253-2.444-.134-.364-.297-.65-.453-.813a.628.628 0 00-.107-.09L7.44 2.3zm9.174.04l-.002.001a.628.628 0 00-.107.09c-.156.163-.32.45-.453.814-.29.794-.387 1.776-.23 2.572l.058.097.008.014h.03a5.184 5.184 0 011.466.212c.086-1.124.038-2.043-.128-2.722-.09-.365-.21-.643-.349-.832l-.004-.006a.659.659 0 00-.285-.239h-.004z", fill: "#000000", evenOdd: true }
    ]
  },
  meta: {
    shapes: [
      { d: "M6.897 4h-.024l-.031 2.615h.022c1.715 0 3.046 1.357 5.94 6.246l.175.297.012.02 1.62-2.438-.012-.019a48.763 48.763 0 00-1.098-1.716 28.01 28.01 0 00-1.175-1.629C10.413 4.932 8.812 4 6.896 4z", fill: "gradient:0" },
      { d: "M6.873 4C4.95 4.01 3.247 5.258 2.02 7.17a4.352 4.352 0 00-.01.017l2.254 1.231.011-.017c.718-1.083 1.61-1.774 2.568-1.785h.021L6.896 4h-.023z", fill: "gradient:1" },
      { d: "M2.019 7.17l-.011.017C1.2 8.447.598 9.995.274 11.664l-.005.022 2.534.6.004-.022c.27-1.467.786-2.828 1.456-3.845l.011-.017L2.02 7.17z", fill: "gradient:2" },
      { d: "M2.807 12.264l-2.533-.6-.005.022c-.177.918-.267 1.851-.269 2.786v.023l2.598.233v-.023a12.591 12.591 0 01.21-2.44z", fill: "gradient:3" },
      { d: "M2.677 15.537a5.462 5.462 0 01-.079-.813v-.022L0 14.468v.024a8.89 8.89 0 00.146 1.652l2.535-.585a4.106 4.106 0 01-.004-.022z", fill: "gradient:4" },
      { d: "M3.27 16.89c-.284-.31-.484-.756-.589-1.328l-.004-.021-2.535.585.004.021c.192 1.01.568 1.85 1.106 2.487l.014.017 2.018-1.745a2.106 2.106 0 01-.015-.016z", fill: "gradient:5" },
      { d: "M10.78 9.654c-1.528 2.35-2.454 3.825-2.454 3.825-2.035 3.2-2.739 3.917-3.871 3.917a1.545 1.545 0 01-1.186-.508l-2.017 1.744.014.017C2.01 19.518 3.058 20 4.356 20c1.963 0 3.374-.928 5.884-5.33l1.766-3.13a41.283 41.283 0 00-1.227-1.886z", fill: "#0082FB" },
      { d: "M13.502 5.946l-.016.016c-.4.43-.786.908-1.16 1.416.378.483.768 1.024 1.175 1.63.48-.743.928-1.345 1.367-1.807l.016-.016-1.382-1.24z", fill: "gradient:6" },
      { d: "M20.918 5.713C19.853 4.633 18.583 4 17.225 4c-1.432 0-2.637.787-3.723 1.944l-.016.016 1.382 1.24.016-.017c.715-.747 1.408-1.12 2.176-1.12.826 0 1.6.39 2.27 1.075l.015.016 1.589-1.425-.016-.016z", fill: "#0082FB" },
      { d: "M23.998 14.125c-.06-3.467-1.27-6.566-3.064-8.396l-.016-.016-1.588 1.424.015.016c1.35 1.392 2.277 3.98 2.361 6.971v.023h2.292v-.022z", fill: "gradient:7" },
      { d: "M23.998 14.15v-.023h-2.292v.022c.004.14.006.282.006.424 0 .815-.121 1.474-.368 1.95l-.011.022 1.708 1.782.013-.02c.62-.96.946-2.293.946-3.91 0-.083 0-.165-.002-.247z", fill: "gradient:8" },
      { d: "M21.344 16.52l-.011.02c-.214.402-.519.67-.917.787l.778 2.462a3.493 3.493 0 00.438-.182 3.558 3.558 0 001.366-1.218l.044-.065.012-.02-1.71-1.784z", fill: "gradient:9" },
      { d: "M19.92 17.393c-.262 0-.492-.039-.718-.14l-.798 2.522c.449.153.927.222 1.46.222.492 0 .943-.073 1.352-.215l-.78-2.462c-.167.05-.341.075-.517.073z", fill: "gradient:10" },
      { d: "M18.323 16.534l-.014-.017-1.836 1.914.016.017c.637.682 1.246 1.105 1.937 1.337l.797-2.52c-.291-.125-.573-.353-.9-.731z", fill: "gradient:11" },
      { d: "M18.309 16.515c-.55-.642-1.232-1.712-2.303-3.44l-1.396-2.336-.011-.02-1.62 2.438.012.02.989 1.668c.959 1.61 1.74 2.774 2.493 3.585l.016.016 1.834-1.914a2.353 2.353 0 01-.014-.017z", fill: "gradient:12" }
    ],
    gradients: [
      { x1: "75.897%", y1: "89.199%", x2: "26.312%", y2: "12.194%", stops: [{ offset: ".06%", color: "#0867DF" }, { offset: "45.39%", color: "#0668E1" }, { offset: "85.91%", color: "#0064E0" }] },
      { x1: "21.67%", y1: "75.874%", x2: "97.068%", y2: "23.985%", stops: [{ offset: "13.23%", color: "#0064DF" }, { offset: "99.88%", color: "#0064E0" }] },
      { x1: "38.263%", y1: "89.127%", x2: "60.895%", y2: "16.131%", stops: [{ offset: "1.47%", color: "#0072EC" }, { offset: "68.81%", color: "#0064DF" }] },
      { x1: "47.032%", y1: "90.19%", x2: "52.15%", y2: "15.745%", stops: [{ offset: "7.31%", color: "#007CF6" }, { offset: "99.43%", color: "#0072EC" }] },
      { x1: "52.155%", y1: "58.301%", x2: "47.591%", y2: "37.004%", stops: [{ offset: "7.31%", color: "#007FF9" }, { offset: "100%", color: "#007CF6" }] },
      { x1: "37.689%", y1: "12.502%", x2: "61.961%", y2: "63.624%", stops: [{ offset: "7.31%", color: "#007FF9" }, { offset: "100%", color: "#0082FB" }] },
      { x1: "34.808%", y1: "68.859%", x2: "62.313%", y2: "23.174%", stops: [{ offset: "27.99%", color: "#007FF8" }, { offset: "91.41%", color: "#0082FB" }] },
      { x1: "43.762%", y1: "6.235%", x2: "57.602%", y2: "98.514%", stops: [{ offset: "0%", color: "#0082FB" }, { offset: "99.95%", color: "#0081FA" }] },
      { x1: "60.055%", y1: "4.661%", x2: "39.88%", y2: "69.077%", stops: [{ offset: "6.19%", color: "#0081FA" }, { offset: "100%", color: "#0080F9" }] },
      { x1: "30.282%", y1: "59.32%", x2: "61.081%", y2: "33.244%", stops: [{ offset: "0%", color: "#027AF3" }, { offset: "100%", color: "#0080F9" }] },
      { x1: "20.433%", y1: "50.001%", x2: "82.112%", y2: "50.001%", stops: [{ offset: "0%", color: "#0377EF" }, { offset: "99.94%", color: "#0279F1" }] },
      { x1: "40.303%", y1: "35.298%", x2: "72.394%", y2: "57.811%", stops: [{ offset: ".19%", color: "#0471E9" }, { offset: "100%", color: "#0377EF" }] },
      { x1: "32.254%", y1: "19.719%", x2: "68.003%", y2: "84.908%", stops: [{ offset: "27.65%", color: "#0867DF" }, { offset: "100%", color: "#0471E9" }] }
    ]
  },
  mistral: {
    shapes: [
      { d: "M3.428 3.4h3.429v3.428H3.428V3.4zm13.714 0h3.43v3.428h-3.43V3.4z", fill: "gold" },
      { d: "M3.428 6.828h6.857v3.429H3.429V6.828zm10.286 0h6.857v3.429h-6.857V6.828z", fill: "#FFAF00" },
      { d: "M3.428 10.258h17.144v3.428H3.428v-3.428z", fill: "#FF8205" },
      { d: "M3.428 13.686h3.429v3.428H3.428v-3.428zm6.858 0h3.429v3.428h-3.429v-3.428zm6.856 0h3.43v3.428h-3.43v-3.428z", fill: "#FA500F" },
      { d: "M0 17.114h10.286v3.429H0v-3.429zm13.714 0H24v3.429H13.714v-3.429z", fill: "#E10500" }
    ]
  },
  xai: {
    shapes: [
      { d: "M6.469 8.776L16.512 23h-4.464L2.005 8.776H6.47zm-.004 7.9l2.233 3.164L6.467 23H2l4.465-6.324zM22 2.582V23h-3.659V7.764L22 2.582zM22 1l-9.952 14.095-2.233-3.163L17.533 1H22z", fill: "#000000", evenOdd: true }
    ]
  },
  baichuan: {
    shapes: [
      { d: "M7.333 2h-3.2l-2 4.333V17.8L0 22h5.2l2.028-4.2L7.333 2zm7.334 0h-5.2v20h5.2V2zM16.8 7.733H22V22h-5.2V7.733zM22 2h-5.2v4.133H22V2z", fill: "gradient:0" }
    ],
    gradients: [
      { x1: "17.764%", y1: "8.678%", x2: "100%", y2: "91.322%", stops: [{ offset: "0%", color: "#FEC13E" }, { offset: "100%", color: "#FF6933" }] }
    ]
  },
  stepfun: {
    shapes: [
      { d: "M22.012 0h1.032v.927H24v.968h-.956V3.78h-1.032V1.896h-1.878v-.97h1.878V0zM2.6 12.371V1.87h.969v10.502h-.97zm10.423.66h10.95v.918h-6.208v9.579h-4.742V13.03zM5.629 3.333v12.356H0v4.51h10.386V8L20.859 8l-.003-4.668-15.227.001z", fill: "gradient:0", evenOdd: true }
    ],
    gradients: [
      { x1: "1.646", y1: "1.916", x2: "18.342", y2: "22.091", userSpace: true, stops: [{ offset: "0", color: "#01A9FF" }, { offset: "1", color: "#0160FF" }] }
    ]
  },
  hunyuan: {
    shapes: [
      { circle: [12, 12, 12], fill: "#0055E9" },
      { d: "M12 0c.518 0 1.028.033 1.528.096A6.188 6.188 0 0112.12 12.28l-.12.001c-2.99 0-5.242 2.179-5.554 5.11-.223 2.086.353 4.412 2.242 6.146C3.672 22.1 0 17.479 0 12 0 5.373 5.373 0 12 0z", fill: "#A8DFF5" },
      { d: "M5.286 5a2.438 2.438 0 01.682 3.38c-3.962 5.966-3.215 10.743 2.648 15.136C3.636 22.056 0 17.452 0 12c0-1.787.39-3.482 1.09-5.006.253-.435.525-.872.817-1.311A2.438 2.438 0 015.286 5z", fill: "#0055E9" },
      { d: "M12.98.04c.272.021.543.053.81.093.583.106 1.117.254 1.538.44 6.638 2.927 8.07 10.052 1.748 15.642a4.125 4.125 0 01-5.822-.358c-1.51-1.706-1.3-4.184.357-5.822.858-.848 3.108-1.223 4.045-2.441 1.257-1.634 2.122-6.009-2.523-7.506L12.98.039z", fill: "#00BCFF" },
      { d: "M13.528.096A6.187 6.187 0 0112 12.281a5.75 5.75 0 00-1.71.255c.147-.905.595-1.784 1.321-2.501.858-.848 3.108-1.223 4.045-2.441 1.27-1.651 2.14-6.104-2.676-7.554.184.014.367.033.548.056z", fill: "#ECECEE" }
    ]
  },
  wenxin: {
    shapes: [
      { d: "M11.32 1.176a1.4 1.4 0 011.36 0l8.64 4.843c.421.234.68.67.68 1.141v9.68c0 .472-.259.908-.68 1.143l-8.64 4.84a1.4 1.4 0 01-1.36 0l-8.64-4.84A1.31 1.31 0 012 16.84V7.159c0-.471.259-.907.68-1.142l8.64-4.84zm7.42 13.839V8.227L12.002 12 12 19.551l6.059-3.394a1.31 1.31 0 00.68-1.142zM12.68 4.833a1.393 1.393 0 00-1.36 0L5.944 7.846c-.421.235-.68.67-.68 1.142v6.027c0 .47.259.905.68 1.142l2.795 1.566V11.09a1.546 1.546 0 00.221.79 1.527 1.527 0 01-.216-.834l.004-.094.02-.15.018-.084.017-.062.039-.117.062-.142.035-.065.081-.13.094-.122.084-.091.08-.075.125-.1.071-.048.134-.076 5.87-3.29-2.796-1.566z", fill: "gradient:0" },
      { d: "M12 11.088c0-.875-.73-1.584-1.631-1.584a1.66 1.66 0 00-.855.237c-.027.016-.055.033-.08.05a2.361 2.361 0 00-.123.093c-.022.02-.045.038-.066.059l-.048.045-.063.067c-.014.016-.028.031-.04.048a2.303 2.303 0 00-.094.125l-.042.069a1.7 1.7 0 00-.07.13l-.036.081a.764.764 0 00-.022.06c-.01.03-.02.058-.028.087l-.017.062a.883.883 0 00-.03.16c-.002.025-.007.05-.008.074a1.527 1.527 0 00.213.929c.302.508.85.792 1.414.792.277 0 .558-.068.814-.212l.815-.457v-.914L12 11.088z", fill: "#012F8D" }
    ],
    gradients: [
      { x1: "9.155%", y1: "75.177%", x2: "90.531%", y2: "25.028%", stops: [{ offset: "0%", color: "#0A51C3" }, { offset: "100%", color: "#23A4FB" }] }
    ]
  },
  siliconflow: {
    shapes: [
      { d: "M22.956 6.521H12.522c-.577 0-1.044.468-1.044 1.044v3.13c0 .577-.466 1.044-1.043 1.044H1.044c-.577 0-1.044.467-1.044 1.044v4.174C0 17.533.467 18 1.044 18h10.434c.577 0 1.044-.467 1.044-1.043v-3.13c0-.578.466-1.044 1.043-1.044h9.391c.577 0 1.044-.467 1.044-1.044V7.565c0-.576-.467-1.044-1.044-1.044z", fill: "#6E29F6", evenOdd: true }
    ]
  },
  openrouter: {
    shapes: [
      { d: "M18.654 3.87a5.087 5.087 0 110 10.174L23.7 19.09c.64.641.187 1.737-.72 1.737H8.48a8.479 8.479 0 010-16.958h10.175zM8.479 7.26a5.087 5.087 0 100 10.176 5.087 5.087 0 000-10.175z", fill: "#000000", evenOdd: true }
    ]
  }
};
var RULES = [
  ["deepseek", /deepseek/],
  ["anthropic", /claude|anthropic/],
  ["openai", /openai|chatgpt|(^|[^a-z0-9])(gpt|o[134])([^a-z0-9]|$)/],
  ["google", /gemini|gemma|googleapis|(^|[^a-z])google/],
  ["qwen", /qwen|qwq|dashscope|tongyi|alibaba|aliyun/],
  ["kimi", /kimi|moonshot/],
  ["zhipu", /zhipu|bigmodel|glm|(^|[^a-z])z\.ai/],
  ["doubao", /doubao|volces|volcengine/],
  ["minimax", /minimax|abab/],
  ["ollama", /ollama/],
  ["meta", /llama/],
  ["mistral", /mistral|mixtral|codestral|devstral|magistral/],
  ["xai", /grok|(^|[^a-z])x\.ai|(^|[^a-z])xai([^a-z]|$)/],
  ["baichuan", /baichuan/],
  ["stepfun", /stepfun|(^|[^a-z])step-\d/],
  ["hunyuan", /hunyuan|tencent/],
  ["wenxin", /ernie|wenxin|qianfan|baidu/],
  ["siliconflow", /siliconflow|siliconcloud/],
  ["openrouter", /openrouter/]
];
function providerMark(...hints) {
  for (const hint of hints) {
    const text = hint?.trim().toLowerCase();
    if (!text) continue;
    const found2 = RULES.find(([, rule]) => rule.test(text));
    if (found2) return found2[0];
  }
  return void 0;
}
function markInitials(name) {
  const words2 = name.trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = words2.length > 1 ? words2[0][0] + words2[1][0] : (words2[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/ui/src/provider-mark.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function ProviderMark({ name, hints = [] }) {
  const mark = providerMark(...hints, name);
  const id = (0, import_react6.useId)();
  const art = mark ? PROVIDER_MARKS[mark] : void 0;
  const paint = (fill2) => {
    const gradient = markGradient(fill2);
    return gradient === void 0 ? fill2 : `url(#${id}-${gradient})`;
  };
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "twui-provider-mark", "data-fallback": !art || void 0, "aria-hidden": "true", children: art ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("svg", { viewBox: "0 0 24 24", children: [
    art.gradients && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("defs", { children: art.gradients.map((gradient, i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("linearGradient", { id: `${id}-${i}`, x1: gradient.x1, y1: gradient.y1, x2: gradient.x2, y2: gradient.y2, gradientUnits: gradient.userSpace ? "userSpaceOnUse" : void 0, children: gradient.stops.map((stop, j) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("stop", { offset: stop.offset, stopColor: stop.color, stopOpacity: stop.opacity }, j)) }, i)) }),
    art.shapes.map((shape, i) => shape.circle ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("circle", { cx: shape.circle[0], cy: shape.circle[1], r: shape.circle[2], fill: paint(shape.fill) }, i) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: shape.d, fill: paint(shape.fill), fillRule: shape.evenOdd ? "evenodd" : void 0, clipRule: shape.evenOdd ? "evenodd" : void 0 }, i))
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: markInitials(name) }) });
}

// src/web/SidebarBrandIcon.tsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function SidebarBrandIcon({ size: size2 }) {
  const clip = (0, import_react7.useId)().replace(/:/g, "");
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("svg", { "data-teamwork-icon": "", width: size2, height: size2, viewBox: "0 0 400 400", role: "img", "aria-label": "DSH Teamwork", style: { flex: "none", display: "block" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("style", { children: `
        [data-teamwork-icon] {
          --teamwork-plate: #E5E7EB;
          --teamwork-sea: color-mix(in srgb, var(--teamwork-plate) 90%, #000000);
        }
        body[data-ds-dark-theme] [data-teamwork-icon] {
          --teamwork-plate: #1F2937;
          --teamwork-sea: color-mix(in srgb, var(--teamwork-plate) 90%, #FFFFFF);
        }
      ` }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("clipPath", { id: clip, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "40", y: "40", width: "320", height: "320", rx: "64" }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "40", y: "40", width: "320", height: "320", rx: "64", fill: "var(--teamwork-plate)" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("g", { clipPath: `url(#${clip})`, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("g", { transform: "translate(40 40) scale(0.8)", fill: "currentColor", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: BRAND_FLUKE }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: BRAND_SEA, fill: "var(--teamwork-sea)" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: BRAND_SURFACE }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: BRAND_SWELL })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "40", y: "40", width: "320", height: "320", rx: "64", fill: "none", stroke: "currentColor", strokeWidth: "24" })
  ] });
}

// src/web/TeamworkPanel.tsx
var import_react23 = require("react");

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/node_modules/.pnpm/qrcode-generator@2.0.4/node_modules/qrcode-generator/dist/qrcode.mjs
var qrcode = function(typeNumber, errorCorrectionLevel) {
  const PAD0 = 236;
  const PAD1 = 17;
  let _typeNumber = typeNumber;
  const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
  let _modules = null;
  let _moduleCount = 0;
  let _dataCache = null;
  const _dataList = [];
  const _this = {};
  const makeImpl = function(test, maskPattern) {
    _moduleCount = _typeNumber * 4 + 17;
    _modules = (function(moduleCount) {
      const modules = new Array(moduleCount);
      for (let row = 0; row < moduleCount; row += 1) {
        modules[row] = new Array(moduleCount);
        for (let col = 0; col < moduleCount; col += 1) {
          modules[row][col] = null;
        }
      }
      return modules;
    })(_moduleCount);
    setupPositionProbePattern(0, 0);
    setupPositionProbePattern(_moduleCount - 7, 0);
    setupPositionProbePattern(0, _moduleCount - 7);
    setupPositionAdjustPattern();
    setupTimingPattern();
    setupTypeInfo(test, maskPattern);
    if (_typeNumber >= 7) {
      setupTypeNumber(test);
    }
    if (_dataCache == null) {
      _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
    }
    mapData(_dataCache, maskPattern);
  };
  const setupPositionProbePattern = function(row, col) {
    for (let r = -1; r <= 7; r += 1) {
      if (row + r <= -1 || _moduleCount <= row + r) continue;
      for (let c = -1; c <= 7; c += 1) {
        if (col + c <= -1 || _moduleCount <= col + c) continue;
        if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
          _modules[row + r][col + c] = true;
        } else {
          _modules[row + r][col + c] = false;
        }
      }
    }
  };
  const getBestMaskPattern = function() {
    let minLostPoint = 0;
    let pattern = 0;
    for (let i = 0; i < 8; i += 1) {
      makeImpl(true, i);
      const lostPoint = QRUtil.getLostPoint(_this);
      if (i == 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        pattern = i;
      }
    }
    return pattern;
  };
  const setupTimingPattern = function() {
    for (let r = 8; r < _moduleCount - 8; r += 1) {
      if (_modules[r][6] != null) {
        continue;
      }
      _modules[r][6] = r % 2 == 0;
    }
    for (let c = 8; c < _moduleCount - 8; c += 1) {
      if (_modules[6][c] != null) {
        continue;
      }
      _modules[6][c] = c % 2 == 0;
    }
  };
  const setupPositionAdjustPattern = function() {
    const pos = QRUtil.getPatternPosition(_typeNumber);
    for (let i = 0; i < pos.length; i += 1) {
      for (let j = 0; j < pos.length; j += 1) {
        const row = pos[i];
        const col = pos[j];
        if (_modules[row][col] != null) {
          continue;
        }
        for (let r = -2; r <= 2; r += 1) {
          for (let c = -2; c <= 2; c += 1) {
            if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      }
    }
  };
  const setupTypeNumber = function(test) {
    const bits = QRUtil.getBCHTypeNumber(_typeNumber);
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
    }
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
    }
  };
  const setupTypeInfo = function(test, maskPattern) {
    const data = _errorCorrectionLevel << 3 | maskPattern;
    const bits = QRUtil.getBCHTypeInfo(data);
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      if (i < 6) {
        _modules[i][8] = mod;
      } else if (i < 8) {
        _modules[i + 1][8] = mod;
      } else {
        _modules[_moduleCount - 15 + i][8] = mod;
      }
    }
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      if (i < 8) {
        _modules[8][_moduleCount - i - 1] = mod;
      } else if (i < 9) {
        _modules[8][15 - i - 1 + 1] = mod;
      } else {
        _modules[8][15 - i - 1] = mod;
      }
    }
    _modules[_moduleCount - 8][8] = !test;
  };
  const mapData = function(data, maskPattern) {
    let inc = -1;
    let row = _moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;
    const maskFunc = QRUtil.getMaskFunction(maskPattern);
    for (let col = _moduleCount - 1; col > 0; col -= 2) {
      if (col == 6) col -= 1;
      while (true) {
        for (let c = 0; c < 2; c += 1) {
          if (_modules[row][col - c] == null) {
            let dark = false;
            if (byteIndex < data.length) {
              dark = (data[byteIndex] >>> bitIndex & 1) == 1;
            }
            const mask = maskFunc(row, col - c);
            if (mask) {
              dark = !dark;
            }
            _modules[row][col - c] = dark;
            bitIndex -= 1;
            if (bitIndex == -1) {
              byteIndex += 1;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || _moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  };
  const createBytes = function(buffer, rsBlocks) {
    let offset = 0;
    let maxDcCount = 0;
    let maxEcCount = 0;
    const dcdata = new Array(rsBlocks.length);
    const ecdata = new Array(rsBlocks.length);
    for (let r = 0; r < rsBlocks.length; r += 1) {
      const dcCount = rsBlocks[r].dataCount;
      const ecCount = rsBlocks[r].totalCount - dcCount;
      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);
      dcdata[r] = new Array(dcCount);
      for (let i = 0; i < dcdata[r].length; i += 1) {
        dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
      }
      offset += dcCount;
      const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
      const rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
      const modPoly = rawPoly.mod(rsPoly);
      ecdata[r] = new Array(rsPoly.getLength() - 1);
      for (let i = 0; i < ecdata[r].length; i += 1) {
        const modIndex = i + modPoly.getLength() - ecdata[r].length;
        ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
      }
    }
    let totalCodeCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalCodeCount += rsBlocks[i].totalCount;
    }
    const data = new Array(totalCodeCount);
    let index = 0;
    for (let i = 0; i < maxDcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < dcdata[r].length) {
          data[index] = dcdata[r][i];
          index += 1;
        }
      }
    }
    for (let i = 0; i < maxEcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < ecdata[r].length) {
          data[index] = ecdata[r][i];
          index += 1;
        }
      }
    }
    return data;
  };
  const createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
    const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
    const buffer = qrBitBuffer();
    for (let i = 0; i < dataList.length; i += 1) {
      const data = dataList[i];
      buffer.put(data.getMode(), 4);
      buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
      data.write(buffer);
    }
    let totalDataCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalDataCount += rsBlocks[i].dataCount;
    }
    if (buffer.getLengthInBits() > totalDataCount * 8) {
      throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
    }
    if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
      buffer.put(0, 4);
    }
    while (buffer.getLengthInBits() % 8 != 0) {
      buffer.putBit(false);
    }
    while (true) {
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD0, 8);
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD1, 8);
    }
    return createBytes(buffer, rsBlocks);
  };
  _this.addData = function(data, mode) {
    mode = mode || "Byte";
    let newData = null;
    switch (mode) {
      case "Numeric":
        newData = qrNumber(data);
        break;
      case "Alphanumeric":
        newData = qrAlphaNum(data);
        break;
      case "Byte":
        newData = qr8BitByte(data);
        break;
      case "Kanji":
        newData = qrKanji(data);
        break;
      default:
        throw "mode:" + mode;
    }
    _dataList.push(newData);
    _dataCache = null;
  };
  _this.isDark = function(row, col) {
    if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
      throw row + "," + col;
    }
    return _modules[row][col];
  };
  _this.getModuleCount = function() {
    return _moduleCount;
  };
  _this.make = function() {
    if (_typeNumber < 1) {
      let typeNumber2 = 1;
      for (; typeNumber2 < 40; typeNumber2++) {
        const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
        const buffer = qrBitBuffer();
        for (let i = 0; i < _dataList.length; i++) {
          const data = _dataList[i];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
          data.write(buffer);
        }
        let totalDataCount = 0;
        for (let i = 0; i < rsBlocks.length; i++) {
          totalDataCount += rsBlocks[i].dataCount;
        }
        if (buffer.getLengthInBits() <= totalDataCount * 8) {
          break;
        }
      }
      _typeNumber = typeNumber2;
    }
    makeImpl(false, getBestMaskPattern());
  };
  _this.createTableTag = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    let qrHtml = "";
    qrHtml += '<table style="';
    qrHtml += " border-width: 0px; border-style: none;";
    qrHtml += " border-collapse: collapse;";
    qrHtml += " padding: 0px; margin: " + margin + "px;";
    qrHtml += '">';
    qrHtml += "<tbody>";
    for (let r = 0; r < _this.getModuleCount(); r += 1) {
      qrHtml += "<tr>";
      for (let c = 0; c < _this.getModuleCount(); c += 1) {
        qrHtml += '<td style="';
        qrHtml += " border-width: 0px; border-style: none;";
        qrHtml += " border-collapse: collapse;";
        qrHtml += " padding: 0px; margin: 0px;";
        qrHtml += " width: " + cellSize + "px;";
        qrHtml += " height: " + cellSize + "px;";
        qrHtml += " background-color: ";
        qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
        qrHtml += ";";
        qrHtml += '"/>';
      }
      qrHtml += "</tr>";
    }
    qrHtml += "</tbody>";
    qrHtml += "</table>";
    return qrHtml;
  };
  _this.createSvgTag = function(cellSize, margin, alt, title) {
    let opts = {};
    if (typeof arguments[0] == "object") {
      opts = arguments[0];
      cellSize = opts.cellSize;
      margin = opts.margin;
      alt = opts.alt;
      title = opts.title;
    }
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    alt = typeof alt === "string" ? { text: alt } : alt || {};
    alt.text = alt.text || null;
    alt.id = alt.text ? alt.id || "qrcode-description" : null;
    title = typeof title === "string" ? { text: title } : title || {};
    title.text = title.text || null;
    title.id = title.text ? title.id || "qrcode-title" : null;
    const size2 = _this.getModuleCount() * cellSize + margin * 2;
    let c, mc, r, mr, qrSvg = "", rect;
    rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
    qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
    qrSvg += !opts.scalable ? ' width="' + size2 + 'px" height="' + size2 + 'px"' : "";
    qrSvg += ' viewBox="0 0 ' + size2 + " " + size2 + '" ';
    qrSvg += ' preserveAspectRatio="xMinYMin meet"';
    qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
    qrSvg += ">";
    qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
    qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
    qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
    qrSvg += '<path d="';
    for (r = 0; r < _this.getModuleCount(); r += 1) {
      mr = r * cellSize + margin;
      for (c = 0; c < _this.getModuleCount(); c += 1) {
        if (_this.isDark(r, c)) {
          mc = c * cellSize + margin;
          qrSvg += "M" + mc + "," + mr + rect;
        }
      }
    }
    qrSvg += '" stroke="transparent" fill="black"/>';
    qrSvg += "</svg>";
    return qrSvg;
  };
  _this.createDataURL = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size2 = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size2 - margin;
    return createDataURL(size2, size2, function(x, y) {
      if (min <= x && x < max && min <= y && y < max) {
        const c = Math.floor((x - min) / cellSize);
        const r = Math.floor((y - min) / cellSize);
        return _this.isDark(r, c) ? 0 : 1;
      } else {
        return 1;
      }
    });
  };
  _this.createImgTag = function(cellSize, margin, alt) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size2 = _this.getModuleCount() * cellSize + margin * 2;
    let img = "";
    img += "<img";
    img += ' src="';
    img += _this.createDataURL(cellSize, margin);
    img += '"';
    img += ' width="';
    img += size2;
    img += '"';
    img += ' height="';
    img += size2;
    img += '"';
    if (alt) {
      img += ' alt="';
      img += escapeXml(alt);
      img += '"';
    }
    img += "/>";
    return img;
  };
  const escapeXml = function(s) {
    let escaped = "";
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charAt(i);
      switch (c) {
        case "<":
          escaped += "&lt;";
          break;
        case ">":
          escaped += "&gt;";
          break;
        case "&":
          escaped += "&amp;";
          break;
        case '"':
          escaped += "&quot;";
          break;
        default:
          escaped += c;
          break;
      }
    }
    return escaped;
  };
  const _createHalfASCII = function(margin) {
    const cellSize = 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size2 = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size2 - margin;
    let y, x, r1, r2, p;
    const blocks = {
      "██": "█",
      "█ ": "▀",
      " █": "▄",
      "  ": " "
    };
    const blocksLastLineNoMargin = {
      "██": "▀",
      "█ ": "▀",
      " █": " ",
      "  ": " "
    };
    let ascii = "";
    for (y = 0; y < size2; y += 2) {
      r1 = Math.floor((y - min) / cellSize);
      r2 = Math.floor((y + 1 - min) / cellSize);
      for (x = 0; x < size2; x += 1) {
        p = "█";
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
          p = " ";
        }
        if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
          p += " ";
        } else {
          p += "█";
        }
        ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
      }
      ascii += "\n";
    }
    if (size2 % 2 && margin > 0) {
      return ascii.substring(0, ascii.length - size2 - 1) + Array(size2 + 1).join("▀");
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.createASCII = function(cellSize, margin) {
    cellSize = cellSize || 1;
    if (cellSize < 2) {
      return _createHalfASCII(margin);
    }
    cellSize -= 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size2 = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size2 - margin;
    let y, x, r, p;
    const white = Array(cellSize + 1).join("██");
    const black = Array(cellSize + 1).join("  ");
    let ascii = "";
    let line = "";
    for (y = 0; y < size2; y += 1) {
      r = Math.floor((y - min) / cellSize);
      line = "";
      for (x = 0; x < size2; x += 1) {
        p = 1;
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
          p = 0;
        }
        line += p ? white : black;
      }
      for (r = 0; r < cellSize; r += 1) {
        ascii += line + "\n";
      }
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.renderTo2dContext = function(context, cellSize) {
    cellSize = cellSize || 2;
    const length = _this.getModuleCount();
    for (let row = 0; row < length; row++) {
      for (let col = 0; col < length; col++) {
        context.fillStyle = _this.isDark(row, col) ? "black" : "white";
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
      }
    }
  };
  return _this;
};
qrcode.stringToBytes = function(s) {
  const bytes = [];
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    bytes.push(c & 255);
  }
  return bytes;
};
qrcode.createStringToBytes = function(unicodeData, numChars) {
  const unicodeMap = (function() {
    const bin = base64DecodeInputStream(unicodeData);
    const read = function() {
      const b = bin.read();
      if (b == -1) throw "eof";
      return b;
    };
    let count = 0;
    const unicodeMap2 = {};
    while (true) {
      const b0 = bin.read();
      if (b0 == -1) break;
      const b1 = read();
      const b2 = read();
      const b3 = read();
      const k = String.fromCharCode(b0 << 8 | b1);
      const v = b2 << 8 | b3;
      unicodeMap2[k] = v;
      count += 1;
    }
    if (count != numChars) {
      throw count + " != " + numChars;
    }
    return unicodeMap2;
  })();
  const unknownChar = "?".charCodeAt(0);
  return function(s) {
    const bytes = [];
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (c < 128) {
        bytes.push(c);
      } else {
        const b = unicodeMap[s.charAt(i)];
        if (typeof b == "number") {
          if ((b & 255) == b) {
            bytes.push(b);
          } else {
            bytes.push(b >>> 8);
            bytes.push(b & 255);
          }
        } else {
          bytes.push(unknownChar);
        }
      }
    }
    return bytes;
  };
};
var QRMode = {
  MODE_NUMBER: 1 << 0,
  MODE_ALPHA_NUM: 1 << 1,
  MODE_8BIT_BYTE: 1 << 2,
  MODE_KANJI: 1 << 3
};
var QRErrorCorrectionLevel = {
  L: 1,
  M: 0,
  Q: 3,
  H: 2
};
var QRMaskPattern = {
  PATTERN000: 0,
  PATTERN001: 1,
  PATTERN010: 2,
  PATTERN011: 3,
  PATTERN100: 4,
  PATTERN101: 5,
  PATTERN110: 6,
  PATTERN111: 7
};
var QRUtil = (function() {
  const PATTERN_POSITION_TABLE = [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];
  const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
  const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
  const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
  const _this = {};
  const getBCHDigit = function(data) {
    let digit = 0;
    while (data != 0) {
      digit += 1;
      data >>>= 1;
    }
    return digit;
  };
  _this.getBCHTypeInfo = function(data) {
    let d = data << 10;
    while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
      d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
    }
    return (data << 10 | d) ^ G15_MASK;
  };
  _this.getBCHTypeNumber = function(data) {
    let d = data << 12;
    while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
      d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
    }
    return data << 12 | d;
  };
  _this.getPatternPosition = function(typeNumber) {
    return PATTERN_POSITION_TABLE[typeNumber - 1];
  };
  _this.getMaskFunction = function(maskPattern) {
    switch (maskPattern) {
      case QRMaskPattern.PATTERN000:
        return function(i, j) {
          return (i + j) % 2 == 0;
        };
      case QRMaskPattern.PATTERN001:
        return function(i, j) {
          return i % 2 == 0;
        };
      case QRMaskPattern.PATTERN010:
        return function(i, j) {
          return j % 3 == 0;
        };
      case QRMaskPattern.PATTERN011:
        return function(i, j) {
          return (i + j) % 3 == 0;
        };
      case QRMaskPattern.PATTERN100:
        return function(i, j) {
          return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
        };
      case QRMaskPattern.PATTERN101:
        return function(i, j) {
          return i * j % 2 + i * j % 3 == 0;
        };
      case QRMaskPattern.PATTERN110:
        return function(i, j) {
          return (i * j % 2 + i * j % 3) % 2 == 0;
        };
      case QRMaskPattern.PATTERN111:
        return function(i, j) {
          return (i * j % 3 + (i + j) % 2) % 2 == 0;
        };
      default:
        throw "bad maskPattern:" + maskPattern;
    }
  };
  _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
    let a = qrPolynomial([1], 0);
    for (let i = 0; i < errorCorrectLength; i += 1) {
      a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
    }
    return a;
  };
  _this.getLengthInBits = function(mode, type) {
    if (1 <= type && type < 10) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 10;
        case QRMode.MODE_ALPHA_NUM:
          return 9;
        case QRMode.MODE_8BIT_BYTE:
          return 8;
        case QRMode.MODE_KANJI:
          return 8;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 27) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 12;
        case QRMode.MODE_ALPHA_NUM:
          return 11;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 10;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 41) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 14;
        case QRMode.MODE_ALPHA_NUM:
          return 13;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 12;
        default:
          throw "mode:" + mode;
      }
    } else {
      throw "type:" + type;
    }
  };
  _this.getLostPoint = function(qrcode2) {
    const moduleCount = qrcode2.getModuleCount();
    let lostPoint = 0;
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {
        let sameCount = 0;
        const dark = qrcode2.isDark(row, col);
        for (let r = -1; r <= 1; r += 1) {
          if (row + r < 0 || moduleCount <= row + r) {
            continue;
          }
          for (let c = -1; c <= 1; c += 1) {
            if (col + c < 0 || moduleCount <= col + c) {
              continue;
            }
            if (r == 0 && c == 0) {
              continue;
            }
            if (dark == qrcode2.isDark(row + r, col + c)) {
              sameCount += 1;
            }
          }
        }
        if (sameCount > 5) {
          lostPoint += 3 + sameCount - 5;
        }
      }
    }
    ;
    for (let row = 0; row < moduleCount - 1; row += 1) {
      for (let col = 0; col < moduleCount - 1; col += 1) {
        let count = 0;
        if (qrcode2.isDark(row, col)) count += 1;
        if (qrcode2.isDark(row + 1, col)) count += 1;
        if (qrcode2.isDark(row, col + 1)) count += 1;
        if (qrcode2.isDark(row + 1, col + 1)) count += 1;
        if (count == 0 || count == 4) {
          lostPoint += 3;
        }
      }
    }
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount - 6; col += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row, col + 1) && qrcode2.isDark(row, col + 2) && qrcode2.isDark(row, col + 3) && qrcode2.isDark(row, col + 4) && !qrcode2.isDark(row, col + 5) && qrcode2.isDark(row, col + 6)) {
          lostPoint += 40;
        }
      }
    }
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount - 6; row += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row + 1, col) && qrcode2.isDark(row + 2, col) && qrcode2.isDark(row + 3, col) && qrcode2.isDark(row + 4, col) && !qrcode2.isDark(row + 5, col) && qrcode2.isDark(row + 6, col)) {
          lostPoint += 40;
        }
      }
    }
    let darkCount = 0;
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount; row += 1) {
        if (qrcode2.isDark(row, col)) {
          darkCount += 1;
        }
      }
    }
    const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
    lostPoint += ratio * 10;
    return lostPoint;
  };
  return _this;
})();
var QRMath = (function() {
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i = 0; i < 8; i += 1) {
    EXP_TABLE[i] = 1 << i;
  }
  for (let i = 8; i < 256; i += 1) {
    EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i += 1) {
    LOG_TABLE[EXP_TABLE[i]] = i;
  }
  const _this = {};
  _this.glog = function(n) {
    if (n < 1) {
      throw "glog(" + n + ")";
    }
    return LOG_TABLE[n];
  };
  _this.gexp = function(n) {
    while (n < 0) {
      n += 255;
    }
    while (n >= 256) {
      n -= 255;
    }
    return EXP_TABLE[n];
  };
  return _this;
})();
var qrPolynomial = function(num, shift) {
  if (typeof num.length == "undefined") {
    throw num.length + "/" + shift;
  }
  const _num = (function() {
    let offset = 0;
    while (offset < num.length && num[offset] == 0) {
      offset += 1;
    }
    const _num2 = new Array(num.length - offset + shift);
    for (let i = 0; i < num.length - offset; i += 1) {
      _num2[i] = num[i + offset];
    }
    return _num2;
  })();
  const _this = {};
  _this.getAt = function(index) {
    return _num[index];
  };
  _this.getLength = function() {
    return _num.length;
  };
  _this.multiply = function(e) {
    const num2 = new Array(_this.getLength() + e.getLength() - 1);
    for (let i = 0; i < _this.getLength(); i += 1) {
      for (let j = 0; j < e.getLength(); j += 1) {
        num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
      }
    }
    return qrPolynomial(num2, 0);
  };
  _this.mod = function(e) {
    if (_this.getLength() - e.getLength() < 0) {
      return _this;
    }
    const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
    const num2 = new Array(_this.getLength());
    for (let i = 0; i < _this.getLength(); i += 1) {
      num2[i] = _this.getAt(i);
    }
    for (let i = 0; i < e.getLength(); i += 1) {
      num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
    }
    return qrPolynomial(num2, 0).mod(e);
  };
  return _this;
};
var QRRSBlock = (function() {
  const RS_BLOCK_TABLE = [
    // L
    // M
    // Q
    // H
    // 1
    [1, 26, 19],
    [1, 26, 16],
    [1, 26, 13],
    [1, 26, 9],
    // 2
    [1, 44, 34],
    [1, 44, 28],
    [1, 44, 22],
    [1, 44, 16],
    // 3
    [1, 70, 55],
    [1, 70, 44],
    [2, 35, 17],
    [2, 35, 13],
    // 4
    [1, 100, 80],
    [2, 50, 32],
    [2, 50, 24],
    [4, 25, 9],
    // 5
    [1, 134, 108],
    [2, 67, 43],
    [2, 33, 15, 2, 34, 16],
    [2, 33, 11, 2, 34, 12],
    // 6
    [2, 86, 68],
    [4, 43, 27],
    [4, 43, 19],
    [4, 43, 15],
    // 7
    [2, 98, 78],
    [4, 49, 31],
    [2, 32, 14, 4, 33, 15],
    [4, 39, 13, 1, 40, 14],
    // 8
    [2, 121, 97],
    [2, 60, 38, 2, 61, 39],
    [4, 40, 18, 2, 41, 19],
    [4, 40, 14, 2, 41, 15],
    // 9
    [2, 146, 116],
    [3, 58, 36, 2, 59, 37],
    [4, 36, 16, 4, 37, 17],
    [4, 36, 12, 4, 37, 13],
    // 10
    [2, 86, 68, 2, 87, 69],
    [4, 69, 43, 1, 70, 44],
    [6, 43, 19, 2, 44, 20],
    [6, 43, 15, 2, 44, 16],
    // 11
    [4, 101, 81],
    [1, 80, 50, 4, 81, 51],
    [4, 50, 22, 4, 51, 23],
    [3, 36, 12, 8, 37, 13],
    // 12
    [2, 116, 92, 2, 117, 93],
    [6, 58, 36, 2, 59, 37],
    [4, 46, 20, 6, 47, 21],
    [7, 42, 14, 4, 43, 15],
    // 13
    [4, 133, 107],
    [8, 59, 37, 1, 60, 38],
    [8, 44, 20, 4, 45, 21],
    [12, 33, 11, 4, 34, 12],
    // 14
    [3, 145, 115, 1, 146, 116],
    [4, 64, 40, 5, 65, 41],
    [11, 36, 16, 5, 37, 17],
    [11, 36, 12, 5, 37, 13],
    // 15
    [5, 109, 87, 1, 110, 88],
    [5, 65, 41, 5, 66, 42],
    [5, 54, 24, 7, 55, 25],
    [11, 36, 12, 7, 37, 13],
    // 16
    [5, 122, 98, 1, 123, 99],
    [7, 73, 45, 3, 74, 46],
    [15, 43, 19, 2, 44, 20],
    [3, 45, 15, 13, 46, 16],
    // 17
    [1, 135, 107, 5, 136, 108],
    [10, 74, 46, 1, 75, 47],
    [1, 50, 22, 15, 51, 23],
    [2, 42, 14, 17, 43, 15],
    // 18
    [5, 150, 120, 1, 151, 121],
    [9, 69, 43, 4, 70, 44],
    [17, 50, 22, 1, 51, 23],
    [2, 42, 14, 19, 43, 15],
    // 19
    [3, 141, 113, 4, 142, 114],
    [3, 70, 44, 11, 71, 45],
    [17, 47, 21, 4, 48, 22],
    [9, 39, 13, 16, 40, 14],
    // 20
    [3, 135, 107, 5, 136, 108],
    [3, 67, 41, 13, 68, 42],
    [15, 54, 24, 5, 55, 25],
    [15, 43, 15, 10, 44, 16],
    // 21
    [4, 144, 116, 4, 145, 117],
    [17, 68, 42],
    [17, 50, 22, 6, 51, 23],
    [19, 46, 16, 6, 47, 17],
    // 22
    [2, 139, 111, 7, 140, 112],
    [17, 74, 46],
    [7, 54, 24, 16, 55, 25],
    [34, 37, 13],
    // 23
    [4, 151, 121, 5, 152, 122],
    [4, 75, 47, 14, 76, 48],
    [11, 54, 24, 14, 55, 25],
    [16, 45, 15, 14, 46, 16],
    // 24
    [6, 147, 117, 4, 148, 118],
    [6, 73, 45, 14, 74, 46],
    [11, 54, 24, 16, 55, 25],
    [30, 46, 16, 2, 47, 17],
    // 25
    [8, 132, 106, 4, 133, 107],
    [8, 75, 47, 13, 76, 48],
    [7, 54, 24, 22, 55, 25],
    [22, 45, 15, 13, 46, 16],
    // 26
    [10, 142, 114, 2, 143, 115],
    [19, 74, 46, 4, 75, 47],
    [28, 50, 22, 6, 51, 23],
    [33, 46, 16, 4, 47, 17],
    // 27
    [8, 152, 122, 4, 153, 123],
    [22, 73, 45, 3, 74, 46],
    [8, 53, 23, 26, 54, 24],
    [12, 45, 15, 28, 46, 16],
    // 28
    [3, 147, 117, 10, 148, 118],
    [3, 73, 45, 23, 74, 46],
    [4, 54, 24, 31, 55, 25],
    [11, 45, 15, 31, 46, 16],
    // 29
    [7, 146, 116, 7, 147, 117],
    [21, 73, 45, 7, 74, 46],
    [1, 53, 23, 37, 54, 24],
    [19, 45, 15, 26, 46, 16],
    // 30
    [5, 145, 115, 10, 146, 116],
    [19, 75, 47, 10, 76, 48],
    [15, 54, 24, 25, 55, 25],
    [23, 45, 15, 25, 46, 16],
    // 31
    [13, 145, 115, 3, 146, 116],
    [2, 74, 46, 29, 75, 47],
    [42, 54, 24, 1, 55, 25],
    [23, 45, 15, 28, 46, 16],
    // 32
    [17, 145, 115],
    [10, 74, 46, 23, 75, 47],
    [10, 54, 24, 35, 55, 25],
    [19, 45, 15, 35, 46, 16],
    // 33
    [17, 145, 115, 1, 146, 116],
    [14, 74, 46, 21, 75, 47],
    [29, 54, 24, 19, 55, 25],
    [11, 45, 15, 46, 46, 16],
    // 34
    [13, 145, 115, 6, 146, 116],
    [14, 74, 46, 23, 75, 47],
    [44, 54, 24, 7, 55, 25],
    [59, 46, 16, 1, 47, 17],
    // 35
    [12, 151, 121, 7, 152, 122],
    [12, 75, 47, 26, 76, 48],
    [39, 54, 24, 14, 55, 25],
    [22, 45, 15, 41, 46, 16],
    // 36
    [6, 151, 121, 14, 152, 122],
    [6, 75, 47, 34, 76, 48],
    [46, 54, 24, 10, 55, 25],
    [2, 45, 15, 64, 46, 16],
    // 37
    [17, 152, 122, 4, 153, 123],
    [29, 74, 46, 14, 75, 47],
    [49, 54, 24, 10, 55, 25],
    [24, 45, 15, 46, 46, 16],
    // 38
    [4, 152, 122, 18, 153, 123],
    [13, 74, 46, 32, 75, 47],
    [48, 54, 24, 14, 55, 25],
    [42, 45, 15, 32, 46, 16],
    // 39
    [20, 147, 117, 4, 148, 118],
    [40, 75, 47, 7, 76, 48],
    [43, 54, 24, 22, 55, 25],
    [10, 45, 15, 67, 46, 16],
    // 40
    [19, 148, 118, 6, 149, 119],
    [18, 75, 47, 31, 76, 48],
    [34, 54, 24, 34, 55, 25],
    [20, 45, 15, 61, 46, 16]
  ];
  const qrRSBlock = function(totalCount, dataCount) {
    const _this2 = {};
    _this2.totalCount = totalCount;
    _this2.dataCount = dataCount;
    return _this2;
  };
  const _this = {};
  const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
    switch (errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default:
        return void 0;
    }
  };
  _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
    const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
    if (typeof rsBlock == "undefined") {
      throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
    }
    const length = rsBlock.length / 3;
    const list = [];
    for (let i = 0; i < length; i += 1) {
      const count = rsBlock[i * 3 + 0];
      const totalCount = rsBlock[i * 3 + 1];
      const dataCount = rsBlock[i * 3 + 2];
      for (let j = 0; j < count; j += 1) {
        list.push(qrRSBlock(totalCount, dataCount));
      }
    }
    return list;
  };
  return _this;
})();
var qrBitBuffer = function() {
  const _buffer = [];
  let _length = 0;
  const _this = {};
  _this.getBuffer = function() {
    return _buffer;
  };
  _this.getAt = function(index) {
    const bufIndex = Math.floor(index / 8);
    return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
  };
  _this.put = function(num, length) {
    for (let i = 0; i < length; i += 1) {
      _this.putBit((num >>> length - i - 1 & 1) == 1);
    }
  };
  _this.getLengthInBits = function() {
    return _length;
  };
  _this.putBit = function(bit) {
    const bufIndex = Math.floor(_length / 8);
    if (_buffer.length <= bufIndex) {
      _buffer.push(0);
    }
    if (bit) {
      _buffer[bufIndex] |= 128 >>> _length % 8;
    }
    _length += 1;
  };
  return _this;
};
var qrNumber = function(data) {
  const _mode = QRMode.MODE_NUMBER;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const data2 = _data;
    let i = 0;
    while (i + 2 < data2.length) {
      buffer.put(strToNum(data2.substring(i, i + 3)), 10);
      i += 3;
    }
    if (i < data2.length) {
      if (data2.length - i == 1) {
        buffer.put(strToNum(data2.substring(i, i + 1)), 4);
      } else if (data2.length - i == 2) {
        buffer.put(strToNum(data2.substring(i, i + 2)), 7);
      }
    }
  };
  const strToNum = function(s) {
    let num = 0;
    for (let i = 0; i < s.length; i += 1) {
      num = num * 10 + chatToNum(s.charAt(i));
    }
    return num;
  };
  const chatToNum = function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    }
    throw "illegal char :" + c;
  };
  return _this;
};
var qrAlphaNum = function(data) {
  const _mode = QRMode.MODE_ALPHA_NUM;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const s = _data;
    let i = 0;
    while (i + 1 < s.length) {
      buffer.put(
        getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
        11
      );
      i += 2;
    }
    if (i < s.length) {
      buffer.put(getCode(s.charAt(i)), 6);
    }
  };
  const getCode = function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    } else if ("A" <= c && c <= "Z") {
      return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
    } else {
      switch (c) {
        case " ":
          return 36;
        case "$":
          return 37;
        case "%":
          return 38;
        case "*":
          return 39;
        case "+":
          return 40;
        case "-":
          return 41;
        case ".":
          return 42;
        case "/":
          return 43;
        case ":":
          return 44;
        default:
          throw "illegal char :" + c;
      }
    }
  };
  return _this;
};
var qr8BitByte = function(data) {
  const _mode = QRMode.MODE_8BIT_BYTE;
  const _data = data;
  const _bytes = qrcode.stringToBytes(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _bytes.length;
  };
  _this.write = function(buffer) {
    for (let i = 0; i < _bytes.length; i += 1) {
      buffer.put(_bytes[i], 8);
    }
  };
  return _this;
};
var qrKanji = function(data) {
  const _mode = QRMode.MODE_KANJI;
  const _data = data;
  const stringToBytes2 = qrcode.stringToBytes;
  !(function(c, code2) {
    const test = stringToBytes2(c);
    if (test.length != 2 || (test[0] << 8 | test[1]) != code2) {
      throw "sjis not supported.";
    }
  })("友", 38726);
  const _bytes = stringToBytes2(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return ~~(_bytes.length / 2);
  };
  _this.write = function(buffer) {
    const data2 = _bytes;
    let i = 0;
    while (i + 1 < data2.length) {
      let c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
      if (33088 <= c && c <= 40956) {
        c -= 33088;
      } else if (57408 <= c && c <= 60351) {
        c -= 49472;
      } else {
        throw "illegal char at " + (i + 1) + "/" + c;
      }
      c = (c >>> 8 & 255) * 192 + (c & 255);
      buffer.put(c, 13);
      i += 2;
    }
    if (i < data2.length) {
      throw "illegal char at " + (i + 1);
    }
  };
  return _this;
};
var byteArrayOutputStream = function() {
  const _bytes = [];
  const _this = {};
  _this.writeByte = function(b) {
    _bytes.push(b & 255);
  };
  _this.writeShort = function(i) {
    _this.writeByte(i);
    _this.writeByte(i >>> 8);
  };
  _this.writeBytes = function(b, off, len) {
    off = off || 0;
    len = len || b.length;
    for (let i = 0; i < len; i += 1) {
      _this.writeByte(b[i + off]);
    }
  };
  _this.writeString = function(s) {
    for (let i = 0; i < s.length; i += 1) {
      _this.writeByte(s.charCodeAt(i));
    }
  };
  _this.toByteArray = function() {
    return _bytes;
  };
  _this.toString = function() {
    let s = "";
    s += "[";
    for (let i = 0; i < _bytes.length; i += 1) {
      if (i > 0) {
        s += ",";
      }
      s += _bytes[i];
    }
    s += "]";
    return s;
  };
  return _this;
};
var base64EncodeOutputStream = function() {
  let _buffer = 0;
  let _buflen = 0;
  let _length = 0;
  let _base64 = "";
  const _this = {};
  const writeEncoded = function(b) {
    _base64 += String.fromCharCode(encode(b & 63));
  };
  const encode = function(n) {
    if (n < 0) {
      throw "n:" + n;
    } else if (n < 26) {
      return 65 + n;
    } else if (n < 52) {
      return 97 + (n - 26);
    } else if (n < 62) {
      return 48 + (n - 52);
    } else if (n == 62) {
      return 43;
    } else if (n == 63) {
      return 47;
    } else {
      throw "n:" + n;
    }
  };
  _this.writeByte = function(n) {
    _buffer = _buffer << 8 | n & 255;
    _buflen += 8;
    _length += 1;
    while (_buflen >= 6) {
      writeEncoded(_buffer >>> _buflen - 6);
      _buflen -= 6;
    }
  };
  _this.flush = function() {
    if (_buflen > 0) {
      writeEncoded(_buffer << 6 - _buflen);
      _buffer = 0;
      _buflen = 0;
    }
    if (_length % 3 != 0) {
      const padlen = 3 - _length % 3;
      for (let i = 0; i < padlen; i += 1) {
        _base64 += "=";
      }
    }
  };
  _this.toString = function() {
    return _base64;
  };
  return _this;
};
var base64DecodeInputStream = function(str) {
  const _str = str;
  let _pos = 0;
  let _buffer = 0;
  let _buflen = 0;
  const _this = {};
  _this.read = function() {
    while (_buflen < 8) {
      if (_pos >= _str.length) {
        if (_buflen == 0) {
          return -1;
        }
        throw "unexpected end of file./" + _buflen;
      }
      const c = _str.charAt(_pos);
      _pos += 1;
      if (c == "=") {
        _buflen = 0;
        return -1;
      } else if (c.match(/^\s$/)) {
        continue;
      }
      _buffer = _buffer << 6 | decode(c.charCodeAt(0));
      _buflen += 6;
    }
    const n = _buffer >>> _buflen - 8 & 255;
    _buflen -= 8;
    return n;
  };
  const decode = function(c) {
    if (65 <= c && c <= 90) {
      return c - 65;
    } else if (97 <= c && c <= 122) {
      return c - 97 + 26;
    } else if (48 <= c && c <= 57) {
      return c - 48 + 52;
    } else if (c == 43) {
      return 62;
    } else if (c == 47) {
      return 63;
    } else {
      throw "c:" + c;
    }
  };
  return _this;
};
var gifImage = function(width, height) {
  const _width = width;
  const _height = height;
  const _data = new Array(width * height);
  const _this = {};
  _this.setPixel = function(x, y, pixel) {
    _data[y * _width + x] = pixel;
  };
  _this.write = function(out) {
    out.writeString("GIF87a");
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(128);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(255);
    out.writeByte(255);
    out.writeByte(255);
    out.writeString(",");
    out.writeShort(0);
    out.writeShort(0);
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(0);
    const lzwMinCodeSize = 2;
    const raster = getLZWRaster(lzwMinCodeSize);
    out.writeByte(lzwMinCodeSize);
    let offset = 0;
    while (raster.length - offset > 255) {
      out.writeByte(255);
      out.writeBytes(raster, offset, 255);
      offset += 255;
    }
    out.writeByte(raster.length - offset);
    out.writeBytes(raster, offset, raster.length - offset);
    out.writeByte(0);
    out.writeString(";");
  };
  const bitOutputStream = function(out) {
    const _out = out;
    let _bitLength = 0;
    let _bitBuffer = 0;
    const _this2 = {};
    _this2.write = function(data, length) {
      if (data >>> length != 0) {
        throw "length over";
      }
      while (_bitLength + length >= 8) {
        _out.writeByte(255 & (data << _bitLength | _bitBuffer));
        length -= 8 - _bitLength;
        data >>>= 8 - _bitLength;
        _bitBuffer = 0;
        _bitLength = 0;
      }
      _bitBuffer = data << _bitLength | _bitBuffer;
      _bitLength = _bitLength + length;
    };
    _this2.flush = function() {
      if (_bitLength > 0) {
        _out.writeByte(_bitBuffer);
      }
    };
    return _this2;
  };
  const getLZWRaster = function(lzwMinCodeSize) {
    const clearCode = 1 << lzwMinCodeSize;
    const endCode = (1 << lzwMinCodeSize) + 1;
    let bitLength = lzwMinCodeSize + 1;
    const table = lzwTable();
    for (let i = 0; i < clearCode; i += 1) {
      table.add(String.fromCharCode(i));
    }
    table.add(String.fromCharCode(clearCode));
    table.add(String.fromCharCode(endCode));
    const byteOut = byteArrayOutputStream();
    const bitOut = bitOutputStream(byteOut);
    bitOut.write(clearCode, bitLength);
    let dataIndex = 0;
    let s = String.fromCharCode(_data[dataIndex]);
    dataIndex += 1;
    while (dataIndex < _data.length) {
      const c = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      if (table.contains(s + c)) {
        s = s + c;
      } else {
        bitOut.write(table.indexOf(s), bitLength);
        if (table.size() < 4095) {
          if (table.size() == 1 << bitLength) {
            bitLength += 1;
          }
          table.add(s + c);
        }
        s = c;
      }
    }
    bitOut.write(table.indexOf(s), bitLength);
    bitOut.write(endCode, bitLength);
    bitOut.flush();
    return byteOut.toByteArray();
  };
  const lzwTable = function() {
    const _map = {};
    let _size = 0;
    const _this2 = {};
    _this2.add = function(key) {
      if (_this2.contains(key)) {
        throw "dup key:" + key;
      }
      _map[key] = _size;
      _size += 1;
    };
    _this2.size = function() {
      return _size;
    };
    _this2.indexOf = function(key) {
      return _map[key];
    };
    _this2.contains = function(key) {
      return typeof _map[key] != "undefined";
    };
    return _this2;
  };
  return _this;
};
var createDataURL = function(width, height, getPixel) {
  const gif = gifImage(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      gif.setPixel(x, y, getPixel(x, y));
    }
  }
  const b = byteArrayOutputStream();
  gif.write(b);
  const base64 = base64EncodeOutputStream();
  const bytes = b.toByteArray();
  for (let i = 0; i < bytes.length; i += 1) {
    base64.writeByte(bytes[i]);
  }
  base64.flush();
  return "data:image/gif;base64," + base64;
};
var qrcode_default = qrcode;
var stringToBytes = qrcode.stringToBytes;

// src/web/PersonAvatar.tsx
var import_react8 = require("react");

// src/web/team-icons.ts
var TEAM_ICON_STYLE = {
  size: 32,
  radius: 7,
  paper: "#F8F5EF"
};
var TEAM_ICON_ART = "tw:";
var circle = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;
var accent = (d, opacity = 1) => ({ d, tone: "accent", opacity });
var paper = (d, opacity) => ({ d, tone: "paper", opacity });
var TEAM_ICONS = [
  // Tide: a swell along the foot.
  { id: "tide", plate: "#1E2F6D", accent: "#E8A33D", shapes: [accent("M0 25C6 21 11 28 17 25S27 21 32 24V32H0Z", 0.9), paper("M0 21C7 17 12 24 19 21S28 17 32 19V23C27 21 24 25 18 26S6 21 0 26Z", 0.14)] },
  // Orbit: a ring passing the upper corner.
  { id: "orbit", plate: "#283C63", accent: "#7FD3F0", shapes: [accent(circle(30, 2, 11), 0.35), accent(circle(30, 2, 6), 0.6), paper(circle(5, 28, 3), 0.18)] },
  // Dunes: two hills, one behind the other.
  { id: "dunes", plate: "#6B4226", accent: "#E9C46A", shapes: [paper("M-2 32C4 22 12 22 18 32Z", 0.16), accent("M8 32C15 21 26 21 34 32Z", 0.85)] },
  // Grove: a canopy from the lower corner, and a seed.
  { id: "grove", plate: "#1F4D3A", accent: "#8FD1B5", shapes: [accent(circle(2, 31, 12), 0.75), paper(circle(27, 6, 2.6), 0.3)] },
  // Bloom: petals in two corners.
  { id: "bloom", plate: "#5A3A5E", accent: "#E9B8C8", shapes: [accent(circle(0, 0, 10), 0.7), accent(circle(32, 32, 10), 0.7), paper(circle(32, 0, 6), 0.14)] },
  // Ember: a band across the corner.
  { id: "ember", plate: "#7A2E3B", accent: "#FFD27A", shapes: [accent("M20 32L32 20V26L26 32Z", 0.9), paper("M12 32L32 12V17L17 32Z", 0.14)] },
  // Harbor: a sun setting at the edge.
  { id: "harbor", plate: "#0F5257", accent: "#F28E7B", shapes: [accent(circle(26, 30, 8), 0.85), paper("M0 29H32V32H0Z", 0.16)] },
  // Field: a grid of points in one corner.
  { id: "field", plate: "#334E68", accent: "#F6B26B", shapes: [22, 26, 30].flatMap((x) => [2, 6, 10].map((y) => accent(circle(x, y, 1), x === 22 && y === 10 ? 1 : 0.55))) },
  // Dawn: light rising from the upper corner.
  { id: "dawn", plate: "#A2441F", accent: "#FFD27A", shapes: [paper(circle(0, 0, 15), 0.12), accent(circle(0, 0, 9), 0.85)] },
  // Reef: rings overlapping at the foot.
  { id: "reef", plate: "#0E4D64", accent: "#9AD1D4", shapes: [accent(circle(8, 32, 8), 0.55), accent(circle(20, 33, 7), 0.8), paper(circle(28, 4, 2), 0.25)] },
  // Prism: facets in the lower corner.
  { id: "prism", plate: "#3B2F6B", accent: "#8FD1B5", shapes: [accent("M32 14L32 32L14 32Z", 0.7), paper("M32 22L32 32L22 32Z", 0.2)] },
  // Ink: a plain plate, the letters alone; stone rather than black, so it still reads on the dark theme.
  { id: "ink", plate: "#44403C", accent: "#E8A33D", shapes: [accent(circle(27, 27, 2), 1)] }
];
function teamInitials(name) {
  const words2 = name.trim().split(/\s+/).filter(Boolean);
  const letters = words2.length > 1 ? [...words2[0]][0] + [...words2[1]][0] : [...words2[0] ?? "?"][0] ?? "?";
  return letters.toUpperCase();
}
function teamIcon(icon, team2) {
  if (icon && !icon.startsWith(TEAM_ICON_ART)) return { kind: "image", src: icon };
  const chosen = icon ? TEAM_ICONS.find((art) => art.id === icon.slice(TEAM_ICON_ART.length)) : void 0;
  return { kind: "art", art: chosen ?? pickTeamIcon(team2.id), letters: teamInitials(team2.name) };
}
function pickTeamIcon(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619) >>> 0;
  return TEAM_ICONS[hash % TEAM_ICONS.length];
}

// src/web/person-avatars.ts
var PERSON_AVATAR_STYLE = {
  size: 32,
  paper: TEAM_ICON_STYLE.paper,
  faceOpacity: 0.2,
  hairOpacity: 0.5
};
var circle2 = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;
var FACE = "M5.5 33C5.6 28.6 8.2 26.2 11.8 25.2C8.9 23.1 7.1 19.5 7.4 14.6C7.8 8.5 12.5 4.6 18.3 4.6C23.5 4.6 26.2 8.3 26.1 12.7L28.2 17.1C28.5 17.7 28.1 18.2 27.5 18.3L26.6 18.5L27 19.8L26.3 20.4L26.8 21.5C26.6 23.1 25.5 24.1 23.5 24.3L21.5 24.6L21.6 27.4C23.3 28.9 25.6 30.4 28.2 33Z";
var HAIRS = {
  short: "M7.4 14.2C7.3 8.3 12.2 4.1 18.4 4.2C22.9 4.3 25.6 6.6 26.4 9.8C23.2 8.6 19.8 9.4 17.8 11.8C16.4 13.4 15.9 15.6 16.3 17.6L14.8 17.9C13.9 16.4 12.4 15.9 11.2 16.6C10.2 17.2 9.9 18.4 10.2 19.6L9 20.4C7.9 18.6 7.4 16.5 7.4 14.2Z",
  bun: circle2(7.6, 7.4, 3.6) + "M7.4 14.2C7.3 8.3 12.2 4.1 18.4 4.2C22.9 4.3 25.6 6.6 26.4 9.8C22.6 8.9 18.6 9.6 15.6 11.4C12.9 13 11.2 15.6 10.4 18.6L8.8 19.6C7.9 18 7.4 16.2 7.4 14.2Z",
  // Down the back.
  long: "M4.2 33C3.6 26.6 3.8 18.6 6 12.6C8.2 6.8 13 3.8 18.6 4C22.6 4.2 25.3 6.4 26.2 9.6C22.4 8.8 18.8 10 16.8 12.6C14.6 15.6 14 20.2 14.4 25C14.7 28.2 15.6 30.8 17 33Z"
};
var FACING = {
  right: "matrix(1.15 0 0 1.15 -5.5 -1.5)",
  left: "matrix(-1.15 0 0 1.15 37.5 -1.5)"
};
var HAIR_IDS = Object.keys(HAIRS);
var FACING_IDS = Object.keys(FACING);
var PERSON_FACE = "pf:";
var PERSON_AVATAR_COUNT = TEAM_ICONS.length * HAIR_IDS.length * FACING_IDS.length;
function pickPersonFace(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++)
    hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619) >>> 0;
  const rest = Math.floor(hash / TEAM_ICONS.length);
  return {
    plate: TEAM_ICONS[hash % TEAM_ICONS.length].id,
    hair: HAIR_IDS[rest % HAIR_IDS.length],
    facing: FACING_IDS[Math.floor(rest / HAIR_IDS.length) % FACING_IDS.length]
  };
}
function personFaceOf(image) {
  if (!image?.startsWith(PERSON_FACE)) return null;
  const [plate, hair, facing] = image.slice(PERSON_FACE.length).split(".");
  if (!TEAM_ICONS.some((icon) => icon.id === plate)) return null;
  if (!HAIR_IDS.includes(hair)) return null;
  if (!FACING_IDS.includes(facing)) return null;
  return { plate, hair, facing };
}
function personFaceArt(face) {
  const plate = TEAM_ICONS.find((icon) => icon.id === face.plate) ?? TEAM_ICONS[0];
  return {
    plate: plate.plate,
    accent: plate.accent,
    hair: HAIRS[face.hair],
    face: FACE,
    transform: FACING[face.facing]
  };
}
function personAvatar(image, seed) {
  if (image && !image.startsWith(PERSON_FACE)) return { kind: "image", src: image };
  const face = personFaceOf(image) ?? pickPersonFace(seed);
  return { kind: "art", face, art: personFaceArt(face) };
}
function personInitial(name, email) {
  return ([...name?.trim() || email?.trim() || "?"][0] ?? "?").toUpperCase();
}

// src/web/PersonAvatar.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function PersonAvatar({ id, name, email, image, size: size2 = 32 }) {
  const [failed, setFailed] = (0, import_react8.useState)(null);
  const box2 = { width: size2, height: size2, borderRadius: "50%", flex: "none", display: "block", overflow: "hidden" };
  const seed = id || email || name || "";
  const avatar = personAvatar(image, seed);
  if (avatar.kind === "image" && failed !== avatar.src) {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
      "img",
      {
        className: "twui-person-avatar",
        src: avatar.src,
        alt: "",
        "aria-hidden": "true",
        referrerPolicy: "no-referrer",
        loading: "lazy",
        onError: () => setFailed(avatar.src),
        style: { ...box2, objectFit: "cover" }
      }
    );
  }
  const art = avatar.kind === "art" ? avatar.art : personFaceArt(pickPersonFace(seed));
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("svg", { className: "twui-person-avatar", viewBox: `0 0 ${PERSON_AVATAR_STYLE.size} ${PERSON_AVATAR_STYLE.size}`, width: size2, height: size2, "aria-hidden": "true", style: box2, children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("rect", { width: PERSON_AVATAR_STYLE.size, height: PERSON_AVATAR_STYLE.size, fill: art.plate }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("g", { transform: art.transform, children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("path", { d: art.hair, fill: art.accent, opacity: PERSON_AVATAR_STYLE.hairOpacity }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("path", { d: art.face, fill: PERSON_AVATAR_STYLE.paper, opacity: PERSON_AVATAR_STYLE.faceOpacity })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
      "text",
      {
        x: "16",
        y: "16.5",
        textAnchor: "middle",
        dominantBaseline: "central",
        fill: PERSON_AVATAR_STYLE.paper,
        fontSize: 14,
        fontWeight: 600,
        style: { fontFamily: "inherit" },
        children: personInitial(name, email)
      }
    )
  ] });
}

// src/team-icon.ts
function accountImage(image, endpoint) {
  if (!image) return null;
  if (/^pf:[a-z][a-z0-9-]{0,39}\.(short|bun|long)\.(left|right)$/.test(image)) return image;
  if (/^\/api\/avatars\/[A-Za-z0-9_-]{1,32}$/.test(image)) return `${endpoint.replace(/\/+$/, "")}${image}`;
  try {
    return new URL(image).protocol === "https:" ? image : null;
  } catch {
    return null;
  }
}

// src/web/TeamIcon.tsx
var import_react9 = require("react");
var import_jsx_runtime11 = require("react/jsx-runtime");
var clips = 0;
function TeamIcon({ team: team2, size: size2 = 32 }) {
  const [broken, setBroken] = (0, import_react9.useState)(null);
  const face = teamIcon(broken === team2.icon ? null : team2.icon, team2);
  const shape = { width: size2, height: size2, borderRadius: "22%", flex: "none", display: "block" };
  if (face.kind === "image") {
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      "img",
      {
        className: "twui-team-icon",
        src: face.src,
        alt: "",
        "aria-hidden": "true",
        referrerPolicy: "no-referrer",
        style: { ...shape, objectFit: "cover" },
        onError: () => setBroken(team2.icon ?? null)
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TeamIconDrawing, { art: face.art, letters: face.letters, size: size2 });
}
function TeamIconDrawing({ art, letters, size: size2 }) {
  const [clip] = (0, import_react9.useState)(() => `twui-team-icon-${++clips}`);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("svg", { className: "twui-team-icon", width: size2, height: size2, viewBox: `0 0 ${TEAM_ICON_STYLE.size} ${TEAM_ICON_STYLE.size}`, "aria-hidden": "true", style: { flex: "none", display: "block" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("clipPath", { id: clip, children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("rect", { width: TEAM_ICON_STYLE.size, height: TEAM_ICON_STYLE.size, rx: TEAM_ICON_STYLE.radius }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("g", { clipPath: `url(#${clip})`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("rect", { width: TEAM_ICON_STYLE.size, height: TEAM_ICON_STYLE.size, fill: art.plate }),
      art.shapes.map((shape, i) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: shape.d, fill: shape.tone === "accent" ? art.accent : TEAM_ICON_STYLE.paper, opacity: shape.opacity }, i))
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      "text",
      {
        x: "50%",
        y: "50%",
        dominantBaseline: "central",
        textAnchor: "middle",
        fill: TEAM_ICON_STYLE.paper,
        fontSize: letters.length > 1 ? 12.5 : 15,
        fontWeight: 600,
        style: { fontFamily: "inherit" },
        children: letters
      }
    )
  ] });
}

// src/locale.ts
function pickLocale(tag) {
  return tag?.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}
function fill(template, values) {
  return values ? template.replace(/\{(\w+)\}/g, (whole, name) => name in values ? String(values[name]) : whole) : template;
}
function translator(catalogs2, locale) {
  return (key, values) => fill(catalogs2[locale][key], values);
}

// src/panel.ts
function localPanelOrigin(url) {
  return (url.protocol === "http:" || url.protocol === "https:") && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}
var MAX_PANEL_ATTACHMENT = 20 << 20;
var ROUTE_PREFIX = "/api/teamwork";

// src/web/api.ts
var HostUnreachable = class extends Error {
  constructor(reason, status) {
    super(reason);
    this.reason = reason;
    this.status = status;
  }
};
var base = ROUTE_PREFIX.slice(1) + "/";
var requestLocale;
function setRequestLocale(locale) {
  requestLocale = locale;
}
async function call(route, payload = {}) {
  let response;
  try {
    response = await fetch(base + route, {
      method: "POST",
      headers: { "content-type": "application/json", ...requestLocale ? { "x-teamwork-locale": requestLocale } : {} },
      body: JSON.stringify(payload),
      credentials: "same-origin"
    });
  } catch {
    throw new HostUnreachable("offline");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404 && !data) throw new HostUnreachable("not-loaded");
    if (data?.error) throw new Error(data.error);
    throw new HostUnreachable("status", response.status);
  }
  return data;
}
var TeamApiError = class extends Error {
  constructor(status, code2) {
    super(code2 || `HTTP ${status}`);
    this.status = status;
    this.code = code2;
  }
};
async function team(method, path, options = {}) {
  const answer = await call("team-api", {
    method,
    path,
    query: options.query ? new URLSearchParams(options.query).toString() : "",
    ...options.body === void 0 ? {} : { body: options.body }
  });
  if (answer.status >= 400) {
    const code2 = answer.body && typeof answer.body === "object" && typeof answer.body.error === "string" ? answer.body.error : "";
    throw new TeamApiError(answer.status, code2);
  }
  return answer.body;
}
async function attachKnowledge(teamId, documentId, file) {
  let response;
  try {
    response = await fetch(`${base}knowledge-attach?${new URLSearchParams({ team: teamId, document: documentId, name: file.name })}`, {
      method: "POST",
      headers: { "content-type": "application/octet-stream", ...requestLocale ? { "x-teamwork-locale": requestLocale } : {} },
      body: file,
      credentials: "same-origin"
    });
  } catch {
    throw new HostUnreachable("offline");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404 && !data) throw new HostUnreachable("not-loaded");
    if (typeof data?.code === "string") throw new TeamApiError(response.status, data.code);
    if (data?.error) throw new Error(data.error);
    throw new HostUnreachable("status", response.status);
  }
  return data;
}
var api = {
  selfUpdate: (target, refresh = false) => call("self-update", { target, refresh }),
  readAccess: () => call("access"),
  setAccess: (change) => call("set-access", { ...change }),
  saveSidebar: (preferences) => call("sidebar", { preferences }),
  summary: (teamId) => call("summary", { teamId }),
  teamUsage: (teamId, days = 30) => call("team-usage", { teamId, days }),
  profile: () => call("profile"),
  state: (sessionId) => call("state", { sessionId }),
  /** `manual`: no loopback return, so the page shows the code to paste, for a browser on another computer. */
  login: (manual = false) => call("login", manual ? { manual: true } : {}),
  authorize: (code2) => call("authorize", { code: code2 }),
  sync: () => call("sync"),
  syncKnowledge: () => call("knowledge-sync"),
  acknowledgeKnowledgeRecovery: (id) => call("knowledge-recovery-ack", { id }),
  logout: () => call("logout"),
  signOutPreview: () => call("sign-out-preview"),
  chooseKnowledgeSpace: (spaceId, synced2) => call("knowledge-space", { spaceId, synced: synced2 }),
  searchKnowledge: (teamId, query) => call("knowledge-search", { teamId, query }),
  team,
  /** Where this DSH serves a version for the panel's frame; the page's address names the frame's one parent. */
  artifactView: (teamId, artifactId, version) => call("artifact-view", { teamId, artifactId, version, parent: location.href }),
  knowledgeFiles: (teamId, documentId) => call("knowledge-files", { teamId, documentId }),
  knowledgeCopy: (teamId, documentId) => call("knowledge-copy", { teamId, documentId }),
  attachKnowledge,
  artifacts: (teamId, list, before) => call("team-artifacts", { teamId, list, ...before ? { before } : {} }),
  setWorkspace: (teamId, path) => call("workspace", { teamId, path }),
  setServer: (server2) => call("server", { server: server2 }),
  use: (sessionId, id) => call("use", { sessionId, id }),
  install: (id, version) => call("install", { id, version }),
  replacePlugin: (id, version) => call("replace-plugin", { id, version }),
  localPlugins: () => call("local-plugins"),
  uninstallPlugin: (teamId, id, name) => call("uninstall-plugin", { teamId, id, name }),
  setPluginEnabled: (name, enabled) => call("plugin-enabled", { name, enabled }),
  withdraw: (teamId, id) => call("withdraw", { teamId, id }),
  prepareShare: (teamId, name, version) => call("prepare-share", { teamId, name, version }),
  sharePlugin: (input) => call("share-plugin", { ...input }),
  discardShare: (previewId) => call("discard-share", { previewId }),
  localPresets: () => call("local-presets"),
  preparePresetShare: (teamId, localId) => call("prepare-preset-share", { teamId, localId }),
  sharePreset: (input) => call("share-preset", { ...input }),
  discardPresetShare: (previewId) => call("discard-preset-share", { previewId }),
  localSkills: () => call("local-skills"),
  localMcp: () => call("local-mcp"),
  prepareSkillShare: (teamId, localId) => call("prepare-skill-share", { teamId, localId }),
  shareSkill: (input) => call("share-skill", { ...input }),
  discardSkillShare: (previewId) => call("discard-skill-share", { previewId }),
  catalog: (teamId) => call("catalog", { teamId }),
  here: (teamId, id, keep) => call("here", { teamId, id, keep }),
  setOwnerPin: (pin) => call("owner-pin", { pin }),
  setNativeWeb: (enabled) => call("native-web", { enabled }),
  disconnectNativeWeb: () => call("native-web-disconnect"),
  pairPhone: () => call("pair-phone", {}),
  decidePhone: (id, accept) => call("decide-phone", { id, accept }),
  revokePhone: (id) => call("revoke-phone", { id })
};

// src/web/request-error.ts
function describe(t, error) {
  if (error instanceof HostUnreachable) {
    return error.reason === "offline" ? t("error.offline") : error.reason === "not-loaded" ? t("error.notLoaded") : t("error.status", { status: error.status ?? "" });
  }
  return error instanceof Error ? error.message : String(error ?? "");
}

// src/web/attention.ts
var import_react10 = require("react");

// src/web/attention-rules.ts
function attentionLevel({ actions, info }) {
  return actions > 0 ? "action" : info > 0 ? "info" : "none";
}
function sectionAttention(team2, key) {
  if (!team2) return { actions: 0, info: 0 };
  const { actions, fresh, extensions } = team2;
  switch (key) {
    case "loops":
      return { actions: actions.loops, info: 0 };
    case "members":
      return { actions: actions.joinRequests, info: 0 };
    case "knowledge":
      return { actions: actions.proposals, info: fresh.knowledgeMentions.count + fresh.knowledgeEdits.count };
    // An edition's own count under `artifacts` (a thread waiting on the member) is an action on the open section.
    case "artifacts":
      return { actions: typeof extensions.artifacts === "number" ? extensions.artifacts : 0, info: fresh.artifactShares.count };
    default:
      return { actions: typeof extensions[key] === "number" ? extensions[key] : 0, info: 0 };
  }
}
function actionCount(team2, keys) {
  let count = 0;
  for (const key of new Set(keys)) count += sectionAttention(team2, key).actions;
  return count;
}
function isNew(at, seen) {
  return !!at && seen !== void 0 && Date.parse(at) > (seen === null ? -Infinity : Date.parse(seen));
}

// src/web/attention.ts
function navSignal(a, key, t) {
  const summary = sectionAttention(a, key);
  const level = attentionLevel(summary);
  if (level === "none") return void 0;
  const label = [
    summary.actions && t(key === "loops" ? "nav.loopsWaiting" : "nav.review", { count: summary.actions }),
    summary.info && t(key === "artifacts" ? "nav.shared" : "nav.updates", { count: summary.info })
  ].filter(Boolean).join(" · ");
  return { level, label };
}
function waitsOn(a) {
  return actionCount(a, ["loops", "knowledge"]) > 0;
}
var REREAD_MS = 2e4;
var teams = /* @__PURE__ */ new Map();
var listeners = /* @__PURE__ */ new Set();
var timer;
var asked = 0;
var identity;
function clearAttention() {
  ++asked;
  teams = /* @__PURE__ */ new Map();
  listeners.forEach((listener) => listener());
}
function setAttentionIdentity(server2, revision, authenticated) {
  const next = authenticated ? `${server2}:${revision}` : "";
  if (identity === next) return;
  identity = next;
  clearAttention();
  if (authenticated) void refreshAttention();
}
function normalizeAttention(team2) {
  const area = (value) => ({
    count: value?.count ?? 0,
    through: value?.through ?? null,
    seen: value?.seen ?? null,
    // Missing lists use the timestamp fallback; an empty list means all read.
    documents: Array.isArray(value?.documents) ? value.documents.filter(Boolean) : void 0
  });
  return {
    teamId: team2.teamId,
    actions: { loops: 0, proposals: 0, joinRequests: 0, ...team2.actions },
    extensions: team2.extensions ?? {},
    fresh: {
      artifactShares: area(team2.fresh?.artifactShares),
      knowledgeMentions: area(team2.fresh?.knowledgeMentions),
      knowledgeEdits: area(team2.fresh?.knowledgeEdits)
    }
  };
}
async function refreshAttention() {
  const ask = ++asked;
  try {
    const got = await api.team("GET", "attention");
    if (ask !== asked) return;
    teams = new Map(got.teams.map((a) => [a.teamId, normalizeAttention(a)]));
    listeners.forEach((listener) => listener());
  } catch (error) {
    if (ask === asked && error instanceof Error && "status" in error && (error.status === 401 || error.status === 403)) clearAttention();
  }
}
var hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
function schedule() {
  clearTimeout(timer);
  if (!listeners.size || hidden()) return;
  timer = setTimeout(() => {
    void refreshAttention().finally(schedule);
  }, REREAD_MS);
}
function onVisibility() {
  if (hidden()) clearTimeout(timer);
  else void refreshAttention().finally(schedule);
}
function subscribe(listener) {
  const first = !listeners.size;
  listeners.add(listener);
  if (first) {
    document.addEventListener("visibilitychange", onVisibility);
    void refreshAttention().finally(schedule);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
function useAttention() {
  return (0, import_react10.useSyncExternalStore)(subscribe, () => teams, () => teams);
}
function knowledgeUpdates(fresh) {
  return [...fresh?.knowledgeMentions.documents ?? [], ...fresh?.knowledgeEdits.documents ?? []];
}
function documentDots(me, proposals, fresh) {
  const dots = /* @__PURE__ */ new Map();
  for (const update of knowledgeUpdates(fresh)) dots.set(update.documentId, "info");
  if (me) {
    for (const p of proposals) if (p.state === "pending" && p.canDecide && p.author.id !== me && p.documentId) dots.set(p.documentId, "action");
  }
  return dots;
}
function useSeenSummary(teamId, area, ready2, active = true) {
  const current = useAttention().get(teamId)?.fresh[area];
  const [snapshot, setSnapshot] = (0, import_react10.useState)();
  if (!active && snapshot) setSnapshot(void 0);
  if (active && ready2 && current && !snapshot) setSnapshot({ ...current });
  const ref = useSeenWhenVisible(teamId, area, ready2 && snapshot?.count ? snapshot.through : void 0);
  return { ref, count: ready2 ? snapshot?.count ?? 0 : 0, seen: snapshot?.seen, documents: snapshot?.documents };
}
function useSeenMention(teamId, documentId, versionTime) {
  const through = useAttention().get(teamId)?.fresh.knowledgeMentions.documents?.find((d) => d.documentId === documentId)?.through;
  const shown = through && versionTime && Date.parse(versionTime) >= Date.parse(through);
  return useSeenWhenVisible(teamId, "knowledgeMentions", shown ? through : void 0, documentId);
}
function useSeenWhenVisible(teamId, area, through, documentId) {
  const ref = (0, import_react10.useRef)(null);
  const sent2 = (0, import_react10.useRef)();
  (0, import_react10.useEffect)(() => {
    const node = ref.current;
    if (!through || !node) return;
    let visible = typeof IntersectionObserver === "undefined";
    const acknowledge = () => {
      if (!visible || document.visibilityState !== "visible" || sent2.current === through || !node.isConnected) return;
      sent2.current = through;
      api.team("POST", `teams/${encodeURIComponent(teamId)}/seen`, { body: { area, through, ...documentId && { documentId } } }).then(refreshAttention, () => {
        if (sent2.current === through) sent2.current = void 0;
      });
    };
    const observer = visible ? null : new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      acknowledge();
    });
    observer?.observe(node);
    document.addEventListener("visibilitychange", acknowledge);
    acknowledge();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", acknowledge);
    };
  }, [teamId, area, through, documentId]);
  return ref;
}

// src/web/avatars.ts
var PRESET_AVATAR_STYLE = {
  size: 32,
  /** The logo's corner: 22 % of the side. */
  radius: 7,
  /** Paper: the mark's fluke (docs/design.md, "Brand colours"). */
  figure: "#F8F5EF"
};
function presetAvatarColor(avatar, tone) {
  return tone === "figure" ? PRESET_AVATAR_STYLE.figure : tone === "plate" ? avatar.plate : avatar.accent;
}
var circle3 = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;
var box = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
var paper2 = (d) => ({ d, fill: "figure" });
var accent2 = (d) => ({ d, fill: "accent" });
var cut = (d) => ({ d, fill: "plate" });
var PRESET_AVATARS = [
  // The team assistant every team is given: a spark, in the brand's navy and amber.
  { id: "assistant", plate: "#1E2F6D", accent: "#E8A33D", layers: [paper2("M15 7C15.8 12.6 18.4 15.2 24 16C18.4 16.8 15.8 19.4 15 25C14.2 19.4 11.6 16.8 6 16C11.6 15.2 14.2 12.6 15 7Z"), accent2(circle3(22.5, 9.5, 2.5))] },
  // Finance: a stack of coins, the top one gold.
  { id: "finance", plate: "#1F4D3A", accent: "#D9B44A", layers: [paper2(box(9.5, 20, 14, 4, 2)), paper2(box(11, 15, 14, 4, 2)), accent2(box(8, 10, 14, 4, 2))] },
  // Administration: a grid kept in order, one cell picked out.
  { id: "admin", plate: "#5A3A5E", accent: "#E9B8C8", layers: [paper2(box(8.5, 8.5, 6.5, 6.5, 1.5)), paper2(box(17, 8.5, 6.5, 6.5, 1.5)), paper2(box(8.5, 17, 6.5, 6.5, 1.5)), accent2(box(17, 17, 6.5, 6.5, 1.5))] },
  // Human resources: two people, overlapping.
  { id: "hr", plate: "#7A2E3B", accent: "#F2A07B", layers: [accent2(circle3(19.5, 16, 5.5)), paper2(circle3(12.5, 16, 5.5))] },
  // Marketing: a voice that widens as it travels.
  { id: "marketing", plate: "#A2441F", accent: "#FFD27A", layers: [paper2("M8 13L21 8V24L8 19Z"), accent2(box(22.5, 10.5, 2.5, 11, 1.25))] },
  // Sales and business: two halves that meet.
  { id: "sales", plate: "#16324F", accent: "#E07A5F", layers: [paper2("M7 15.5A7 7 0 0 1 21 15.5Z"), accent2("M11 16.5A7 7 0 0 0 25 16.5Z")] },
  // Engineering: a load on a foundation.
  { id: "engineer", plate: "#2F3B45", accent: "#F2B134", layers: [accent2("M16 8L23.5 18.5H8.5Z"), paper2(box(8.5, 19.5, 15, 4.5, 1))] },
  // Product: a thing made, and the idea at its corner.
  { id: "product", plate: "#3B2F6B", accent: "#8FD1B5", layers: [paper2(box(8, 11, 13, 13, 3)), accent2(circle3(21.5, 10.5, 4))] },
  // Legal: a balance.
  { id: "legal", plate: "#5C1F2E", accent: "#E3C27A", layers: [paper2(box(15, 9, 2, 15, 1)), paper2(box(7.5, 11, 17, 2, 1)), accent2("M7.5 17A3.5 3.5 0 0 0 14.5 17Z"), accent2("M17.5 17A3.5 3.5 0 0 0 24.5 17Z"), paper2(box(12, 22.5, 8, 2, 1))] },
  // Design: form, in two shapes.
  { id: "design", plate: "#0F5257", accent: "#F28E7B", layers: [accent2(box(15, 15, 9, 9, 1.5)), paper2(circle3(13, 13, 5))] },
  // Customer support: someone listening.
  { id: "support", plate: "#1E5A8C", accent: "#7FD3F0", layers: [paper2("M8 18A8 8 0 0 1 24 18H20.5A4.5 4.5 0 0 0 11.5 18Z"), accent2(box(7.5, 17, 4.5, 7, 2.25)), accent2(box(20, 17, 4.5, 7, 2.25))] },
  // Operations: a network kept running.
  {
    id: "operations",
    plate: "#4E5320",
    accent: "#E8C547",
    layers: [{ d: "M16 10.5L10 21.5H22Z", stroke: "figure", width: 1.4 }, accent2(circle3(16, 10.5, 3.2)), paper2(circle3(10, 21.5, 3.2)), paper2(circle3(22, 21.5, 3.2))]
  },
  // Project management: work laid out in time.
  { id: "project", plate: "#334E68", accent: "#F6B26B", layers: [paper2(box(8, 9, 10, 3.6, 1.8)), accent2(box(12, 14.2, 11, 3.6, 1.8)), paper2(box(17, 19.4, 7, 3.6, 1.8))] },
  // Training: steps up, and where they lead.
  { id: "training", plate: "#283C63", accent: "#D9B44A", layers: [paper2("M8 24V20H13V16H18V12H24V24Z"), accent2(circle3(21, 8.5, 2.5))] },
  // Software development: an opening and a closing.
  { id: "developer", plate: "#22313F", accent: "#5EE0A0", layers: [paper2("M14 8.5L6.5 16L14 23.5L16 21.5L10.5 16L16 10.5Z"), accent2("M18 8.5L25.5 16L18 23.5L16 21.5L21.5 16L16 10.5Z")] },
  // Research: a lens on something found.
  { id: "researcher", plate: "#0E4D64", accent: "#9AD1D4", layers: [paper2(circle3(16, 16, 8)), cut(circle3(17.6, 14.4, 5.2)), accent2(circle3(19, 13, 2.2))] },
  // Data analysis: a rising measure.
  { id: "analyst", plate: "#1D3557", accent: "#A8DADC", layers: [paper2(box(8.5, 17, 4, 7, 2)), paper2(box(14, 12.5, 4, 11.5, 2)), accent2(box(19.5, 8, 4, 16, 2))] },
  // Writing: a pen's nib, and a drop of ink.
  {
    id: "writer",
    plate: "#6B4226",
    accent: "#E9C46A",
    layers: [paper2("M15 7L21 15.5L15 25L9 15.5Z"), cut(circle3(15, 15.5, 1.6)), { d: "M15 17.5V23.5", stroke: "plate", width: 1 }, accent2(circle3(22.5, 9.5, 2.2))]
  }
];
function presetAvatar(chosen, seed) {
  const known = chosen ? PRESET_AVATARS.find((avatar) => avatar.id === chosen) : void 0;
  if (known) return known;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619) >>> 0;
  return PRESET_AVATARS[hash % PRESET_AVATARS.length];
}

// src/web/PresetAvatar.tsx
var import_jsx_runtime12 = require("react/jsx-runtime");
function PresetAvatar({ avatar, name }) {
  const shown = presetAvatar(avatar, name);
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("svg", { viewBox: `0 0 ${PRESET_AVATAR_STYLE.size} ${PRESET_AVATAR_STYLE.size}`, "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("rect", { width: PRESET_AVATAR_STYLE.size, height: PRESET_AVATAR_STYLE.size, rx: PRESET_AVATAR_STYLE.radius, fill: shown.plate }),
    shown.layers.map((layer, i) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      "path",
      {
        d: layer.d,
        fill: layer.fill ? presetAvatarColor(shown, layer.fill) : "none",
        stroke: layer.stroke ? presetAvatarColor(shown, layer.stroke) : void 0,
        strokeWidth: layer.width ?? 1,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      },
      i
    ))
  ] });
}

// src/web/TeamDirectoryPicker.tsx
var import_react13 = require("react");

// src/web/LocalDirectoryPath.tsx
var import_react11 = require("react");

// src/web/workspace-path.ts
function fitWorkspacePath(path, fits) {
  if (fits(path)) return path;
  const parts = Array.from(path.matchAll(/[^\\/]+/g));
  if (parts.length < 2) return path;
  const start = (i) => parts[i].index;
  const end = (i) => start(i) + parts[i][0].length;
  const shortened = (head2, tail2) => `${path.slice(0, start(head2))}…${path.slice(end(tail2 - 1))}`;
  let head = 0;
  let tail = parts.length - 1;
  let shown = shortened(head, tail);
  if (!fits(shown)) {
    const leaf = path.slice(start(tail));
    if (fits(leaf)) return leaf;
    const prefix = path.slice(0, end(0)) + path[start(1) - 1] + "…" + path[start(tail) - 1];
    const chars = Array.from(leaf);
    for (const head2 of [prefix, path.slice(0, start(0))]) {
      for (let n = chars.length - 1; n >= 2; n--) {
        const candidate = head2 + chars.slice(0, Math.ceil(n / 2)).join("") + "…" + chars.slice(-Math.floor(n / 2)).join("");
        if (fits(candidate)) return candidate;
      }
    }
    return "…";
  }
  while (head + 1 < tail) {
    let added = false;
    const nextHead = shortened(head + 1, tail);
    if (fits(nextHead)) {
      head++;
      shown = nextHead;
      added = true;
    }
    if (head + 1 < tail) {
      const nextTail = shortened(head, tail - 1);
      if (fits(nextTail)) {
        tail--;
        shown = nextTail;
        added = true;
      }
    }
    if (!added) break;
  }
  return shown;
}

// src/web/LocalDirectoryPath.tsx
var import_jsx_runtime13 = require("react/jsx-runtime");
function LocalDirectoryPath({ path }) {
  const pathRef = (0, import_react11.useRef)(null);
  const measureRef = (0, import_react11.useRef)(null);
  const [shownPath, setShownPath] = (0, import_react11.useState)(path);
  (0, import_react11.useLayoutEffect)(() => {
    const label = pathRef.current;
    const measure = measureRef.current;
    if (!label || !measure) return;
    const update = () => {
      const width = label.getBoundingClientRect().width;
      setShownPath(width > 0 ? fitWorkspacePath(path, (text) => {
        measure.textContent = text;
        return measure.getBoundingClientRect().width <= width;
      }) : path);
      measure.textContent = "";
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(label);
    return () => observer.disconnect();
  }, [path]);
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("code", { className: "twui-home-local-path", title: path, dir: "ltr", ref: pathRef, children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { "aria-hidden": shownPath !== path || void 0, children: shownPath }),
    shownPath !== path && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "twui-sr-only", children: path }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { ref: measureRef, className: "twui-home-path-measure", "aria-hidden": "true" })
  ] });
}

// src/web/messages.ts
var import_react12 = require("react");
var en = {
  "update.checking": "Checking for updates…",
  "update.current": "Up to date",
  "update.attention": "Check update status",
  "update.blocked": "Incompatible update",
  "update.later": "Later",
  "update.retry": "Check again",
  "update.installed": "Current version",
  "update.target": "New version",
  "update.notes": "Release notes",
  "update.background": "Continue in background",
  "update.installing": "Updating…",
  "update.wait": "Keep DSH open. The panel may reload when the update takes effect.",
  "update.restartHelp": "Save your work, quit DSH completely and reopen it to apply the change.",
  "update.unknown": "Connection lost during update",
  "update.recover": "Check your connection and check again. This will not automatically reinstall the plugin.",
  "update.available": "Update to v{version}",
  "update.incompatible": "v{version} requires a different DSH version",
  "update.unsupported": "Manage this installation in DSH",
  "update.upgradeFailed": "Update failed · Check DSH plugins",
  "update.failed": "Check failed · Retry",
  "update.restart": "Restart DSH",
  "update.applied": "Updated",
  "update.confirm": "Save your work first. Updating Teamwork in this profile may reload the panel or require a DSH restart.",
  "update.action": "Update now",
  "loopPage.invitation.action": "Invite a colleague",
  "loopPage.invitation.title": "Invite a colleague to {team}",
  "loopPage.invitation.approval": "Send a single-use link to a colleague. After they sign in and apply, the team admin confirms their identity before admitting them. All invitations need this final review, including links made by the admin.",
  "loopPage.invitation.passwords": "This server uses passwords. Your colleague needs an existing account to sign in; a new account must still be created by an admin. This invitation does not create an account.",
  "loopPage.invitation.create": "Create invitation link",
  "loopPage.invitation.oneUse": "One person · valid for 24 hours",
  "loopPage.invitation.mine": "My unused invitations ({count})",
  "loopPage.invitation.private": "Keep the link private and copy it before closing; it is shown only once. An unused invitation can be revoked here.",
  "loopPage.invitation.applications": "Your team applications",
  "loopPage.invitation.waiting": "Waiting for admin approval",
  "loopPage.invitation.declined": "Not approved; ask a teammate for a new invitation to apply again.",
  "loopPage.invitation.applied": "Application sent. You are not a member yet. The team will appear in your teams after the admin approves; refresh this page to check.",
  "loopPage.invitation.reviewTitle": "Requests to join",
  "loopPage.invitation.reviewHint": "These people accepted an invitation link. Check who they are before admitting them; they cannot access team content until you approve. Review the account name, handle and email; the link itself does not prove identity.",
  "loopPage.invitation.invitedBy": "Invited by {name}",
  "loopPage.invitation.formerInviter": "a former member",
  "loopPage.invitation.approve": "Approve and admit",
  "loopPage.invitation.reject": "Decline",
  "loopPage.invitation.approveConfirm": "Allow {name} to join the team as a member?",
  "loopPage.invitation.rejectConfirm": "Decline {name}’s request to join?",
  "loopPage.invitation.approved": "Request approved. They are now a team member.",
  "loopPage.invitation.rejected": "Request declined.",
  "loopPage.invitation.refresh": "Refresh status",
  "loopPage.invitation.acknowledge": "Got it",
  "loopPage.invitation.accepted": "Invitation accepted.",
  "loopPage.invites.create": "Create a single-use invitation",
  "loopPage.invites.created": "Invitation created. Copy the link now; it is not shown again.",
  "loopPage.invites.link": "Invitation link (valid for 24 hours)",
  "loopPage.invites.expires": "Open invitation, expires {at}",
  "loopPage.invites.revoke": "Revoke",
  "loopPage.invites.revoked": "Invitation revoked.",
  "loopPage.invites.title": "Invitations",
  "loopPage.invites.description": "Single-use links valid for 24 hours. Every applicant needs final admin approval, including people using your own links.",
  "loopPage.lifecycle.next": "Your next step",
  "loopPage.lifecycle.draftReply": "A reply ready for your review",
  "loopPage.lifecycle.draftOpening": "Check this before it goes out",
  "loopPage.lifecycle.context": "Read the request: {title}",
  "loopPage.lifecycle.replyingTo": "Replying to {name}",
  "loopPage.lifecycle.discardHint": "Discard this draft? It will not be sent and cannot be recovered.",
  "loopPage.lifecycle.confirmDiscard": "Confirm discard",
  "loopPage.lifecycle.result": "The outcome",
  "loopPage.lifecycle.closedWithoutNote": "The owner closed this loop without a written conclusion.",
  "loopPage.lifecycle.mode.reply": "Reply",
  "loopPage.lifecycle.mode.follow-up": "Follow up",
  "loopPage.lifecycle.mode.complete": "Conclusion",
  "loopPage.lifecycle.mode.forward": "Hand over",
  "loopPage.lifecycle.mode.decline": "Decline",
  "loopPage.lifecycle.caption.reply": "Write what you know, or work on it with your agent in DSH.",
  "loopPage.lifecycle.caption.follow-up": "What still needs an answer?",
  "loopPage.lifecycle.caption.complete": "What was agreed, and what remains open?",
  "loopPage.lifecycle.caption.forward": "Choose a teammate; add any context they need.",
  "loopPage.lifecycle.caption.decline": "Explain why you cannot take this on.",
  "loopPage.lifecycle.placeholder.reply": "Your answer, checked and ready to share…",
  "loopPage.lifecycle.placeholder.follow-up": "Ask for the missing detail or clarification…",
  "loopPage.lifecycle.placeholder.complete": "The result and any agreed next steps (optional)…",
  "loopPage.lifecycle.placeholder.forward": "Context for the person taking over (optional)…",
  "loopPage.lifecycle.placeholder.decline": "Why you cannot help with this request…",
  "loopPage.lifecycle.preview.reply": "Review reply",
  "loopPage.lifecycle.preview.follow-up": "Review follow-up",
  "loopPage.lifecycle.preview.complete": "Review conclusion",
  "loopPage.lifecycle.preview.forward": "Review handover",
  "loopPage.lifecycle.preview.decline": "Review decline",
  "loopPage.lifecycle.confirm.reply": "Confirm reply",
  "loopPage.lifecycle.confirm.follow-up": "Confirm follow-up",
  "loopPage.lifecycle.confirm.complete": "Confirm and close",
  "loopPage.lifecycle.confirm.forward": "Confirm handover",
  "loopPage.lifecycle.confirm.decline": "Confirm decline",
  "loopPage.lifecycle.effect.reply": "Your reply will be visible to everyone in this loop.",
  "loopPage.lifecycle.effect.follow-up": "This sends the question back to the responders. The loop stays open.",
  "loopPage.lifecycle.effect.complete": "This closes the loop. Your conclusion becomes part of its record.",
  "loopPage.lifecycle.effect.forward": "This asks {name} to take over. You stay as a watcher.",
  "loopPage.lifecycle.effect.decline": "Your reason will be visible in the loop. This does not send the reply you were writing.",
  "loopPage.compose.title": "What would you like to move forward?",
  "loopPage.compose.lead": "Say it naturally. AI will shape the request; you decide what gets sent.",
  "loopPage.compose.manualLead": "Say what you need. Preview it, make it yours, then send.",
  "loopPage.compose.input": "Describe your request",
  "loopPage.compose.placeholder": "For example: ask Alice to review the proposal by Friday, focusing on the risks and anything we have missed.",
  "loopPage.compose.choose": "Who is this for?",
  "loopPage.compose.organize": "Shape with AI",
  "loopPage.compose.working": "Shaping your request…",
  "loopPage.compose.preview": "Edit request details",
  "loopPage.compose.manual": "Continue without AI",
  "loopPage.compose.reviewing": "Check before sending",
  "loopPage.compose.previewSend": "Preview sending",
  "loopPage.compose.send": "Confirm and send",
  "loopPage.compose.sendHint": "Only this confirmation sends the request to the people you chose.",
  "loopPage.compose.hint": "Nothing is sent yet. Ctrl / ⌘ + Enter to continue.",
  "loopPage.compose.back": "Keep writing",
  "loopPage.compose.settings": "Adjust type or deadline",
  "loopPage.compose.due": "Due {when}",
  "loopPage.compose.failureHint": "Your words are still here. Try again, or preview without AI.",
  "loopPage.compose.tooLong": "For longer requests, use Preview without AI. AI accepts up to 2,000 characters.",
  "loopPage.compose.noPeople": "Invite a teammate before sending a request.",
  "loopPage.compose.done": "Done",
  "loopPage.compose.suggestions.ask": "Could you help clarify this question and explain the reasons behind the answer?",
  "loopPage.compose.suggestions.review": "Could you review this proposal, especially its risks and anything we have missed?",
  "loopPage.compose.suggestions.handoff": "Could you take this over? I will include where it stands and what needs to happen next.",
  "loopPage.workspace.dshHelp": "How DSH helps",
  "loopPage.workspace.reviewReply": "A reply is ready for you to review",
  "loopPage.workspace.closed": "A conclusion has been recorded",
  "loopPage.workspace.declined": "This request was declined",
  "loopPage.workspace.lead": "Ask a teammate. Work it through. Bring it to a close.",
  "loopPage.workspace.loading": "Getting your loops…",
  "loopPage.workspace.needsYou": "Your next moves",
  "loopPage.workspace.caughtUp": "Nothing needs you right now",
  "loopPage.workspace.next": "Reply to a teammate, check a draft, or wrap up a reply.",
  "loopPage.workspace.laterHint": "What you put off stays below until you are ready.",
  "loopPage.workspace.yours": "You started this",
  "loopPage.workspace.from": "From {name}",
  "loopPage.workspace.waitingReply": "Waiting for a reply",
  "loopPage.workspace.replyNeeded": "A teammate is waiting for your reply",
  "loopPage.workspace.following": "You are following this",
  "loopPage.workspace.titlePlaceholder": "What do you need a hand with?",
  "loopPage.workspace.options": "Type and deadline (optional)",
  "loopPage.workspace.request": "The request",
  "loopPage.workspace.replies": "Replies and progress",
  "loopPage.workspace.noReplies": "No replies yet. The next step will appear here.",
  "loopPage.workspace.ownerAction": "Bring this to a close",
  "loopPage.workspace.responderAction": "Your reply",
  "loopPage.workspace.otherActions": "Hand over or decline",
  "loopPage.members.title": "Who do you need?",
  "loopPage.members.hint": "Pick a teammate to start a loop with them.",
  "loopPage.members.find": "Find a teammate",
  "loopPage.members.search": "Find by name or @handle",
  "loopPage.members.ask": "Start a loop with {name}",
  "loopPage.members.noMatch": "No teammate matches that name.",
  "loopPage.members.everyone": "Ask the whole team",
  "loopPage.members.empty": "A loop needs a teammate. Invite someone to work with, or ask your admin to invite them.",
  "loopPage.guide.label": "Getting started with loops",
  "loopPage.guide.lead": "A question, a second opinion, or a handover: give it a place to get an answer. Pick someone beside this guide, or start from an example below.",
  "loopPage.guide.try": "What would you like to move forward?",
  "loopPage.guide.unsent": "Examples open an editable draft form. Nothing is sent until you choose who to ask and press Send.",
  "loopPage.guide.steps.ask.title": "Say what you need",
  "loopPage.guide.steps.ask.body": "Pick a teammate and describe the answer or result you are looking for.",
  "loopPage.guide.steps.work.title": "Work it through",
  "loopPage.guide.steps.work.body": "They can work with their agent in DSH, then check and send their reply.",
  "loopPage.guide.steps.close.title": "Leave a clear conclusion",
  "loopPage.guide.steps.close.body": "Read the reply, follow up if needed, and close it when you are ready.",
  "loopPage.guide.examples.ask.title": "Get an answer",
  "loopPage.guide.examples.ask.hint": "Clarify a question before moving on.",
  "loopPage.guide.examples.ask.body": "Could you help clarify this question?\n\nWhat I need to know:\nWhat I already know:",
  "loopPage.guide.examples.do.title": "Ask for a hand",
  "loopPage.guide.examples.do.hint": "Describe the result, not a task checklist.",
  "loopPage.guide.examples.do.body": "Could you help with this piece of work?\n\nWhat needs doing:\nWhat a useful result looks like:",
  "loopPage.guide.examples.review.title": "Get a second opinion",
  "loopPage.guide.examples.review.hint": "Ask someone to check a plan or result.",
  "loopPage.guide.examples.review.body": "Could you take a look and share your feedback?\n\nWhat to review:\nWhat to focus on:",
  "loopPage.guide.examples.handoff.title": "Hand something over",
  "loopPage.guide.examples.handoff.hint": "Explain where it stands and what comes next.",
  "loopPage.guide.examples.handoff.body": "Could you take this over?\n\nWhere it stands:\nWhat needs to happen next:\nUseful context:",
  "loopPage.title": "Loops",
  "loopPage.description": "Requests that need an answer. Each step is a person's: work on it with your own agent in your DSH, then reply.",
  "loopPage.new": "New loop",
  "loopPage.back": "All loops",
  "loopPage.box.waiting": "Waiting for me",
  "loopPage.box.mine": "Opened by me",
  "loopPage.box.done": "Closed",
  "loopPage.empty.waiting": "Nothing waits on you.",
  "loopPage.empty.mine": "You have no open loops.",
  "loopPage.empty.done": "No closed loops yet.",
  "loopPage.line": "{kind} from {owner}",
  "loopPage.progress": "{replied} of {total} replied",
  "loopPage.kind.ask": "Question",
  "loopPage.kind.do": "Task",
  "loopPage.kind.review": "Review",
  "loopPage.kind.handoff": "Handover",
  "loopPage.state.pending": "Waiting",
  "loopPage.state.in_progress": "In progress",
  "loopPage.state.awaiting": "Replied",
  "loopPage.state.done": "Done",
  "loopPage.state.declined": "Declined",
  "loopPage.role.owner": "Owner",
  "loopPage.role.responder": "Asked",
  "loopPage.role.watcher": "Following",
  "loopPage.event.opened": "opened it",
  "loopPage.event.claimed": "is working on it",
  "loopPage.event.replied": "replied",
  "loopPage.event.followed_up": "followed up",
  "loopPage.event.forwarded": "handed it to {to}",
  "loopPage.event.declined": "declined",
  "loopPage.event.completed": "closed it",
  "loopPage.drafted": "Drafted by their agent",
  "loopPage.kindLabel": "Kind",
  "loopPage.toLabel": "To",
  "loopPage.everyone": "Everyone in the team ({count})",
  "loopPage.titleLabel": "Title",
  "loopPage.bodyLabel": "What you need",
  "loopPage.bodyPlaceholder.ask": "The question, and what you already know",
  "loopPage.bodyPlaceholder.do": "The work, and what done looks like",
  "loopPage.bodyPlaceholder.review": "What to check, and by when",
  "loopPage.bodyPlaceholder.handoff": "What they take over, and where it stands",
  "loopPage.beside": "Opened beside this {type}; it is linked in the loop.",
  "loopPage.subject.document": "document",
  "loopPage.subject.artifact": "artifact",
  "loopPage.send": "Send",
  "loopPage.opened": "Loop sent",
  "loopPage.people": "People",
  "loopPage.unreadable": "{people} cannot read the linked {type}. A loop gives no access: share it with them, or say what they need in the loop.",
  "loopPage.handle": "I'll handle it",
  "loopPage.handleHint": "Opens a new session on your computer with this loop in its input, not sent. Your agent reads what it links, then drafts a reply for you here.",
  "loopPage.pickComputer": "Pick a computer",
  "loopPage.offline": "{name} (offline)",
  "loopPage.noComputer": "Connect your DSH to handle it there",
  "loopPage.replyPlaceholder": "Your reply, once you have checked what your agent found",
  "loopPage.reply": "Reply",
  "loopPage.replied": "Reply sent",
  "loopPage.decline": "Decline",
  "loopPage.declined": "Declined",
  "loopPage.declineHint": "To decline, write why in the box above.",
  "loopPage.forwardTo": "Hand it to",
  "loopPage.forward": "Hand over",
  "loopPage.forwarded": "Handed over",
  "loopPage.followUpPlaceholder": "Ask again, or for more",
  "loopPage.followUp": "Follow up",
  "loopPage.followedUp": "Sent back",
  "loopPage.bring": "Bring into a session",
  "loopPage.complete": "Close",
  "loopPage.completed": "Closed",
  "loopPage.prompt.handle": "Teamwork loop {id} — a {kind} from {owner}: {title}\n\n{body}\n\nWork on this with me: first read the documents and artifacts it links and tell me what you find. When I ask for it, draft a reply with teamwork_loop (reply, loopId {id}); it waits for me to edit and send.",
  "loopPage.prompt.reply": "Reply from {who}:\n{body}",
  "loopPage.prompt.bring": 'Replies to my loop "{title}".\n\nWhat I asked:\n{body}',
  "loopPage.openLink": "Open it",
  "loopPage.readReplies": "Read replies",
  "loopPage.more": "More",
  "loopPage.aiLabel": "Summary by AI",
  "loopPage.conclusionLabel": "Conclusion",
  "loopPage.conclusionPlaceholder": "What was decided, for everyone in the loop (optional)",
  "loopPage.completeWith": "Close with this conclusion",
  "loopPage.followUpSend": "Send follow-up",
  "loopPage.cancel": "Cancel",
  "loopPage.snoozed": "Moved to later",
  "loopPage.due": "due {when}",
  "loopPage.overdue": "overdue, {when}",
  "loopPage.dueLabel": "Due (optional)",
  "loopPage.sendAnyway": "Send anyway",
  "loopPage.tier.drafts": "Drafts to send ({count})",
  "loopPage.tier.soon": "Due soon",
  "loopPage.tier.rest": "Needs you",
  "loopPage.tier.later": "Later ({count})",
  "loopPage.snooze.heading": "Remind me",
  "loopPage.snooze.hour": "In an hour",
  "loopPage.snooze.tomorrow": "Tomorrow morning",
  "loopPage.snooze.monday": "Next Monday morning",
  "loopPage.snooze.wake": "Back to the list now",
  "loopPage.draft.title": "Draft loop",
  "loopPage.draft.replyTo": "Reply to: {title}",
  "loopPage.draft.byAgent": "Drafted by your agent",
  "loopPage.draft.byYou": "Your draft",
  "loopPage.draft.warn": "Some people cannot read what it links",
  "loopPage.draft.hint": "Nothing is sent until you send it.",
  "loopPage.draft.agentHint": "Your agent drafted this. Nothing is sent until you check it and send it.",
  "loopPage.draft.openLoop": "Open the loop",
  "loopPage.draft.edit": "Edit the draft",
  "loopPage.draft.discard": "Discard",
  "loopPage.draft.discarded": "Draft discarded",
  "loopPage.draft.gone": "This draft was sent or discarded.",
  "loopPage.draft.inReply": "Your agent drafted this reply. Edit it, then send.",
  "loopPage.solo.description": "Bring a question to a colleague, work through the reply, and leave a clear result.",
  "loopPage.solo.title": "Move work forward, together",
  "loopPage.solo.lead": "Loops keep a question, a request for help, a review or a handover in one place. Your colleague and their agent can help work it through; you stay in control of the reply and conclusion.",
  "loopPage.solo.start": "Start with a colleague",
  "loopPage.solo.invite": "You are the only person in this team right now. Invite a colleague here first; once they join, you can start a loop together.",
  // Shared
  "common.retry": "Try again",
  "common.cancel": "Cancel",
  "common.admin": "Admin",
  "common.member": "Member",
  "common.officialService": "Hosted service",
  "error.offline": "Cannot reach DSH.",
  "error.notLoaded": "DSH has not loaded the Teamwork plugin’s host half yet. Restart DSH.",
  "error.status": "The request failed (HTTP {status}).",
  // Loading and sync
  "load.pending": "Loading…",
  "load.failed": "Could not read the team status",
  "load.staleLine": "The status did not refresh. {reason}",
  "sync.failedTitle": "Sync failed; using the last synced configuration",
  "sync.failedBody": "Your team’s presets and plugins here may be out of date. Try again later, or check your connection.",
  "sync.done": "Team configuration synced",
  "sync.never": "Not synced yet",
  "sync.justNow": "Synced just now",
  "sync.minutes": "Synced {minutes} min ago",
  "sync.at": "Synced at {time}",
  "sync.running": "Syncing…",
  "sync.failed": "Sync failed",
  "sync.refresh": "Refresh",
  "team.gone": "The team you were browsing is no longer available.",
  // Header and navigation
  "page.home": "Home",
  "page.usage": "My usage",
  "nav.label": "Teamwork navigation",
  "nav.spaces": "{count} spaces",
  "nav.teamCount": "{count} teams",
  "nav.memberCount": "{count} members",
  "nav.memberCountOne": "1 member",
  "settings.inWindow": "Teamwork’s account and device settings are in DSH’s settings window.",
  "settings.inWindowOpen": "Open DSH settings:",
  "settings.inWindowPick": "Choose “Teamwork” in its list.",
  "settings.devicesWaiting": "{count} device(s) wait for your approval under Devices.",
  "knowledge.searchOpen": "Search",
  "knowledge.local": "On this computer",
  "knowledge.recovered": "Your earlier knowledge files are saved here",
  "knowledge.ackRecovery": "Dismiss notice",
  "knowledge.syncSpace": "Sync {space} to this computer",
  "nav.teams": "My teams",
  "nav.chooseTeam": "Choose a team",
  "nav.collapse": "Collapse the sidebar",
  "nav.waiting": "Something waits on you",
  "nav.loopsWaiting": "Loops to answer or close: {count}",
  "nav.review": "Proposals to review: {count}",
  "nav.updates": "New knowledge updates: {count}",
  "nav.shared": "New shares with you: {count}",
  "artifacts.newShare": "New share",
  "kb.newMentions": "New mentions across all spaces: {count}",
  "kb.newEdits": "New agent edits across your spaces: {count}",
  "kb.newUpdate": "New knowledge update",
  "nav.waitingElsewhere": "Something waits on you in another team",
  "nav.expand": "Expand the sidebar",
  "settings.title": "Teamwork settings",
  "settings.sections": "Settings sections",
  "settings.account": "Account and server",
  "settings.teams": "Teams",
  "settings.devices": "Devices and remote access",
  "resources.lead.presets": "All the team’s presets, yours included, marked where this DSH has them, and your own presets, marked as shared or not. Only the team assistant is here without installing.",
  "resources.lead.plugins": "All the team’s plugins, yours included, and every plugin on this DSH, marked as shared or not. DSH asks you to confirm before running a plugin’s code.",
  "resources.lead.skills": "All the team’s skills, yours included, marked where this DSH has them, and the skills on this computer, marked as shared or not.",
  "resources.lead.connectors": "Tools from other services that the Teamwork service runs with your own account, in sessions on this team’s presets; and the MCP servers in this DSH’s own settings.",
  "home.teamSettings": "On this computer",
  "settings.loading": "Loading Teamwork settings",
  "home.remoteAccess": "Remote access",
  "home.mobileTitle": "DSH Teamwork on your phone",
  "home.mobileBody": "Install the app, sign in with the same account, then pair with this computer to continue your sessions.",
  "access.hint": "Turning a team off also removes remote access to its team workspace on this DSH. You stay in the team.",
  "access.enabled": "Use {team} on this DSH",
  "access.moved": "Team directory not found at its original location:",
  "access.relink": "Use this location",
  "access.registerMoved": "Open the moved folder as a workspace on this computer, then reopen these settings.",
  "access.scope": "Workspaces available on web and mobile",
  "access.remoteHint": "This setting applies to all teams for this account on this DSH. Disabled teams’ workspaces stay unavailable.",
  "access.team": "Enabled teams’ workspaces only",
  "access.selected": "Enabled teams’ workspaces and selected workspaces",
  "access.all": "All accessible workspaces",
  "access.save": "Save workspace access",
  "access.saved": "Access settings saved",
  "access.empty": "No additional workspaces available.",
  "access.failed": "Could not load access settings.",
  "sidebar.title": "Customize navigation",
  "sidebar.description": "Choose an entry style and make your team space easy to recognize.",
  "sidebar.singleDescription": "One place for all your teams",
  "sidebar.teamsDescription": "Go straight to a team space",
  "sidebar.upload": "Upload logo",
  "sidebar.replaceLogo": "Replace logo",
  "sidebar.dropHint": "Click to choose, or drop an image here",
  "sidebar.reading": "Reading image…",
  "sidebar.preview": "Navigation preview",
  "sidebar.previewHint": "Preview only. Your changes are not applied yet.",
  "sidebar.automatic": "Your teams, automatically",
  "sidebar.namePlaceholder": "Give your space a name",
  "sidebar.applyHint": "Saved on this DSH. Refresh after saving to apply.",
  "sidebar.mode": "Navigation entries",
  "sidebar.single": "One navigation entry",
  "sidebar.singleDetailHint": "Set the entry name and logo on the right, with a live preview on the left.",
  "sidebar.teamsDetailHint": "Preview team entries on the left and see how they are configured on the right.",
  "sidebar.teams": "One entry per team",
  "sidebar.name": "Entry name",
  "sidebar.short": "Teamwork",
  "sidebar.full": "Teamwork team workspace",
  "sidebar.custom": "Custom name",
  "sidebar.logo": "Custom logo",
  "sidebar.imageHint": "PNG, JPEG or WebP, up to 500 KB. Leave empty for the Teamwork logo.",
  "sidebar.imageError": "Choose a PNG, JPEG or WebP image up to 500 KB.",
  "sidebar.resetLogo": "Use Teamwork logo",
  "sidebar.teamsHint": "Each team uses its own name and logo. Opening an entry goes to that team. With no teams, the Teamwork entry remains available.",
  "sidebar.save": "Save",
  "sidebar.saved": "Saved. Refresh to apply.",
  "sidebar.reload": "Refresh page",
  "sidebar.saveError": "Could not save sidebar settings. Try again.",
  "home.collaboration": "Loops",
  "home.work.note": "Pick up your work or start with the team assistant",
  "home.work.askAssistant": "Find team assistant",
  "home.work.quick.title": "No open loops? Pick a starting point.",
  "home.work.quick.hint": "Work with your team assistant to understand the context and decide what to do next.",
  "home.work.quick.noAssistant": "This team has no team assistant configured. Ask an admin to make one available.",
  "home.work.quick.connect": "Connect and pair your DSH to use these shortcuts.",
  "home.work.quick.connectAction": "Open My DSH",
  "home.work.quick.failed": "Could not prepare the assistant session. Please try again.",
  "home.work.quick.progress.title": "Catch up on the team",
  "home.work.quick.progress.description": "Recent progress, decisions and blockers.",
  "home.work.quick.progress.prompt": "Read the team's recent loops, accessible knowledge and shared artifacts. Summarize recent progress, decisions and blockers with links to the sources. Say explicitly what you cannot verify. Do not send messages or change records.",
  "home.work.quick.pending.title": "Review my next steps",
  "home.work.quick.pending.description": "Check requests, drafts and follow-ups.",
  "home.work.quick.pending.prompt": "Review my open loops, requests waiting for me and private drafts. Suggest the three most useful next steps with links to their sources and explain what can wait. Do not send replies or change records.",
  "home.work.quick.today.title": "Plan today’s work",
  "home.work.quick.today.description": "Choose a realistic top three to move forward.",
  "home.work.quick.today.prompt": "Based on my open loops and readable team materials, help me plan today's work. Suggest a realistic top three, explain dependencies and ask about anything unclear. Do not make changes without my confirmation.",
  "home.work.title": "Request",
  "home.work.category": "Category",
  "home.work.status": "Status",
  "home.work.updated": "Updated",
  "home.work.mine": "My loops",
  "home.work.waiting": "Loops to finish",
  "home.collaborationFailed": "Could not load loops.",
  "home.start": "Start work",
  "home.title": "{team} - Teamwork Space",
  "home.description": "Start here with today’s work.",
  "home.startBody": "Start a session in the team’s workspace with a team preset; the model stays the session’s own choice.",
  "home.noPresets": "This team has no presets on this DSH yet.",
  "home.manage": "Manage presets and plugins",
  "home.openKnowledge": "Open knowledge",
  "home.allArtifacts": "All pages",
  "home.knowledgeEmpty": "No document changes yet.",
  "home.artifactCounts": "{mine} mine · {shared} shared with me",
  "home.updates": "Recent team updates",
  "home.models": "Model services",
  "home.modelsEmpty": "The team has no models yet.",
  "home.modelContext": "{count} context",
  "home.modelText": "Text",
  "home.modelVision": "Vision",
  "home.modelReasoning": "Reasoning",
  "home.updatesEmpty": "No presets, plugins or models have been published yet.",
  "home.updatesFailed": "Could not read the team’s recent updates.",
  "home.kind.preset": "Preset",
  "home.kind.plugin": "Plugin",
  "home.kind.skill": "Skill",
  "home.kind.model": "Model",
  "knowledge.title": "Knowledge",
  "knowledge.lead": "Read the team’s shared documents and the copies available to agents on this computer.",
  "knowledge.summary": "{spaces} spaces · {documents} documents on this computer",
  "knowledge.scope": "A session with this team’s preset reads only this team’s documents.",
  "knowledge.none": "This team has no knowledge documents you can read yet.",
  "knowledge.noneSynced": "No space of this team syncs to this computer.",
  "knowledge.failedTitle": "Knowledge did not sync",
  "knowledge.failedBody": "Agents read the copy synced at {time}; some documents may be out of date.",
  "knowledge.failedNever": "Agents have no copy to read yet.",
  "knowledge.choose": "Choose spaces",
  "knowledge.search": "Search this team’s documents",
  "knowledge.searchFailed": "Could not search the copy on this computer.",
  "knowledge.noHits": "No document matches.",
  "knowledge.hits": "{count} results",
  "knowledge.use": "Use in a new session",
  "knowledge.copy": "Copy citation",
  "knowledge.copied": "Citation copied",
  "knowledge.copyUnavailable": "This page cannot use the clipboard. The citation is {citation}",
  "knowledge.open": "Open",
  "knowledge.askPrompt": "Using the team document “{title}” ({citation}): ",
  "knowledge.console": "Open in the console",
  "knowledge.spacesTitle": "Knowledge copy",
  "knowledge.spacesBody": "The spaces synced to this computer for agents to search. A space left unticked is not downloaded; a new space syncs.",
  "knowledge.spaceDocs": "{count} documents",
  "knowledge.spaceOff": "{count} documents · not synced",
  "knowledge.spaceOn": "Syncing {space}",
  "knowledge.spaceOffDone": "Stopped syncing {space}; its copy is deleted on the next sync",
  "knowledge.spacesUnknown": "The spaces are listed after the next sync.",
  "knowledge.pathPending": "Path available after the next sync",
  "knowledge.copyPath": "Copy local path for {space}",
  "knowledge.pathCopied": "Knowledge copy path copied",
  "knowledge.pathCopyUnavailable": "Could not use the clipboard. The knowledge copy path is {path}",
  "knowledge.online": "Not synced",
  "knowledge.onlineHint": "Found on the server in a space this computer does not sync: open it in the console.",
  "inbox.title": "For you",
  "inbox.reload": "Reload",
  "inbox.failed": "Could not read the team’s knowledge from the server.",
  "inbox.empty": "Nothing new: no mentions, open proposals or recent changes by others.",
  "inbox.someone": "A member",
  "inbox.mentioned": "Mentions you · {when}",
  "inbox.proposed": "Your proposal · {when}",
  "inbox.changed": "{who} saved v{version} · {when}",
  "inbox.changedByAgent": "{who}’s agent saved v{version} · {when}",
  "inbox.state.pending": "Awaiting review",
  "inbox.toReview": "For you to review",
  "inbox.review": "{who} proposed a change · {when}",
  "inbox.reviewAgent": "{who}’s agent proposed a change · {when}",
  "inbox.decide": "Review",
  "inbox.state.accepted": "Accepted",
  "inbox.state.declined": "Declined",
  "inbox.state.withdrawn": "Withdrawn",
  "inbox.stale": "Out of date",
  "inbox.staleHint": "The document changed after this proposal was made; an editor has to merge it by hand.",
  "artifacts.title": "Artifacts",
  "artifacts.lists": "Which artifacts",
  "artifacts.mine": "Mine",
  "artifacts.shared": "Shared with me",
  "artifacts.failed": "Could not list the team’s artifacts.",
  "artifacts.none": "No artifacts yet. An agent publishes one with teamwork_artifact.",
  "artifacts.noneShared": "Nothing is shared with you yet.",
  "artifacts.noneAll": "The team has no artifacts yet.",
  "artifacts.updated": "v{version} · {when}",
  "artifacts.updatedBy": "{who} · v{version} · {when}",
  "artifacts.viaTeam": "Team",
  "artifacts.viaYou": "Shared with you",
  "artifacts.more": "Show more",
  "artifacts.lead": "What your team’s agents made for people to see. To change one, ask in the session it came from.",
  "artifacts.filter": "Filter by title",
  "artifacts.noMatch": "No artifact here has that in its title.",
  "resource.archive": "Archive",
  "resource.undo": "Undo",
  "resource.destination": "Choose a restore location",
  "resource.teamAccess": "Visible to the team",
  "resource.memberAccess": "Visible to members with space access",
  "resource.search": "Search archived items",
  "resource.archiveEmpty": "No archived items.",
  "artifacts.deletedTab": "Archived",
  "artifacts.loading": "Loading…",
  "artifacts.loadFailed": "Could not load this.",
  "artifacts.unavailable": "This artifact is not available to you: it is private, was deleted, or you left its team.",
  "artifacts.versionN": "Version {n}",
  "artifacts.latest": "Version {n} (latest)",
  "artifacts.versions": "Versions",
  "artifacts.rename": "Rename",
  "artifacts.renameTitle": "Rename {title}",
  "artifacts.share": "Share",
  "artifacts.restrict": "Restrict",
  "artifacts.copyLink": "Copy link",
  "artifacts.copied": "Link copied",
  "artifacts.openTab": "Open in a new tab",
  "artifacts.openSessionLink": "Open the session that made it",
  "artifacts.hideRail": "Hide details",
  "artifacts.showRail": "Show details",
  "artifacts.layout.label": "Layout",
  "artifacts.layout.list": "List",
  "artifacts.layout.grid": "Grid",
  "artifacts.first.title": "Pages your agents make will live here",
  "artifacts.first.how": "Pages are not created here. Ask an agent in a session for a report, dashboard or diagram and to publish it; it will appear here, private until you share it.",
  "artifacts.first.step": "Step {n}",
  "artifacts.first.steps.ask": "Ask in a session",
  "artifacts.first.steps.publish": "The agent publishes the page",
  "artifacts.first.steps.share": "Read it here and share it with teammates",
  "artifacts.first.try": "Try one of these",
  "artifacts.first.copy": "Copy prompt",
  "artifacts.first.newSession": "New session",
  "artifacts.first.sampleTitle": "What a page looks like",
  "artifacts.first.sampleBadge": "Sample",
  "artifacts.first.sampleOpen": "Open the sample",
  "artifacts.first.sampleNote": "This is only a sample. It disappears once you have a page; it is never saved and no agent can read it.",
  "artifacts.first.prompts.weekly": "Turn this week’s git commits into a one-page weekly report and publish it as a shared page",
  "artifacts.first.prompts.dashboard": "Draw data/orders.csv as a sales dashboard and publish it",
  "artifacts.first.prompts.diagram": "Use one diagram to explain our service’s request path and publish it for the team",
  "artifacts.first.sample.title": "Growth weekly report",
  "artifacts.first.sample.subtitle": "Week 47 · New teams by acquisition channel",
  "artifacts.first.sample.newTeams": "New teams",
  "artifacts.first.sample.retention": "Seven-day retention",
  "artifacts.first.sample.conversion": "Conversion rate",
  "artifacts.first.sample.vsLast": "up from last week",
  "artifacts.first.sample.highlights": "This week’s highlights",
  "artifacts.first.sample.note1": "Community brought the most new teams and remains the largest acquisition channel.",
  "artifacts.first.sample.note2": "Search conversion improved after the new onboarding checklist shipped.",
  "artifacts.first.sample.note3": "Referral retention rose, helped by the new team templates.",
  "artifacts.first.sample.source": "Sample data · generated locally for this guide",
  "artifacts.provenance": "Where it came from",
  "artifacts.madeBy": "{name}’s agent",
  "artifacts.onComputer": "on {computer}",
  "artifacts.whatChanged": "What this version changed",
  "artifacts.compare": "Side by side",
  "artifacts.stopCompare": "One at a time",
  "artifacts.compareLeft": "Version on the left",
  "artifacts.compareRight": "Version on the right",
  "artifacts.restore": "Restore version {n}",
  "artifacts.readersTitle": "Who can read it",
  "artifacts.owner": "Owner: {name}",
  "artifacts.readers": "Readable by {names}",
  "artifacts.readersNote": "Whoever can read it can also have their own agent add a version. Artifacts never leave the team.",
  "artifacts.sharing.private": "Private",
  "artifacts.sharing.members": "Some members",
  "artifacts.sharing.team": "Team",
  "artifacts.actionFailed": "That did not work. Try again.",
  "artifacts.activity.title": "Activity",
  "artifacts.activity.renamed": "Renamed from “{before}”",
  "artifacts.activity.sharing": "Sharing changed: {before} → {after}",
  "artifacts.activity.deleted": "Archived",
  "artifacts.activity.restored": "Restored from archive",
  "artifacts.activity.other": "Changed ({action})",
  "artifacts.deleted.note": "Archived pages can be restored at any time.",
  "artifacts.deleted.none": "No archived pages.",
  "artifacts.deleted.by": "Archived by {name} {when}",
  "artifacts.deleted.owner": "owned by {name}",
  "artifacts.deleted.restore": "Restore",
  "artifacts.deleted.restored": "Restored {title}",
  "artifacts.deleted.purge": "Delete permanently",
  "artifacts.deleted.purgeTitle": "Delete “{title}” for good?",
  "artifacts.deleted.purgeConfirm": "Every version goes with it. This cannot be undone.",
  "artifacts.deleted.purged": "Deleted {title} for good",
  "artifacts.share.title": "Share “{title}”",
  "artifacts.share.restrictTitle": "Restrict “{title}”",
  "artifacts.share.note": "Artifacts stay inside the team; nobody outside it can open one.",
  "artifacts.share.restrictNote": "As the team’s admin you can narrow who reads this artifact, never widen it.",
  "artifacts.share.privateLabel": "Only me",
  "artifacts.share.privateNote": "Only the owner and the team’s admins can open it.",
  "artifacts.share.membersLabel": "Specific members",
  "artifacts.share.membersNote": "The members you choose can open it and add versions.",
  "artifacts.share.teamLabel": "Everyone in the team",
  "artifacts.share.teamNote": "Every member of the team can open it and add versions.",
  "artifacts.share.find": "Find a member",
  "artifacts.share.add": "Add {name}",
  "artifacts.share.remove": "Remove {name}",
  "artifacts.share.save": "Save",
  "artifacts.share.failed": "Could not save. Try again.",
  "artifacts.share.widened": "An admin can only narrow who reads an artifact.",
  "artifacts.share.notInTeam": "Someone you chose is no longer in the team.",
  "artifacts.share.pickSomeone": "Choose at least one member.",
  "artifacts.noView": "This DSH cannot show the artifact here.",
  "time.justNow": "just now",
  "time.minutes": "{count} min ago",
  "time.hours": "{count} h ago",
  "time.days": "{count} d ago",
  "syncCard.title": "Sync",
  "syncCard.body": "Team configuration and the knowledge copy refresh together; a failed sync keeps the last result.",
  "syncCard.auto": "Syncs automatically",
  "syncCard.manual": "Automatic sync is off",
  "syncCard.last": "{when} · {teams} teams · {documents} knowledge documents",
  "teams.show": "Show on the workbench",
  "teams.showing": "On the workbench",
  "session.title": "Current session",
  "session.none": "Open a session to see it here.",
  "session.noPreset": "No team preset",
  "session.newer": "The team has v{version}; a new session uses it.",
  "session.ready": "Required tools ready ({ready}/{total})",
  "session.toolsMissing": "Missing tools: {tools}",
  "session.pluginsNotReady": "Plugins not ready: {plugins}",
  "session.knowledgeTeam": "Reads {team}’s knowledge only",
  "session.knowledgeAll": "Reads every team’s knowledge",
  "session.knowledgeNone": "No knowledge on this computer",
  "session.teamModel": "Team model",
  "session.counts": "{artifacts} artifacts · {proposals} knowledge changes in this session",
  // No team, team chooser, teams page
  "noTeam.title": "Your account is connected. Next, join a team",
  "noTeam.body": "Accept an invitation or create a team on the website, then come back and refresh.",
  "noTeam.open": "Join or create a team",
  "noTeam.refresh": "I have joined; refresh",
  "noTeam.refreshed": "Team list refreshed",
  "choose.title": "Which team first?",
  "choose.body": "This only sets what you browse here. You can switch at the top at any time.",
  "choose.pick": "Choose",
  "teams.title": "My teams",
  "teams.body": "Switching what you browse never changes a running session or a paired device.",
  "teams.browse": "Open the workbench",
  "teams.manage": "Manage team",
  "teams.view": "View team",
  "teams.settings": "Settings",
  "team.workspaceTitle": "Team workspace",
  "team.usageTitle": "Last 30 days",
  "team.usageScope": "Only your own usage in this team",
  "team.currentQuota": "Current availability, independent of the history range.",
  "team.periodUsage": "Period usage",
  "team.periodLabel": "Time range",
  "team.periodDays": "Last {count} days",
  "team.now": "now",
  "team.byComputer": "By DSH",
  "team.computerHint": "Only team-routed usage is counted. Historical usage without a recorded DSH is listed separately.",
  "team.computersUnavailable": "DSH statistics need a newer Teamwork server.",
  "team.unknownComputer": "DSH not recorded",
  "team.unnamedComputer": "Unnamed DSH",
  "team.computerTokens": "Input {input} · Output {output} tokens",
  "team.sharePoints": "Bars show the share of points.",
  "team.shareCalls": "Bars show the share of calls when points total 0.",
  "team.trendMetric": "Chart metric",
  "team.trendHint": "Hover, focus or tap a day to view usage.",
  "team.zeroPoints": "There was usage, with 0 points. Switch to calls to see activity.",
  "team.zeroCalls": "No model calls; metered services may still consume points.",
  "team.usageLoading": "Loading…",
  "team.usageUnavailable": "This could not be read. Try again later.",
  "team.points": "Points",
  "team.calls": "Calls",
  "team.callsNote": "Model calls",
  "team.unpriced": "{count} without points yet",
  "team.pointsNote": "Model calls and other metered use",
  "team.input": "Input tokens",
  "team.inputNote": "{cached} from cache",
  "team.output": "Output tokens",
  "team.outputNote": "{reasoning} reasoning",
  "team.daily": "Points by day",
  "team.dayDetail": "{day} · {count} calls",
  "team.peak": "Busiest day: {points} points",
  "team.noUsage": "No calls in this team in the last 30 days.",
  "team.byModel": "By model and service",
  "team.pointsCount": "{points} points",
  "team.callsCount": "{count} calls",
  "team.usageDetail": "Open in the web console",
  "team.budgetTitle": "Current quota",
  "team.budgetReset": "Resets {time}",
  "team.nearLimit": "{who} {period} budget is {threshold}% used",
  "team.scope.team": "The team’s",
  "team.scope.member": "Your",
  "team.scope.provider": "A provider’s",
  "team.period.day": "daily",
  "team.period.month": "monthly",
  "teams.workspaceChange": "Change directory",
  "teams.directoryUse": "Use this directory",
  "teams.directoryPath": "Directory path",
  "teams.directoryUp": "Up one level",
  "teams.directoryEmpty": "No visible subfolders",
  "teams.directoryHidden": "Show hidden folders",
  "teams.workspaceSaved": "Team workspace updated",
  "teams.workspaceHint": "New sessions for this team prefer this directory. The mobile app and web console can only use authorized directories.",
  "teams.workspaceUnset": "No local workspace",
  "teams.workspaceCopy": "Copy workspace path",
  "teams.workspaceCopied": "Workspace path copied",
  "teams.workspaceCopyUnavailable": "This page cannot use the clipboard. The workspace path is {path}",
  // Resource tabs
  "tabs.presets": "Presets",
  "tabs.models": "Models",
  "tabs.plugins": "Plugins",
  "tabs.skills": "Skills",
  "search.label": "Search this page",
  "search.placeholder": "Search by name or purpose",
  "empty.noMatch": "Nothing matches",
  // Team assistant
  "assistant.body": "Ask it in a session about your team’s presets, models and plugins, your usage and budget. It can share a preset or plugin of yours with the team. Admins can also manage the team through it, with your approval for every change.",
  "assistant.examples": "Try asking",
  "assistant.ask": "Ask the assistant",
  // Presets
  "preset.notReady": "Not ready",
  "preset.details": "Details",
  "preset.newSession": "Start a session",
  "preset.toolsMissing": "Required tools are missing: {tools}. Install or enable them in DSH’s plugin manager.",
  "tabs.connectors": "Connectors",
  "more.team": "Team",
  "more.users": "{count} using",
  "more.recommended": "Recommended · v{version}",
  "more.pinned": "Pinned to v{version}",
  "more.follow": "Follow latest",
  "more.following": "This DSH now follows the latest version.",
  "more.pin": "Stay on v{version}",
  "more.updating": "v{from}, updating to v{to}",
  "more.pinHint": "Keep this version on this DSH; a newer one waits until you follow the latest again.",
  "more.pinnedHere": "This DSH stays on v{version} until you follow the latest version.",
  "more.install": "Install here",
  "more.installed": "Installed on this DSH.",
  "more.failed": "Could not read the team’s other presets and plugins.",
  "here.removed": "Removed from this DSH.",
  "preset.tools": "Tools",
  "preset.noTools": "None required",
  "preset.required": "Required",
  "preset.optional": "optional",
  "preset.version": "Version",
  "preset.versionValue": "v{version}. A newer version arrives with the next sync after an admin publishes it.",
  "preset.toolsNote": "Tools are checked for the current session, again when you switch sessions, and before every request.",
  "tool.available": "available",
  "tool.conditional": "checked when run",
  "tool.missing": "missing",
  "tool.unknown": "not checked yet",
  "list.separator": ", ",
  // Models
  "model.body": "Called by the team’s server, so the provider key stays there. Opens a session on it; other sessions and your local default stay as they are.",
  "model.context": "{tokens} tokens context window",
  "model.maxOutput": "{tokens} tokens max output",
  "model.ioImage": "Input: text and images. Output: text.",
  "model.ioText": "Input: text. Output: text.",
  "model.ioUnknown": "Input: text. Output: text. Image input is unspecified.",
  "model.noWorkspace": "Add a workspace in DSH first, then start a session.",
  "model.noContextWindow": "The team model “{name}” has no context window (contextWindow) configured, so it cannot be used yet. Ask a team admin to set it in the console, then sync again.",
  "model.offline": "The team model “{name}” has been taken offline by the service that hosts it, so it cannot be used. Choose another model.",
  // Plugins
  "plugin.ready": "Enabled",
  "plugin.missing": "Not installed",
  "plugin.disabled": "Installed, not enabled",
  "plugin.versionMismatch": "Different local version",
  "plugin.failed": "Failed to load",
  "plugin.pending": "Waiting to load",
  "plugin.unknown": "Cannot confirm",
  "plugin.confirmTitle": "Install and enable {spec}?",
  "plugin.confirmBody": "This runs the plugin’s code on your computer, at the version the team pins.",
  "plugin.confirm": "Install and enable",
  "catalog.plugins.title": "Team plugins",
  "catalog.plugins.hint": "Every plugin the team shares, yours included, recommended first, marked where this DSH has it. Installing runs its code on this DSH only, after you confirm.",
  "catalog.plugins.empty": "Nobody has shared a plugin with this team yet.",
  "catalog.presets.title": "Team presets",
  "catalog.presets.hint": "Every preset the team shares, yours included, recommended first, marked where this DSH has it. Installing adds it to this DSH only.",
  "catalog.presets.empty": "Nobody has shared a preset with this team yet.",
  "catalog.skills.title": "Team skills",
  "catalog.skills.hint": "Every skill the team shares, yours included, recommended first, marked where this DSH has it. Installing offers it to every session on this DSH only.",
  "catalog.skills.empty": "Nobody has shared a skill with this team yet.",
  "plugins.local.title": "Local plugins",
  "plugins.local.hint": "Every plugin in this DSH profile, Teamwork aside, and whether it is in the team. Sharing packs and checks the exact local version; nothing uploads before you confirm.",
  "plugins.local.empty": "This DSH profile has no plugins besides Teamwork.",
  "catalog.byMe": "Shared by you",
  "plugins.inTeam": "In the team",
  "catalog.upload": "Share to team",
  "catalog.reshare": "Share again",
  "catalog.withdraw": "Withdraw",
  "plugins.enabled": "Enable {name}",
  "plugins.replace": "Use team version",
  "plugins.replaceTitle": "Replace v{local} on this DSH with the team’s v{team}?",
  "plugins.replaceBody": "This uninstalls {spec} from this DSH profile, then installs and enables the version the team pins, running its code. Changes you made to the local copy are not kept.",
  "catalog.withdrawTitle": "Withdraw {name} from {team}?",
  "catalog.withdrawBody": "Members who installed it keep it; nobody can install it until you share it again.",
  "catalog.installed": "On this DSH",
  "plugins.localVersion": "This DSH has v{version}",
  "plugins.added": "Added, not installed yet",
  "catalog.withdrawn": "Withdrawn",
  "catalog.shared": "Shared · v{version}",
  "catalog.unshared": "Not shared",
  "catalog.update": "Update in team",
  "catalog.more": "More actions for {name}",
  "local.column.name": "Name",
  "local.column.detail": "ID or address",
  "local.column.status": "Status",
  "catalog.fromTeam": "From the team",
  "catalog.uninstall": "Uninstall",
  "plugins.uninstallTitle": "Uninstall {spec} from this DSH?",
  "plugins.uninstallBody": "This removes the package from this DSH profile. The plugin stays in the team, and you can install it again.",
  "local.failed": "Could not read the local plugin list.",
  "local.unavailable": "Check its diagnostics before sharing",
  "local.fromTeamwork": "Installed from Teamwork",
  "localPreset.title": "Local presets",
  "localPreset.hint": "Your native presets, excluding DSH built-ins and team presets. Convertible presets can be shared after an exact preview.",
  "localPreset.empty": "No user-authored local presets are declared in this profile.",
  "localPreset.failed": "Could not read the local preset list.",
  "localPreset.unavailable": "Cannot convert without losing capabilities",
  "presetShare.prompt": "Persona prompt",
  "presetShare.previewTitle": "Publish preset {name} to {team}?",
  "presetShare.previewBody": "The complete converted preset was checked locally. Publishing creates or updates a team preset; it does not change this native preset.",
  "skillShare.title": "Your local skills",
  "skillShare.hint": "The skills on this computer: yours in DSH’s skills folder (~/.agents/skills), then those installed from the team. Each of yours is checked here before you share it; sharing installs it nowhere, and the team’s admins may recommend it.",
  "skillShare.empty": "No skill is in DSH’s skills folder on this computer.",
  "skillShare.failed": "Could not read the local skills.",
  "skillShare.unavailable": "Cannot be shared as it is",
  "skillShare.previewTitle": "Share skill {name} with {team}?",
  "skillShare.previewBody": "The skill’s folder was packed and checked on this computer. Sharing uploads exactly this and publishes it in your name; members install it themselves.",
  "skillShare.files": "Files ({count})",
  "connectors.title": "This team’s connectors",
  "connectors.hint": "Run by the Teamwork service with your own account, so no credential is on this computer. Their tools are in sessions on this team’s presets.",
  "connectors.unserved": "This server runs no connectors: connectors are on the Teamwork service.",
  "connectors.empty": "No connectors in this team yet. Add one on the service.",
  "connectors.manage": "Manage connectors",
  "connectors.team": "The team’s",
  "connectors.mine": "Yours",
  "connectors.column.owner": "Owner",
  "connectors.state.ready": "Ready",
  "connectors.state.connect": "Not connected",
  "connectors.state.reconnect": "Sign-in expired",
  "connectors.state.held_out": "Same name as a team connector",
  "connectors.connect": "Connect",
  "connectors.reconnect": "Reconnect",
  "connectors.rename": "Rename",
  "connectors.waiting": "Unavailable connectors: {count}. Check for an expired sign-in or a name conflict.",
  "mcpLocal.title": "Local MCP servers",
  "mcpLocal.hint": "The servers in this DSH’s own MCP settings, in every session here; their secrets stay in DSH.",
  "mcpLocal.empty": "This DSH’s MCP settings hold no server.",
  "mcpLocal.failed": "This DSH’s MCP servers could not be read.",
  "mcpLocal.state.connected": "Connected",
  "mcpLocal.state.connecting": "Connecting",
  "mcpLocal.state.disabled": "Off",
  "mcpLocal.state.failed": "Failed",
  "mcpLocal.state.closed": "Not connected",
  "share.target": "Share as",
  "share.new": "A new team plugin",
  "share.name": "Name",
  "share.description": "Description",
  "share.previewTitle": "Publish {spec} to {team}?",
  "share.updateTitle": "Update {name} to v{version} in {team}?",
  "share.previewBody": "The archive was checked locally. Publishing makes it visible in the team catalog; it does not install it on anyone’s computer.",
  "share.confirm": "Publish to team",
  "share.files": "{count} files, {size} MiB",
  "share.publishedSynced": "Published v{version} and synced. It is installed on this DSH and follows its latest version; other computers install it from their own panel.",
  "share.updatedSynced": "Published v{version} and synced. Every computer that follows the latest version moves to it.",
  "share.publishedNotSynced": "Published team asset v{version}, but sync failed. Retry sync before installing.",
  // Footer budget
  "budget.loading": "Loading budget…",
  "budget.unavailable": "Budget unavailable",
  "budget.exhausted": "Budget used up",
  "budget.unconfirmed": "Budget being settled",
  "budget.remaining": "{points} points left",
  "budget.tokenLimited": "Token limit set",
  "budget.unlimited": "No budget limit",
  "budget.hint": "Your budget in the selected team; the model or provider may still have its own limits. Switching what you browse never changes the current session.",
  // Account
  "account.title": "Account",
  "account.editOnWeb": "Edit profile on the web",
  "account.noTeams": "You haven’t joined a team yet.",
  "account.leaveTeam": "Leave team",
  "account.leaveTeamLabel": "Leave {team} on the web",
  "account.leaveTeamHint": "Open the web console and choose Leave team in the team menu.",
  "account.readFailed": "Could not read your profile",
  "account.unnamed": "Teamwork user",
  "account.noEmail": "No email",
  "account.connection": "DSH connection",
  "account.signOut": "Sign out",
  "account.signOutTitle": "Sign out of Teamwork?",
  "account.signOutConfirm": "Confirm sign-out",
  "account.switch": "Switch account",
  "account.switchTitle": "Switch Teamwork account?",
  "account.signOutBody": "You can sign in again at any time, and the team resources sync back. Team model requests in progress may be affected.",
  "account.switchConfirm": "Sign out and switch",
  "account.signedOut": "Signed out of Teamwork",
  "signOut.removes": "Removed from this computer",
  "signOut.keeps": "Kept",
  "signOut.token": "Sign-in token",
  "signOut.tokenDetail": "Also revoked on the server",
  "signOut.teams": "Team configuration and presets",
  "signOut.separator": ", ",
  "signOut.knowledge": "Knowledge copy",
  "signOut.documents": "{count} documents",
  "signOut.archives": "Plugin archives no installed plugin uses",
  "signOut.archivesDetail": "{count} · {size} MB",
  "signOut.archivesUnknown": "None, as the installed plugins could not be read",
  "signOut.remote": "Remote access",
  "signOut.remoteDetail": "Native DSH Web turns off and the phone relay disconnects",
  "signOut.installed": "Installed team plugins and their archives",
  "signOut.installedDetail": "{count} archives · DSH reads them to reinstall or repair; uninstall in Plugins",
  "signOut.installedWhy": "DSH reads them to reinstall or repair; uninstall in Plugins",
  "signOut.sessions": "Local session history",
  "signOut.sessionsDetail": "It may hold team knowledge and team model output; delete sessions in DSH if needed",
  "signOut.devices": "Device PIN and paired devices",
  "signOut.devicesDetail": "They belong to this computer and stay when the account changes",
  "signOut.server": "Server choice and server data",
  "signOut.serverDetail": "Your artifacts, suggested changes and knowledge stay on the server",
  // Sign-in
  "signIn.title": "DSH Teamwork",
  "signIn.reconnect": "Reconnect Teamwork",
  "signIn.cardTitle": "Sign in or create a Teamwork account",
  "signIn.cardBody": "Complete authorization in your browser to enter your team’s collaborative space.",
  "signIn.waitingTitle": "Waiting for authorization",
  "signIn.pasteTitle": "Paste the code from the page",
  "signIn.step2Paste": "Authorize, then paste the code shown on the page below (valid for two minutes)",
  "signIn.waiting": "Waiting for you to confirm in the browser. Your team’s resources will appear here when you finish.",
  "signIn.openPage": "Open the authorization page",
  "signIn.otherComputer": "Browser on another computer? Sign in with a code instead",
  "signIn.restart": "Start again",
  "signIn.expiredTitle": "This sign-in timed out",
  "signIn.expiredBody": "Open the authorization page again; a code from the old page does not work for a new sign-in.",
  "signIn.start": "Continue in your browser",
  "signIn.paste": "The code shown on the page",
  "signIn.finish": "Finish",
  "signIn.done": "Signed in, and team resources are synced",
  "signIn.resourcesTitle": "Manage AI resources centrally",
  "signIn.resourcesBody": "Use models connected and managed by your team, with no individual setup required. Admins can set fine-grained token budgets for each member.",
  "signIn.practicesTitle": "Share agent best practices",
  "signIn.practicesBody": "Share DSH presets, plugins and skills, turning proven practices into workflows everyone can reuse.",
  "signIn.assetsTitle": "Turn business work into digital assets",
  "signIn.assetsBody": "Team knowledge bases and shared pages bring documents, results and experience together, so people and agents can collaborate and keep building on them.",
  // Server
  "server.label": "Server",
  "server.change": "Change",
  "server.field": "Server address",
  "server.hint": "For a self-hosted team or local development, enter your DSH Teamwork address, for example http://localhost:3800. You sign in again after changing it.",
  "server.saveSignOut": "Sign out and switch server",
  "server.save": "Save",
  "server.reset": "Back to {host}",
  "server.wasReset": "Back on the default server",
  "server.changed": "Server changed",
  // Phones
  "phones.title": "Devices",
  "phones.how1": "Install the DSH Teamwork app on your phone, or open My DSH in the Teamwork web console, signed in to the same account as this computer.",
  "phones.how2": "Make a code below, then scan it in the app or type it in My DSH.",
  "phones.how3": "Check that both screens show the same safety code, then confirm here.",
  "phones.step1": "Scan or enter the code",
  "phones.step2": "Check the safety code",
  "phones.step3": "Paired",
  "phones.stepsLabel": "Pairing steps",
  "phones.requestTitle": "{device} wants to pair",
  "phones.safetyLabel": "Safety code",
  "phones.confirmOrder": "First tap “Codes match” on the device, then confirm here.",
  "phones.waitDevice": "Waiting for the device to confirm…",
  "phones.paired": "Paired devices",
  "phones.columnDevice": "Device",
  "phones.columnActivity": "Activity",
  "phones.columnActions": "Actions",
  "phones.security": "Security",
  "phones.repairAction": "Pair again",
  "phones.pinChangeNote": "Saving closes every open device connection; each reconnects with the new PIN.",
  "phones.body": "Use the DSH on this computer from the phone app or My DSH in the Teamwork web console.",
  "relay.offTitle": "Device access is not on",
  "relay.offBody": "This server offers no device access, or this account is in no team yet.",
  "relay.connectingTitle": "Connecting to the relay…",
  "relay.connectingBody": "Pairing and unpairing wait until it connects.",
  "relay.refusedTitle": "The relay refused this computer",
  "relay.refusedBody": "This account may be in no team, its sign-in may have expired, or another DSH is connected as this computer, in which case this one reconnects by itself once that one quits. Joining a team reconnects it at the next sync; otherwise sign out and in again.",
  "phones.failed": "The device action did not finish",
  "phones.expiredTitle": "The pairing code expired.",
  "phones.newCode": "Make a new code",
  "phones.emptyTitle": "Use this computer’s DSH on your phone or in a browser",
  "phones.pinTitle": "Device PIN",
  "phones.pinHint": "Paired devices enter a four-digit PIN before they reach this computer.",
  "phones.pinOn": "On",
  "phones.pinOff": "Off",
  "phones.pin": "New PIN",
  "phones.pinConfirm": "Repeat PIN",
  "phones.pinMismatch": "The two PINs differ.",
  "phones.pinEnable": "Turn on",
  "phones.pinChange": "Change",
  "phones.pinSave": "Save PIN",
  "phones.pinCancel": "Cancel",
  "phones.pinDisable": "Turn off",
  "phones.pinDisableTitle": "Turn off the device PIN?",
  "phones.pinDisableBody": "Paired devices will reach this computer without a PIN. Pairing and encryption still apply.",
  "phones.webTitle": "Native DSH Web",
  "phones.webHint": "Open this DSH’s whole Web interface from My DSH on the web and from the phone app, for the account signed in here.",
  "phones.webEnable": "Turn on",
  "phones.webEnableTitle": "Turn on native DSH Web?",
  "phones.webEnableBody": "The Teamwork server will carry this DSH’s full Web interface, settings and plugins included, to the account signed in here. The server terminates its HTTPS. Signing out or changing server turns it off.",
  "phones.webTurnedOn": "Native DSH Web is on",
  "phones.webTurnedOff": "Native DSH Web is off",
  "phones.webBlockedPin": "Not available while a device PIN is set.",
  "phones.webBlockedWorkspace": "This computer restricts remote access. Use the team console or mobile app instead of the full DSH web interface.",
  "phones.webBlockedWeb": "Needs DSH’s own Web server on this computer (dsh web).",
  "phones.webInUse": "In use now: {count} connections.",
  "phones.webLastUsed": "Last used {time}.",
  "phones.webDisconnect": "Disconnect all",
  "phones.webDisconnected": "Every native DSH Web session is ended",
  "phones.pinTurnedOn": "Device PIN on",
  "phones.pinChanged": "Device PIN changed",
  "phones.pinTurnedOff": "Device PIN off",
  "phones.pair": "Pair a device",
  "phones.requested": "asked {time}",
  "phones.waiting": "Waiting for you",
  "phones.handshake": "Setting up the encrypted connection…",
  "phones.reject": "Reject",
  "phones.rejected": "Rejected",
  "phones.accept": "Pair",
  "phones.accepted": "{device} is paired",
  "phones.lastUsed": "Last used {time}",
  "phones.pairedAt": "Paired {time}",
  "phones.repair": "Pair again",
  "phones.unpair": "Unpair",
  "phones.unpairTitle": "Unpair {device}?",
  "phones.unpairBody": "The device disconnects at once and needs a new code to reach this computer again.",
  "phones.unpaired": "Unpaired",
  "phones.scan": "Scan with the DSH Teamwork app",
  "phones.manual": "Or enter the code in the app, or in My DSH in the web console:",
  "phones.expires": "Expires in {time} · works once",
  "phones.hide": "Cancel",
  "phones.qr": "Pairing QR code",
  "devices.kind.ios": "iOS phone",
  "devices.kind.android": "Android phone",
  "devices.kind.web": "Web browser",
  "kb.agent": "Agent",
  "agent.ask": "Ask the agent",
  "agent.lead": "Start a session with the team’s assistant:",
  "agent.other": "Something else…",
  "agent.openSession": "Open this session",
  "agent.bySession": "this computer’s session “{title}”",
  "agent.askLabel": "Ask the knowledge base",
  "agent.askPlaceholder": "Ask the knowledge base, such as “How do we ship a release?”",
  "agent.askSend": "Ask the agent",
  "agent.askPrompt": "Answer from the team’s knowledge base, and cite the documents you use: {question}",
  "agent.document": "The team document “{title}” ({citation}).",
  "agent.document.askTemplate": "Answer from this document and cite the sections you use.\n\nMy question: [replace this with your question]\n\nFor example:\n- What are the main points?\n- What steps and cautions apply when I [task]?\n- What is unclear, contradictory, or likely out of date?",
  "agent.space": "The team’s knowledge space “{name}” (space {id}).",
  "agent.space.overview": "Write an overview",
  "agent.space.overviewPrompt": "Read its documents and write an overview of the space that links to each one, then add it with teamwork_knowledge.",
  "agent.space.stale": "Find stale documents",
  "agent.space.stalePrompt": "Go through its documents and list the ones that look out of date or repeat one another, and say why.",
  "agent.space.tidy": "Suggest a structure",
  "agent.space.tidyPrompt": "Suggest a clearer folder structure for its documents. Change nothing until I agree.",
  "agent.artifact": "The team artifact “{title}” (artifactId {id}, version {version}).",
  "agent.artifact.change": "Change it",
  "agent.artifact.changePrompt": "Open this version with teamwork_artifact, make this change, and publish it as the next version: ",
  "agent.artifact.summary": "Summarize it",
  "agent.artifact.summaryPrompt": "Open it with teamwork_artifact and summarize what it shows.",
  "agent.artifact.review": "Check it",
  "agent.artifact.reviewPrompt": "Open it with teamwork_artifact, check its content for mistakes and anything that would not display well, and list what you find.",
  "kb.title": "Knowledge",
  "kb.emptyTitle": "Team knowledge, in one place",
  "kb.emptyHow": "Spaces hold the documents that members and agents maintain together.",
  "kb.noSpacesAdmin": "Create the first space to start your team’s knowledge base.",
  "kb.noSpaces": "No knowledge space is available to you yet.",
  "kb.documentList": "Documents",
  "kb.viewOptions": "View options",
  "kb.filterBy": "Filter by",
  "kb.find": "Find a document",
  "kb.searchSpace": "Search in {space}",
  "kb.clearFind": "Stop finding",
  "kb.spaceActions": "More for {name}",
  "kb.folderActions": "More for the folder {name}",
  "kb.more": "More",
  "kb.proposalsWaiting": "Proposals · {n} waiting on you",
  "kb.manage.moveTitle": "Move “{title}”",
  "common.close": "Close",
  "kb.changesTitle": "What changed lately",
  "kb.today": "Today",
  "kb.yesterday": "Yesterday",
  "kb.created": "New document",
  "kb.noNote": "No note",
  "kb.nothingWaiting": "Nothing waits on you.",
  "kb.suggestedBy": "{name} suggests a change to {title}",
  "kb.suggestedByAgent": "{name}’s agent suggests a change to {title}",
  "kb.savedByAgent": "{name}’s agent saved a change to {title}",
  "kb.actedByAgent": "{name}’s agent changed {title}",
  "kb.mentioned": "You are mentioned in {title}",
  "kb.seeChange": "See the change",
  "kb.undo": "Undo",
  "kb.undoTitle": "Undo this change to {title}?",
  "kb.undoNote": "Version {n} is restored as a new version; nothing is lost.",
  "kb.undone": "Undid the change to {title}.",
  "kb.allSuggested": "All suggested changes",
  "kb.allMentions": "Everything mentioning you",
  "kb.holds": "{documents} documents · {folders} folders",
  "kb.recentlyChanged": "Recently changed",
  "kb.template": "Start from",
  "kb.templateHint": "{{title}} and {{date}} in a template become the new title and today’s date.",
  "kb.blankDocument": "A blank document",
  "kb.showAs": "Show the change",
  "kb.inText": "In the text",
  "kb.byLine": "Line by line",
  "kb.sectionLink": "Copy a link to this section",
  "kb.sectionCopied": "Link to the section copied.",
  "kb.comment": "Comment",
  "kb.pendingToDecide": "{n} suggested changes to this document wait for you",
  "kb.pendingMine": "{n} suggested changes to this document wait for an editor",
  "kb.pendingOpen": "Review",
  "kb.reviewChanges": "Review changes",
  "kb.attention": "Proposal to review",
  "kb.mentionNotice": "You are mentioned in this document.",
  "kb.mentionOpen": "View mention",
  "kb.failed": "Could not load this team’s knowledge.",
  "kb.loadFailed": "Could not load this.",
  "kb.tree": "Spaces and documents",
  "kb.home": "Knowledge home",
  "kb.proposals": "Proposals",
  "kb.mentions": "Mentions",
  "kb.deleted": "Archived",
  "kb.spaceEmpty": "No documents yet.",
  "kb.lead": "The team’s documents, which people and their agents keep together. Each change says who made it, a person or their agent, and from which computer.",
  "kb.search": "Search every document you read",
  "kb.waiting": "Waiting on you",
  "kb.toDecide": "To decide",
  "kb.recent": "Lately",
  "kb.noChanges": "Nothing changed lately.",
  "kb.versionN": "Version {n}",
  "kb.latest": "Version {n} · latest",
  "kb.spaces": "Spaces",
  "kb.documents": "{count} documents",
  "kb.changed": "changed {when}",
  "kb.readMembers": "Its members read it",
  "kb.readTeam": "The team reads it",
  "kb.reviews": "Agents suggest",
  "kb.reviewsHint": "An agent’s change here is a proposal its owner decides.",
  "kb.direct": "Editors and their agents change it directly",
  "kb.readOnly": "Read only",
  "kb.mentionOwner": "You are its owner",
  "kb.activity.root": "the space’s root",
  "kb.activity.document_renamed": "Renamed from “{before}”",
  "kb.activity.document_moved": "Moved from {before} to {after}",
  "kb.activity.document_deleted": "Archived",
  "kb.activity.document_restored": "Restored from archive",
  "kb.activity.document_purged": "Deleted for good",
  "kb.activity.folder_renamed": "Folder renamed from “{before}”",
  "kb.activity.folder_deleted": "Folder deleted",
  "kb.activity.space_renamed": "Space renamed from “{before}”",
  "kb.activity.space_settings": "Settings changed: {before} → {after}",
  "kb.activity.space_access": "Access changed: {before} → {after}",
  "kb.activity.space_deleted": "Space deleted",
  "kb.activity.proposal_accepted": "Suggested change accepted",
  "kb.activity.proposal_declined": "Suggested change declined",
  "kb.activity.proposal_declinedWhy": "Suggested change declined: {reason}",
  "kb.activity.other": "Changed ({action})",
  "kb.unavailable": "This is not available to you, or it was deleted.",
  "kb.fromCopy": "From this computer",
  "kb.fromCopyHint": "Read from the knowledge copy on this computer, which your agents search; the server’s answer replaces it when it is newer.",
  "kb.offline": "Server not reached",
  "kb.backToLatest": "Show the latest",
  "kb.history": "History",
  "kb.lastChange": "This version",
  "kb.backlinks": "Linked from",
  "kb.attachments": "Files",
  "kb.whatChanged": "What changed",
  "kb.compareTitle": "What version {n} changed",
  "kb.proposalsNote": "Changes not yet in their documents: those to spaces you edit, and your own. In a space whose owner reviews agents, every agent’s change is one.",
  "kb.state.pending": "Pending",
  "kb.state.accepted": "Accepted",
  "kb.state.declined": "Declined",
  "kb.state.withdrawn": "Withdrawn",
  "kb.allProposals": "All",
  "kb.noPending": "No proposals are waiting.",
  "kb.noProposals": "No proposals yet.",
  "kb.onVersion": "on version {n}",
  "kb.stale": "Stale",
  "kb.proposedBy": "Proposed by",
  "kb.why": "Why",
  "kb.declinedWhy": "Declined: {reason}",
  "kb.acceptedAs": "Accepted as version {n}.",
  "kb.staleNote": "The document changed after this was proposed, so it cannot be accepted as it is.",
  "kb.proposed": "Proposed",
  "kb.mentionsNote": "Documents you read that mention you, the newest change first.",
  "kb.noMentions": "No document mentions you.",
  "kb.deletedNote": "Archived documents can be restored at any time.",
  "kb.noDeleted": "No archived documents.",
  "kb.deletedBy": "Archived by {name} {when}",
  "kb.attach.tooLarge": "{name} is larger than 20 MB, the most a file may be.",
  "kb.attach.type": "{name} is not a kind of file a document can hold.",
  "kb.attach.uploading": "Uploading…",
  "kb.comments.title": "Comments",
  "kb.comments.none": "No comments. Select words in the text to comment on them.",
  "kb.comments.new": "New comment",
  "kb.comments.placeholder": "Say something about these words",
  "kb.comments.post": "Comment",
  "kb.comments.reply": "Reply",
  "kb.comments.resolve": "Resolve",
  "kb.comments.reopen": "Reopen",
  "kb.comments.resolved": "Resolved ({count})",
  "kb.comments.resolvedBy": "Resolved by {name}",
  "kb.comments.delete": "Delete comment",
  "kb.comments.deleteTitle": "Delete this comment?",
  "kb.decide.accept": "Accept",
  "kb.decide.accepted": "Accepted: it is the document’s next version.",
  "kb.decide.decline": "Decline",
  "kb.decide.declined": "Declined.",
  "kb.decide.declineTitle": "Decline the change to “{title}”?",
  "kb.decide.declineNote": "Its author sees your reason.",
  "kb.decide.reason": "Why (optional)",
  "kb.decide.withdraw": "Withdraw",
  "kb.decide.withdrawn": "Withdrawn.",
  "kb.edit.suggest": "Suggest a change",
  "kb.edit.autoNote": "Edited in DSH",
  "kb.edit.saved": "Saved",
  "kb.edit.saving": "Saving…",
  "kb.edit.unsaved": "Unsaved changes",
  "kb.edit.proposing": "Suggesting a change",
  "kb.edit.restored": "Your unsaved change from before is back.",
  "kb.edit.save": "Save",
  "kb.edit.saveNow": "Save now",
  "kb.edit.conflict": "The document changed to version {n} while you edited it. Your text is kept: look at what changed, then save yours on top of it.",
  "kb.edit.compare": "What changed",
  "kb.edit.rebase": "Save mine on top",
  "kb.edit.rebasePropose": "Use the new version",
  "kb.edit.discard": "Discard mine",
  "kb.edit.giveUpTitle": "Discard your suggested change?",
  "kb.edit.giveUpNote": "It was not sent; what you typed goes.",
  "kb.edit.keepEditing": "Keep editing",
  "kb.edit.mine": "Your text",
  "kb.edit.note": "What you changed and why",
  "kb.edit.notePlaceholder": "What you changed and why, for the editor who decides",
  "kb.edit.send": "Send for review",
  "kb.edit.nothing": "Nothing changed.",
  "kb.edit.proposed": "Sent. An editor of the space accepts or declines it.",
  "kb.err.stale": "The document changed meanwhile.",
  "kb.err.nameTaken": "That name is taken here.",
  "kb.err.folderNotEmpty": "Only an empty folder can be deleted. Move or delete what is in it first.",
  "kb.err.tooLarge": "That is too large: a document is at most 1 MB and a file 20 MB.",
  "kb.err.teamFull": "The team’s files are at their limit; an administrator has to make room.",
  "kb.err.notEditor": "Only an editor of the space can do that.",
  "kb.err.notAuthor": "Only its author can do that.",
  "kb.err.decided": "It was already decided.",
  "kb.err.ownerNotEditor": "The owner has to be an editor of the space.",
  "kb.err.notInTeam": "Someone named is not in the team.",
  "kb.err.commentReply": "A reply cannot be answered; answer the thread.",
  "kb.err.storage": "Files cannot be stored right now. Try again later.",
  "kb.err.invalid": "That is not something the server accepts.",
  "kb.err.offline": "DSH could not be reached.",
  "kb.manage.rename": "Rename",
  "kb.manage.folder": "Folder",
  "kb.manage.move": "Move to folder",
  "kb.manage.moved": "Moved.",
  "kb.manage.root": "The space’s root",
  "kb.manage.restoreVersion": "Restore version {n}",
  "kb.manage.restoredVersion": "Version {n} is the latest again, as a new version.",
  "kb.manage.restore": "Restore",
  "kb.manage.restored": "“{title}” is back.",
  "kb.manage.purge": "Delete permanently",
  "kb.manage.purged": "“{title}” is deleted for good.",
  "kb.manage.purgeTitle": "Delete “{title}” for good?",
  "kb.manage.purgeNote": "Its every version, comment and file go, and it cannot be brought back.",
  "kb.manage.newDocument": "New document",
  "kb.manage.newFolder": "New folder",
  "kb.manage.newSpace": "New space",
  "kb.manage.space": "Space",
  "kb.manage.create": "Create",
  "kb.manage.createdNote": "Created in DSH",
  "kb.manage.name": "Name",
  "kb.manage.titlePlaceholder": "Title",
  "kb.manage.folderPlaceholder": "Folder name",
  "kb.manage.noSlash": "A name has no slash.",
  "kb.manage.renameFolder": "Rename folder",
  "kb.manage.deleteFolder": "Delete folder",
  "kb.manage.deleteFolderTitle": "Delete the folder “{name}”?",
  "kb.manage.deleteFolderNote": "Only an empty folder is deleted.",
  "kb.manage.settings": "Settings",
  "kb.manage.spaceSettings": "{name} settings",
  "kb.manage.settingsNote": "Team administrators and the space creator can always edit.",
  "kb.manage.templates": "Templates folder",
  "kb.manage.noTemplates": "No templates folder",
  "kb.manage.templatesNote": "Documents in this folder can be used as templates for new documents.",
  "kb.manage.spaceName": "Name",
  "kb.manage.renameSpace": "Rename space",
  "kb.manage.spacePlaceholder": "Space name",
  "kb.manage.newSpaceName": "Space name",
  "kb.manage.newSpaceNote": "New spaces are readable by the whole team. Limit reading and choose editors later in Space settings.",
  "kb.manage.spaceNameHint": "Up to 80 characters.",
  "kb.manage.owner": "Owner",
  "kb.manage.agentEdits": "An editor’s agent",
  "kb.manage.editsDirect": "Changes it directly",
  "kb.manage.editsReview": "Proposes, and the owner decides",
  "kb.manage.reading": "Who reads it",
  "kb.manage.readingTeamNote": "Every member can read it, in the console and in agent copies.",
  "kb.manage.readingMembersNote": "Only chosen readers, editors and team administrators can see it.",
  "kb.manage.readers": "Readers",
  "kb.manage.readersHint": "They can read the space and suggest changes.",
  "kb.manage.editors": "Editors",
  "kb.manage.editorsHint": "They can save versions, manage access and decide proposals.",
  "kb.manage.find": "Find a member by email",
  "kb.manage.noMatch": "No matching members.",
  "kb.manage.remove": "Remove {name}",
  "kb.manage.ownerHint": "The owner is told when an editor’s agent saves directly and must be able to edit this space.",
  "kb.manage.editsDirectNote": "An editor’s agent saves immediately and tells the owner; read-only members can still only suggest.",
  "kb.manage.editsReviewNote": "Every agent change is a proposal until an editor accepts it.",
  "kb.manage.save": "Save",
  "kb.manage.member": "Member",
  "kb.manage.reads": "Reads",
  "kb.manage.edits": "Edits",
  "kb.manage.saveAccess": "Save access",
  "kb.manage.saved": "Saved.",
  "kb.manage.deleteSpace": "Delete space",
  "kb.manage.deleteSpaceTitle": "Delete the space “{name}”?",
  "kb.manage.deleteSpaceNote": "Every folder, document, version and proposal in it is deleted, and cannot be brought back. Type its name to go on.",
  "kb.manage.typeName": "The space’s name",
  "kb.manage.nameMismatch": "Type “{name}” exactly to delete it.",
  // Loops
  "loops.title": "Waiting for you",
  "loops.count": "{count} to answer, close or decide",
  "loops.all": "All loops",
  "loops.none": "Nothing waits for you: no loops to answer and no changes to decide.",
  "loops.listFailed": "Could not list what waits for you.",
  "loops.asked": "{who} · {kind}",
  "loops.answered": "Your loop · {replied} of {total} replied",
  "loops.handling": "Handling",
  "loops.handle": "I'll handle it",
  "loops.bring": "Bring into a session",
  "loops.close": "Close",
  "loops.closed": "Loop closed",
  "loops.decline": "Decline",
  "loops.declineTitle": "Decline “{title}”?",
  "loops.declineNote": "Its owner reads your reason.",
  "loops.declineReason": "Why you decline",
  "loops.openConsole": "Open in the console",
  "loops.actions": "More for “{title}”",
  "loops.changed": "This loop has moved on: it was closed, or you already answered it.",
  "loops.gone": "This loop is no longer one you can see.",
  "loops.failed": "Could not do that. Try again.",
  "loops.kind.ask": "Question",
  "loops.kind.do": "Task",
  "loops.kind.review": "Review",
  "loops.kind.handoff": "Handoff",
  "loops.prompt.handle": "Teamwork loop {id} — a {kind} from {owner}: {title}\n\n{body}",
  "loopPage.handoff.team": "Team: {name} (ID: {id})",
  "loopPage.handoff.work": "Work in DSH",
  "loopPage.handoff.help": "How DSH helps",
  "loopPage.handoff.hint": "Opens a new session with the request, its ID, progress, and a cited starting plan when available. The draft is editable and is not sent automatically.",
  "loopPage.handoff.due": "Deadline: {at}",
  "loopPage.handoff.refs": "Linked references: {refs}",
  "loopPage.handoff.suggested": "Suggested starting plan (AI; verify against the source): {action}",
  "loopPage.handoff.plan": "Read the linked material and propose a plan before acting. Flag missing information. Only when I ask, draft a reply with teamwork_loop (reply, loopId {id}) for me to review and send.",
  "loops.prompt.reply": "Reply from {who}:\n{body}",
  "loops.prompt.bring": "Replies to my loop “{title}”.\n\nWhat I asked:\n{body}",
  "loops.overdue": "Overdue",
  "loops.dueHours": "Due in {count} h",
  "loops.dueDays": "Due in {count} d",
  "loops.snoozed": "Moved to later",
  "loops.later": "Remind me",
  "loops.inHour": "In an hour",
  "loops.tomorrow": "Tomorrow morning",
  "loops.wake": "Back to the list now",
  "loops.putOff": "Later ({count})",
  "loops.draft.replyTo": "Reply to “{title}”",
  "loops.draft.byAgent": "Drafted by your agent",
  "loops.draft.byYou": "Your draft",
  "loops.draft.warn": "Some cannot read its links",
  "loops.draft.review": "Check and send",
  "loops.draft.inConsole": "Edit in the console",
  "loops.draft.discard": "Discard",
  "loops.draft.discarded": "Draft discarded",
  "loops.draft.agentNote": "Your agent drafted this for {to}. Nothing is sent until you send it.",
  "loops.draft.note": "To {to}. Nothing is sent until you send it.",
  "loops.draft.everyone": "everyone in the team",
  "loops.draft.send": "Send",
  "loops.draft.body": "What it says",
  "loops.draft.cannotRead": "{people} cannot read what it links. A loop gives no access.",
  "loops.draft.replied": "Reply sent",
  "loops.draft.opened": "Loop sent",
  "loops.draft.gone": "This draft was already sent or discarded."
};
var zhCN = {
  "update.checking": "正在检查更新…",
  "update.current": "已是最新版",
  "update.attention": "查看更新状态",
  "update.blocked": "新版不兼容",
  "update.later": "稍后再说",
  "update.retry": "重新检查",
  "update.installed": "当前版本",
  "update.target": "新版本",
  "update.notes": "查看更新说明",
  "update.background": "转到后台",
  "update.installing": "正在升级…",
  "update.wait": "请保持 DSH 运行。升级生效时，面板可能会自动重新加载。",
  "update.restartHelp": "请先保存工作，完全退出 DSH 后再打开，使变更生效。",
  "update.unknown": "升级期间连接中断",
  "update.recover": "请确认网络连接后重新检查版本。重新检查不会自动安装插件。",
  "update.available": "升级至 v{version}",
  "update.incompatible": "v{version} 与当前 DSH 不兼容",
  "update.unsupported": "请在 DSH 中管理此安装",
  "update.upgradeFailed": "升级失败 · 请查看 DSH 插件管理",
  "update.failed": "检查失败 · 重试",
  "update.restart": "请重启 DSH",
  "update.applied": "已升级",
  "update.confirm": "请先保存工作。升级当前配置中的 Teamwork 可能会重新加载面板，或需要重启 DSH。",
  "update.action": "立即升级",
  "loopPage.invitation.action": "邀请同事",
  "loopPage.invitation.title": "邀请同事加入「{team}」",
  "loopPage.invitation.approval": "把单次邀请链接发给同事。对方登录并申请后，由团队管理员核对身份并确认加入。所有邀请都需要这次最终审核，包括管理员自己发出的链接。",
  "loopPage.invitation.passwords": "此服务器使用密码登录。同事需先有账号才能登录；新账号仍由管理员创建，邀请链接不会创建账号。",
  "loopPage.invitation.create": "生成邀请链接",
  "loopPage.invitation.oneUse": "限一人使用 · 24 小时内有效",
  "loopPage.invitation.mine": "我尚未使用的邀请（{count}）",
  "loopPage.invitation.private": "请私下分享，并在关闭前复制链接，完整链接仅展示一次。未使用的邀请可在这里撤销。",
  "loopPage.invitation.applications": "我的入队申请",
  "loopPage.invitation.waiting": "等待管理员审核",
  "loopPage.invitation.declined": "未获通过，可请同事重新邀请后再次申请。",
  "loopPage.invitation.applied": "申请已提交，你暂时还不是团队成员。管理员审核通过后，团队会出现在我的团队中；可刷新页面查看结果。",
  "loopPage.invitation.reviewTitle": "待审核的入队申请",
  "loopPage.invitation.reviewHint": "这些同事通过邀请链接申请加入。请先核对身份，审核通过前不能访问团队内容。 请核对对方的账号姓名、用户名和邮箱；持有链接本身不能证明身份。",
  "loopPage.invitation.invitedBy": "由 {name} 邀请",
  "loopPage.invitation.formerInviter": "已离队的同事",
  "loopPage.invitation.approve": "通过并加入",
  "loopPage.invitation.reject": "不通过",
  "loopPage.invitation.approveConfirm": "允许 {name} 以普通成员身份加入团队？",
  "loopPage.invitation.rejectConfirm": "不通过 {name} 的入队申请？",
  "loopPage.invitation.approved": "已通过，对方现已加入团队。",
  "loopPage.invitation.rejected": "已拒绝入队申请。",
  "loopPage.invitation.refresh": "刷新状态",
  "loopPage.invitation.acknowledge": "知道了",
  "loopPage.invitation.accepted": "已确认邀请。",
  "loopPage.invites.create": "生成一次性邀请",
  "loopPage.invites.created": "邀请已生成。请立即复制链接，之后不会再显示。",
  "loopPage.invites.link": "邀请链接（24 小时内有效）",
  "loopPage.invites.expires": "未使用的邀请，{at} 过期",
  "loopPage.invites.revoke": "撤销",
  "loopPage.invites.revoked": "邀请已撤销。",
  "loopPage.invites.title": "邀请",
  "loopPage.invites.description": "单次邀请链接，24 小时有效。所有受邀者都需要管理员最终确认，包括使用你自己发出的链接加入的人。",
  "loopPage.lifecycle.next": "接下来怎么推进",
  "loopPage.lifecycle.draftReply": "这份回复，确认后再发送",
  "loopPage.lifecycle.draftOpening": "发出之前，再确认一下",
  "loopPage.lifecycle.context": "查看原事项：{title}",
  "loopPage.lifecycle.replyingTo": "回复 {name}",
  "loopPage.lifecycle.discardHint": "确定丢弃这份草稿？它不会发送，丢弃后无法恢复。",
  "loopPage.lifecycle.confirmDiscard": "确认丢弃",
  "loopPage.lifecycle.result": "这件事的结果",
  "loopPage.lifecycle.closedWithoutNote": "发起人已确认完成，没有留下文字结论。",
  "loopPage.lifecycle.mode.reply": "回复同事",
  "loopPage.lifecycle.mode.follow-up": "继续追问",
  "loopPage.lifecycle.mode.complete": "写下结论",
  "loopPage.lifecycle.mode.forward": "转交同事",
  "loopPage.lifecycle.mode.decline": "婉拒这件事",
  "loopPage.lifecycle.caption.reply": "写下你确认过的答复，也可以先和 DSH 里的智能体一起处理。",
  "loopPage.lifecycle.caption.follow-up": "还有什么需要对方说明？",
  "loopPage.lifecycle.caption.complete": "定下了什么，还有哪些问题未解决？",
  "loopPage.lifecycle.caption.forward": "选一位接手的同事，补充需要交代的背景。",
  "loopPage.lifecycle.caption.decline": "说明为什么暂时无法处理这件事。",
  "loopPage.lifecycle.placeholder.reply": "写下确认过、准备告诉同事的答复…",
  "loopPage.lifecycle.placeholder.follow-up": "补充还没得到答案的问题，或需要澄清的细节…",
  "loopPage.lifecycle.placeholder.complete": "写下结果，以及已经约定的后续行动（可不填）…",
  "loopPage.lifecycle.placeholder.forward": "给接手同事的背景说明（可不填）…",
  "loopPage.lifecycle.placeholder.decline": "说说为什么无法帮忙处理这件事…",
  "loopPage.lifecycle.preview.reply": "预览回复",
  "loopPage.lifecycle.preview.follow-up": "预览追问",
  "loopPage.lifecycle.preview.complete": "预览结论",
  "loopPage.lifecycle.preview.forward": "预览转交",
  "loopPage.lifecycle.preview.decline": "预览婉拒",
  "loopPage.lifecycle.confirm.reply": "确认回复",
  "loopPage.lifecycle.confirm.follow-up": "确认追问",
  "loopPage.lifecycle.confirm.complete": "确认并完成",
  "loopPage.lifecycle.confirm.forward": "确认转交",
  "loopPage.lifecycle.confirm.decline": "确认婉拒",
  "loopPage.lifecycle.effect.reply": "回复会发送给事项里的所有参与人。",
  "loopPage.lifecycle.effect.follow-up": "追问会回到接收人的待办里，事项继续保持打开。",
  "loopPage.lifecycle.effect.complete": "这会结束事项，你写的结论会保留在记录中。",
  "loopPage.lifecycle.effect.forward": "将请 {name} 接手，你会继续关注这件事。",
  "loopPage.lifecycle.effect.decline": "原因会保留在事项中，不会发送你正在起草的回复。",
  "loopPage.compose.title": "想一起推进什么事？",
  "loopPage.compose.lead": "直接说需求，AI 帮你整理。发给谁、怎么说，最后由你确认。",
  "loopPage.compose.manualLead": "写下你想请同事帮忙的事，预览确认后再发送。",
  "loopPage.compose.input": "描述你想推进的事",
  "loopPage.compose.placeholder": "比如：请小博周五前看一下这版方案，重点关注风险和遗漏，给我一些修改建议。",
  "loopPage.compose.choose": "想找谁？",
  "loopPage.compose.organize": "帮我整理",
  "loopPage.compose.working": "正在整理…",
  "loopPage.compose.preview": "完善事项",
  "loopPage.compose.manual": "不用 AI，继续编辑",
  "loopPage.compose.reviewing": "发送前确认一下",
  "loopPage.compose.previewSend": "预览发送",
  "loopPage.compose.send": "确认发送",
  "loopPage.compose.sendHint": "只有点击确认，才会发送给你选中的同事。",
  "loopPage.compose.hint": "还不会发送。Ctrl / ⌘ + Enter 继续。",
  "loopPage.compose.back": "继续描述",
  "loopPage.compose.settings": "调整类型或时间",
  "loopPage.compose.due": "截止 {when}",
  "loopPage.compose.failureHint": "你写的内容还在，可以重试，也可以直接预览。",
  "loopPage.compose.tooLong": "内容较长，可以直接预览。AI 单次支持 2,000 字以内。",
  "loopPage.compose.noPeople": "先邀请一位同事，就能开始协作。",
  "loopPage.compose.done": "选好了",
  "loopPage.compose.suggestions.ask": "想请你帮我确认这个问题，并说明判断的依据。",
  "loopPage.compose.suggestions.review": "想请你看一下这版方案，重点关注风险和遗漏，给些修改建议。",
  "loopPage.compose.suggestions.handoff": "想请你接手这件事，我会补充目前的进展和接下来需要做的事。",
  "loopPage.workspace.dshHelp": "如何用 DSH 处理？",
  "loopPage.workspace.reviewReply": "收到回复，等你确认结果",
  "loopPage.workspace.closed": "这件事已告一段落",
  "loopPage.workspace.declined": "对方已婉拒这件事",
  "loopPage.workspace.lead": "找一位同事，把一件事一起推进到有结果。",
  "loopPage.workspace.loading": "正在整理你的事项…",
  "loopPage.workspace.needsYou": "接下来，需要你",
  "loopPage.workspace.caughtUp": "现在没有急着要你处理的事",
  "loopPage.workspace.next": "回复同事、检查草稿，或给收到的回复一个结论。",
  "loopPage.workspace.laterHint": "暂缓的事项留在下面，准备好了随时继续。",
  "loopPage.workspace.yours": "你发起的",
  "loopPage.workspace.from": "来自 {name}",
  "loopPage.workspace.waitingReply": "正在等同事回复",
  "loopPage.workspace.replyNeeded": "同事在等你的回复",
  "loopPage.workspace.following": "你正在关注这件事",
  "loopPage.workspace.titlePlaceholder": "想请同事帮忙做什么？",
  "loopPage.workspace.options": "事项类型与截止时间（可不填）",
  "loopPage.workspace.request": "这件事",
  "loopPage.workspace.replies": "回复与进展",
  "loopPage.workspace.noReplies": "还没有回复，有新进展会出现在这里。",
  "loopPage.workspace.ownerAction": "给这件事一个结果",
  "loopPage.workspace.responderAction": "回复同事",
  "loopPage.workspace.otherActions": "转交或婉拒",
  "loopPage.members.title": "想找谁一起推进？",
  "loopPage.members.hint": "点一位同事，直接向对方发起事项。",
  "loopPage.members.find": "找同事",
  "loopPage.members.search": "搜索姓名或 @用户名",
  "loopPage.members.ask": "向 {name} 发起事项",
  "loopPage.members.noMatch": "没有找到这位同事。",
  "loopPage.members.everyone": "问问团队所有人",
  "loopPage.members.empty": "协作需要一位同事。邀请伙伴加入，或请管理员邀请他们。",
  "loopPage.guide.label": "协作事项使用引导",
  "loopPage.guide.lead": "一个问题、一次审阅、一件要交接的工作，都值得有个明确的回音。从旁边选一位同事，或用下面的示例开始。",
  "loopPage.guide.try": "想先推进哪件事？",
  "loopPage.guide.unsent": "示例只会填入可编辑的表单。选好接收人、确认内容并点击发送后，对方才会收到。",
  "loopPage.guide.steps.ask.title": "说清楚，找对人",
  "loopPage.guide.steps.ask.body": "选一位同事，说明你想得到什么答复或结果。",
  "loopPage.guide.steps.work.title": "一起把事往前推",
  "loopPage.guide.steps.work.body": "对方可以在 DSH 里和智能体一起处理，确认后再回复。",
  "loopPage.guide.steps.close.title": "留下明确的结果",
  "loopPage.guide.steps.close.body": "收到回复后继续追问，或写下结论、确认完成。",
  "loopPage.guide.examples.ask.title": "问清楚一个问题",
  "loopPage.guide.examples.ask.hint": "先把不确定的地方弄明白。",
  "loopPage.guide.examples.ask.body": "想请你帮忙确认一个问题。\n\n我想了解的是：\n目前已经知道的情况：",
  "loopPage.guide.examples.do.title": "请同事搭把手",
  "loopPage.guide.examples.do.hint": "说清楚要什么结果，而不只是派一项任务。",
  "loopPage.guide.examples.do.body": "想请你帮忙推进这件事。\n\n需要做什么：\n希望得到的结果：",
  "loopPage.guide.examples.review.title": "请人帮忙看一眼",
  "loopPage.guide.examples.review.hint": "方案或成果，听听另一种看法。",
  "loopPage.guide.examples.review.body": "想请你看一下，给些反馈。\n\n需要审阅的内容：\n希望重点关注：",
  "loopPage.guide.examples.handoff.title": "交接一件进行中的事",
  "loopPage.guide.examples.handoff.hint": "交代当前进展，以及下一步要做什么。",
  "loopPage.guide.examples.handoff.body": "想请你接手这件事。\n\n目前进行到哪一步：\n接下来需要做什么：\n相关背景：",
  "loopPage.title": "协作事项",
  "loopPage.description": "需要回音的事项。每一步都由人来做：在自己的 DSH 里和自己的智能体一起处理，确认后再回复。",
  "loopPage.new": "新建事项",
  "loopPage.back": "全部事项",
  "loopPage.box.waiting": "待我处理",
  "loopPage.box.mine": "我发起的",
  "loopPage.box.done": "已完成",
  "loopPage.empty.waiting": "目前没有需要你处理的事项。",
  "loopPage.empty.mine": "你没有进行中的事项。",
  "loopPage.empty.done": "还没有已完成的事项。",
  "loopPage.line": "{owner} 发起的{kind}",
  "loopPage.progress": "已回复 {replied}/{total}",
  "loopPage.kind.ask": "提问",
  "loopPage.kind.do": "任务",
  "loopPage.kind.review": "审阅",
  "loopPage.kind.handoff": "交接",
  "loopPage.state.pending": "待处理",
  "loopPage.state.in_progress": "处理中",
  "loopPage.state.awaiting": "待确认",
  "loopPage.state.done": "已完成",
  "loopPage.state.declined": "已拒绝",
  "loopPage.role.owner": "发起人",
  "loopPage.role.responder": "接收人",
  "loopPage.role.watcher": "关注",
  "loopPage.event.opened": "发起了事项",
  "loopPage.event.claimed": "开始处理",
  "loopPage.event.replied": "回复了",
  "loopPage.event.followed_up": "追问了",
  "loopPage.event.forwarded": "转交给了 {to}",
  "loopPage.event.declined": "拒绝了",
  "loopPage.event.completed": "确认完成",
  "loopPage.drafted": "由其智能体起草",
  "loopPage.kindLabel": "类型",
  "loopPage.toLabel": "发给",
  "loopPage.everyone": "@所有人（{count}）",
  "loopPage.titleLabel": "标题",
  "loopPage.bodyLabel": "需要什么",
  "loopPage.bodyPlaceholder.ask": "问题是什么，你已经知道什么",
  "loopPage.bodyPlaceholder.do": "要做什么，做到什么程度算完成",
  "loopPage.bodyPlaceholder.review": "要看什么，什么时候之前",
  "loopPage.bodyPlaceholder.handoff": "要接手什么，目前进展到哪一步",
  "loopPage.beside": "从这个{type}发起，事项里会附上它的链接。",
  "loopPage.subject.document": "文档",
  "loopPage.subject.artifact": "共享页面",
  "loopPage.send": "发送",
  "loopPage.opened": "事项已发出",
  "loopPage.people": "参与人",
  "loopPage.unreadable": "{people} 无法查看事项里链接的{type}。事项不会授予权限：请把它共享给对方，或在事项里写清所需内容。",
  "loopPage.handle": "我来处理",
  "loopPage.handleHint": "在你的电脑上新建会话，事项内容已填入输入框，不会自动发送。智能体会先读它链接的内容，再在这里为你起草回复。",
  "loopPage.pickComputer": "选择电脑",
  "loopPage.offline": "{name}（离线）",
  "loopPage.noComputer": "先连接你的 DSH，才能在其中处理",
  "loopPage.replyPlaceholder": "确认智能体的结果之后，在这里写回复",
  "loopPage.reply": "回复",
  "loopPage.replied": "已回复",
  "loopPage.decline": "拒绝",
  "loopPage.declined": "已拒绝",
  "loopPage.declineHint": "拒绝时请在上面的输入框写明原因。",
  "loopPage.forwardTo": "转交给",
  "loopPage.forward": "转交",
  "loopPage.forwarded": "已转交",
  "loopPage.followUpPlaceholder": "再问一次，或者要更多信息",
  "loopPage.followUp": "追问",
  "loopPage.followedUp": "已追问",
  "loopPage.bring": "带回会话",
  "loopPage.complete": "确认完成",
  "loopPage.completed": "已完成",
  "loopPage.prompt.handle": "Teamwork 协作事项 {id}——{owner} 发来的{kind}：{title}\n\n{body}\n\n请和我一起处理这件事：先读它链接的文档和页面，告诉我你发现了什么。等我要求时，用 teamwork_loop（reply，loopId {id}）起草回复；草稿会等我修改后再发送。",
  "loopPage.prompt.reply": "{who} 的回复：\n{body}",
  "loopPage.prompt.bring": "我发起的事项「{title}」收到了回复。\n\n我当时的问题：\n{body}",
  "loopPage.openLink": "打开",
  "loopPage.readReplies": "查看回复",
  "loopPage.more": "更多",
  "loopPage.aiLabel": "AI 摘要",
  "loopPage.conclusionLabel": "结论",
  "loopPage.conclusionPlaceholder": "最后定下了什么，会告诉事项里的所有人（可不填）",
  "loopPage.completeWith": "按此结论确认完成",
  "loopPage.followUpSend": "发送追问",
  "loopPage.cancel": "取消",
  "loopPage.snoozed": "已稍后提醒",
  "loopPage.due": "{when}截止",
  "loopPage.overdue": "已逾期（{when}）",
  "loopPage.dueLabel": "截止时间（可不填）",
  "loopPage.sendAnyway": "仍然发送",
  "loopPage.tier.drafts": "待发送的草稿（{count}）",
  "loopPage.tier.soon": "快到期",
  "loopPage.tier.rest": "需要你",
  "loopPage.tier.later": "稍后（{count}）",
  "loopPage.snooze.heading": "稍后提醒",
  "loopPage.snooze.hour": "一小时后",
  "loopPage.snooze.tomorrow": "明天上午",
  "loopPage.snooze.monday": "下周一上午",
  "loopPage.snooze.wake": "现在放回列表",
  "loopPage.draft.title": "事项草稿",
  "loopPage.draft.replyTo": "回复：{title}",
  "loopPage.draft.byAgent": "智能体起草",
  "loopPage.draft.byYou": "你的草稿",
  "loopPage.draft.warn": "有人无法查看它链接的内容",
  "loopPage.draft.hint": "你点发送之前，什么都不会发出。",
  "loopPage.draft.agentHint": "这是你的智能体起草的。确认并点发送之前，什么都不会发出。",
  "loopPage.draft.openLoop": "打开事项",
  "loopPage.draft.edit": "修改草稿",
  "loopPage.draft.discard": "丢弃",
  "loopPage.draft.discarded": "草稿已丢弃",
  "loopPage.draft.gone": "这份草稿已经发送或丢弃了。",
  "loopPage.draft.inReply": "这是智能体起草的回复，改好后发送。",
  "loopPage.solo.description": "向同事发起一件事，一起推进，直到留下清晰的结果。",
  "loopPage.solo.title": "和同事，把事情推进到有结果",
  "loopPage.solo.lead": "提问、请人帮忙、审阅或交接，都可以在这里展开。请求、回复和结论放在一起，同事也能带着自己的 Agent 一起协作；发送与完成始终由人确认。",
  "loopPage.solo.start": "先邀请一位一起协作的同事",
  "loopPage.solo.invite": "团队目前只有你一个人。直接在这里邀请同事，加入后就可以向对方发起协作事项。",
  "common.retry": "重试",
  "common.cancel": "取消",
  "common.admin": "管理员",
  "common.member": "成员",
  "common.officialService": "官方服务",
  "error.offline": "无法连接 DSH 服务。",
  "error.notLoaded": "DSH 还没有加载 Teamwork 插件的服务端，请重启 DSH。",
  "error.status": "请求失败（HTTP {status}）。",
  "load.pending": "正在加载…",
  "load.failed": "无法读取团队状态",
  "load.staleLine": "状态没有刷新。{reason}",
  "sync.failedTitle": "同步失败，正在使用上次同步的配置",
  "sync.failedBody": "这里的预设和插件可能不是最新的。请稍后重试，或检查网络连接。",
  "sync.done": "团队配置已同步",
  "sync.never": "尚未同步",
  "sync.justNow": "刚刚同步",
  "sync.minutes": "{minutes} 分钟前同步",
  "sync.at": "{time} 同步",
  "sync.running": "正在同步…",
  "sync.failed": "同步失败",
  "sync.refresh": "刷新",
  "team.gone": "之前浏览的团队已不可用。",
  "page.home": "首页",
  "page.usage": "我的用量",
  "nav.label": "Teamwork 导航",
  "nav.spaces": "{count} 个空间",
  "nav.teamCount": "{count} 个团队",
  "nav.memberCount": "{count} 人",
  "nav.memberCountOne": "1 人",
  "settings.inWindow": "Teamwork 的账号和设备设置在 DSH 的设置窗口里。",
  "settings.inWindowOpen": "打开 DSH 设置：",
  "settings.inWindowPick": "在左侧选择「Teamwork」。",
  "settings.devicesWaiting": "有 {count} 台设备在「设备」里等你批准。",
  "knowledge.searchOpen": "搜索",
  "knowledge.local": "本机副本",
  "knowledge.recovered": "原知识文件已保存在这里",
  "knowledge.ackRecovery": "不再提示",
  "knowledge.syncSpace": "同步「{space}」到本机",
  "nav.teams": "我的团队",
  "nav.chooseTeam": "选择团队",
  "nav.collapse": "收起侧栏",
  "nav.waiting": "有待你处理的事项",
  "nav.loopsWaiting": "{count} 项待回复或关闭",
  "nav.review": "{count} 项待审批",
  "nav.updates": "{count} 条知识库新动态",
  "nav.shared": "{count} 项新分享给你的作品",
  "artifacts.newShare": "新分享",
  "kb.newMentions": "全部空间中有 {count} 条新提及",
  "kb.newEdits": "你的空间中有 {count} 条新的 Agent 修改",
  "kb.newUpdate": "知识文档有新动态",
  "nav.waitingElsewhere": "其他团队有待你处理的事项",
  "nav.expand": "展开侧栏",
  "settings.title": "Teamwork 设置",
  "settings.sections": "设置分组",
  "settings.account": "账号与服务器",
  "settings.teams": "团队",
  "settings.devices": "设备与远程访问",
  "resources.lead.presets": "团队里的全部预设（包括你上传的）并标出这台 DSH 已安装的，以及你自己的预设和是否已上传。除了团队助手，都需要你手动安装。",
  "resources.lead.plugins": "团队里的全部插件（包括你上传的），以及这台 DSH 上的全部插件和是否已上传。运行插件代码前 DSH 都会请你确认。",
  "resources.lead.skills": "团队里的全部技能（包括你上传的）并标出这台 DSH 已安装的，以及这台电脑上的技能和是否已上传。",
  "resources.lead.connectors": "其他服务的工具，由 Teamwork 服务用你自己的账号运行，只出现在使用本团队预设的会话里；以及这台 DSH 自己设置里的 MCP 服务器。",
  "home.teamSettings": "本机团队设置",
  "settings.loading": "正在加载 Teamwork 设置",
  "home.remoteAccess": "远程访问",
  "home.mobileTitle": "手机上的 DSH Teamwork",
  "home.mobileBody": "安装 App 并登录同一账号，配对这台电脑后即可继续会话。",
  "access.hint": "关闭团队后，网页和手机也无法访问它在这台 DSH 上的团队工作区。你不会退出团队。",
  "access.enabled": "在这台 DSH 使用{team}",
  "access.moved": "在原位置找不到团队目录：",
  "access.relink": "使用这个位置",
  "access.registerMoved": "请在本机把移动后的目录打开为工作区，再重新打开此设置。",
  "access.scope": "网页和手机可访问的工作区",
  "access.remoteHint": "此设置对当前账号在这台 DSH 上的所有团队生效。已关闭团队的工作区不会开放。",
  "access.team": "仅已启用团队的工作区",
  "access.selected": "已启用团队的工作区及指定工作区",
  "access.all": "全部可访问工作区",
  "access.save": "保存工作区范围",
  "access.saved": "访问设置已保存",
  "access.empty": "没有其他可开放的工作区。",
  "access.failed": "未能读取访问设置。",
  "sidebar.title": "自定义导航栏",
  "sidebar.description": "选择适合你的入口样式，让团队空间更容易识别。",
  "sidebar.singleDescription": "一个入口，自由切换所有团队",
  "sidebar.teamsDescription": "独立入口，直达对应团队空间",
  "sidebar.upload": "上传 Logo",
  "sidebar.replaceLogo": "更换 Logo",
  "sidebar.dropHint": "点击选择，或将图片拖到这里",
  "sidebar.reading": "正在读取图片…",
  "sidebar.preview": "导航效果预览",
  "sidebar.previewHint": "仅展示预览，尚未应用到导航栏。",
  "sidebar.automatic": "跟随团队，自动呈现",
  "sidebar.namePlaceholder": "为你的团队空间起个名字",
  "sidebar.applyHint": "保存在这台 DSH 上，保存后刷新页面生效。",
  "sidebar.mode": "导航入口",
  "sidebar.single": "统一显示一个导航入口",
  "sidebar.singleDetailHint": "在右侧设置入口名称和 Logo，左侧实时预览效果。",
  "sidebar.teamsDetailHint": "左侧预览团队入口，右侧查看自动呈现规则。",
  "sidebar.teams": "每个团队显示一个入口",
  "sidebar.name": "入口名称",
  "sidebar.short": "Teamwork",
  "sidebar.full": "Teamwork团队协作空间",
  "sidebar.custom": "自定义名称",
  "sidebar.logo": "自定义 Logo",
  "sidebar.imageHint": "支持 PNG、JPEG、WebP，最大 500 KB。不上传则使用 Teamwork Logo。",
  "sidebar.imageError": "请选择不超过 500 KB 的 PNG、JPEG 或 WebP 图片。",
  "sidebar.resetLogo": "恢复 Teamwork Logo",
  "sidebar.teamsHint": "每个入口使用团队的 Logo 和名称，点击进入对应团队。没有团队时仍显示 Teamwork 入口。",
  "sidebar.save": "保存",
  "sidebar.saved": "已保存，刷新页面后生效。",
  "sidebar.reload": "刷新页面",
  "sidebar.saveError": "无法保存侧边栏设置，请重试。",
  "home.collaboration": "协作事项",
  "home.work.note": "继续推进事项，或和团队助理开始新工作",
  "home.work.askAssistant": "找团队助理",
  "home.work.quick.title": "暂无进行中的事项，从这里开始工作",
  "home.work.quick.hint": "和团队助理一起了解情况、梳理重点，找到下一步。",
  "home.work.quick.noAssistant": "团队尚未配置团队助理，请联系管理员启用。",
  "home.work.quick.connect": "连接并配对你的 DSH 后，即可使用这些快捷入口。",
  "home.work.quick.connectAction": "打开我的 DSH",
  "home.work.quick.failed": "暂时无法准备助理会话，请重试。",
  "home.work.quick.progress.title": "了解团队近况",
  "home.work.quick.progress.description": "看看最近的进展、决定和阻塞。",
  "home.work.quick.progress.prompt": "请读取团队近期的协作事项、我有权阅读的知识文档和共享页面，概括最近的进展、决定和阻塞，并附上来源链接。无法核实的内容请明确说明，不要猜测。不要发送消息或修改记录。",
  "home.work.quick.pending.title": "梳理我的待办",
  "home.work.quick.pending.description": "检查请求、草稿和需要跟进的工作。",
  "home.work.quick.pending.prompt": "请查看我发起的进行中事项、待我处理的请求和私有草稿，附上来源链接，建议最值得先做的三步，并说明哪些可以稍后处理。不要发送回复或修改记录。",
  "home.work.quick.today.title": "规划今天工作",
  "home.work.quick.today.description": "挑出今天最值得推进的三件事。",
  "home.work.quick.today.prompt": "请结合我的进行中事项和我有权阅读的团队资料，帮我规划今天的工作，建议切实可行的三个重点，说明依赖关系，不清楚的地方先问我。未经我确认，不要修改任何记录。",
  "home.work.title": "事项",
  "home.work.category": "分类",
  "home.work.status": "状态",
  "home.work.updated": "更新时间",
  "home.work.mine": "我的事项",
  "home.work.waiting": "待完成事项",
  "home.collaborationFailed": "无法加载协作事项。",
  "home.start": "开始工作",
  "home.title": "{team} - 团队协作空间",
  "home.description": "从这里开始今天的工作。",
  "home.startBody": "在团队的默认工作区用团队预设新建会话；模型沿用会话自己的选择。",
  "home.noPresets": "这台 DSH 上还没有这个团队的预设。",
  "home.manage": "管理预设和插件",
  "home.openKnowledge": "打开知识文档",
  "home.allArtifacts": "全部页面",
  "home.knowledgeEmpty": "还没有文档修改。",
  "home.artifactCounts": "我的 {mine} · 共享给我 {shared}",
  "home.updates": "团队最近更新",
  "home.models": "模型服务",
  "home.modelsEmpty": "团队还没有模型。",
  "home.modelContext": "上下文 {count}",
  "home.modelText": "文本",
  "home.modelVision": "视觉",
  "home.modelReasoning": "推理",
  "home.updatesEmpty": "还没有预置、插件或模型。",
  "home.updatesFailed": "无法读取团队最近更新。",
  "home.kind.preset": "预置",
  "home.kind.plugin": "插件",
  "home.kind.skill": "技能",
  "home.kind.model": "模型",
  "knowledge.title": "知识文档",
  "knowledge.lead": "收集团队共同维护的文档，供成员和 Agent 阅读、检索。",
  "knowledge.summary": "本机 {spaces} 个空间 · {documents} 篇",
  "knowledge.scope": "用本团队预设的会话只读本团队的文档。",
  "knowledge.none": "这个团队还没有你能读的知识文档。",
  "knowledge.noneSynced": "这个团队没有空间同步到这台电脑。",
  "knowledge.failedTitle": "知识文档同步失败",
  "knowledge.failedBody": "agent 读到的是 {time} 同步的副本，部分文档可能不是最新。",
  "knowledge.failedNever": "agent 还没有可读的副本。",
  "knowledge.choose": "选择同步的空间",
  "knowledge.search": "搜索团队知识文档",
  "knowledge.searchFailed": "无法搜索这台电脑上的副本。",
  "knowledge.noHits": "没有匹配的文档。",
  "knowledge.hits": "{count} 个结果",
  "knowledge.use": "在新会话中使用",
  "knowledge.copy": "复制引用",
  "knowledge.copied": "已复制引用",
  "knowledge.copyUnavailable": "此页面无法使用剪贴板。引用为 {citation}",
  "knowledge.open": "打开",
  "knowledge.askPrompt": "参考团队知识文档《{title}》（{citation}）：",
  "knowledge.console": "在控制台打开",
  "knowledge.spacesTitle": "知识副本",
  "knowledge.spacesBody": "同步到这台电脑、供 agent 检索的空间。未勾选的空间不下载；新空间默认同步。",
  "knowledge.spaceDocs": "{count} 篇",
  "knowledge.spaceOff": "{count} 篇 · 未同步",
  "knowledge.spaceOn": "已开始同步「{space}」",
  "knowledge.spaceOffDone": "已停止同步「{space}」，本机副本在下次同步时删除",
  "knowledge.spacesUnknown": "下次同步后会列出空间。",
  "knowledge.pathPending": "下次同步后显示路径",
  "knowledge.copyPath": "复制「{space}」的副本路径",
  "knowledge.pathCopied": "已复制知识副本路径",
  "knowledge.pathCopyUnavailable": "无法使用剪贴板。知识副本路径为 {path}",
  "knowledge.online": "未同步",
  "knowledge.onlineHint": "在服务器上、本机未同步的空间里找到：请在控制台打开。",
  "inbox.title": "与你相关",
  "inbox.reload": "重新加载",
  "inbox.failed": "无法从服务器读取团队知识。",
  "inbox.empty": "暂无新动态：没有提及、待审的提议或他人的近期修改。",
  "inbox.someone": "一位成员",
  "inbox.mentioned": "提及了你 · {when}",
  "inbox.proposed": "你的提议 · {when}",
  "inbox.changed": "{who} 保存了 v{version} · {when}",
  "inbox.changedByAgent": "{who} 的智能体保存了 v{version} · {when}",
  "inbox.state.pending": "待审核",
  "inbox.toReview": "待你审核",
  "inbox.review": "{who} 提交了修改建议 · {when}",
  "inbox.reviewAgent": "{who} 的智能体提交了修改建议 · {when}",
  "inbox.decide": "去审核",
  "inbox.state.accepted": "已采纳",
  "inbox.state.declined": "已拒绝",
  "inbox.state.withdrawn": "已撤回",
  "inbox.stale": "已过时",
  "inbox.staleHint": "提议之后文档又有修改，需要编辑者手动合并。",
  "artifacts.title": "共享页面",
  "artifacts.lists": "查看哪些产物",
  "artifacts.mine": "我的",
  "artifacts.shared": "共享给我的",
  "artifacts.failed": "无法列出团队的产物。",
  "artifacts.none": "还没有产物。智能体可用 teamwork_artifact 发布。",
  "artifacts.noneShared": "还没有共享给你的产物。",
  "artifacts.noneAll": "本团队还没有页面。",
  "artifacts.updated": "v{version} · {when}",
  "artifacts.updatedBy": "{who} · v{version} · {when}",
  "artifacts.viaTeam": "全队",
  "artifacts.viaYou": "共享给你",
  "artifacts.more": "显示更多",
  "artifacts.lead": "团队的智能体做出来、给人看的成果。想改哪一页，回到它的会话里说一句。",
  "artifacts.filter": "按标题筛选",
  "artifacts.noMatch": "这里没有标题包含它的页面。",
  "resource.archive": "归档",
  "resource.undo": "撤销",
  "resource.destination": "选择恢复位置",
  "resource.teamAccess": "团队成员可见",
  "resource.memberAccess": "仅对有空间访问权限的成员可见",
  "resource.search": "搜索归档内容",
  "resource.archiveEmpty": "暂无归档内容。",
  "artifacts.deletedTab": "已归档",
  "artifacts.loading": "加载中…",
  "artifacts.loadFailed": "加载失败。",
  "artifacts.unavailable": "你无法查看这个页面：它是私有的、已被删除，或你已离开它所在的团队。",
  "artifacts.versionN": "版本 {n}",
  "artifacts.latest": "版本 {n}（最新）",
  "artifacts.versions": "版本",
  "artifacts.rename": "重命名",
  "artifacts.renameTitle": "重命名 {title}",
  "artifacts.share": "共享",
  "artifacts.restrict": "限制",
  "artifacts.copyLink": "复制链接",
  "artifacts.copied": "链接已复制",
  "artifacts.openTab": "在新标签页打开",
  "artifacts.openSessionLink": "打开做出它的会话",
  "artifacts.hideRail": "收起来历",
  "artifacts.showRail": "显示来历",
  "artifacts.layout.label": "显示方式",
  "artifacts.layout.list": "列表",
  "artifacts.layout.grid": "网格",
  "artifacts.first.title": "这里会放你的智能体做出来的页面",
  "artifacts.first.how": "页面不在这里新建。在会话里让智能体做一份报告、一个看板或一张图解并发布，它就会出现在这里；在你分享之前，只有你能看到。",
  "artifacts.first.step": "第 {n} 步",
  "artifacts.first.steps.ask": "在会话里说一句",
  "artifacts.first.steps.publish": "智能体发布页面",
  "artifacts.first.steps.share": "在这里看，分享给同事",
  "artifacts.first.try": "试试这几句",
  "artifacts.first.copy": "复制提示词",
  "artifacts.first.newSession": "新建会话",
  "artifacts.first.sampleTitle": "页面长什么样",
  "artifacts.first.sampleBadge": "示例",
  "artifacts.first.sampleOpen": "打开示例",
  "artifacts.first.sampleNote": "这只是示例，你有了自己的页面就不再显示。它不会被保存，也不会被智能体读到。",
  "artifacts.first.prompts.weekly": "把这周的 git 提交整理成一页周报，发布成共享页面",
  "artifacts.first.prompts.dashboard": "把 data/orders.csv 画成一个销售看板，发布出来",
  "artifacts.first.prompts.diagram": "用一张图讲清楚我们服务的请求链路，发布出来给团队看",
  "artifacts.first.sample.title": "增长周报",
  "artifacts.first.sample.subtitle": "第 47 周 · 按渠道的新增团队",
  "artifacts.first.sample.newTeams": "新增团队",
  "artifacts.first.sample.retention": "七日留存",
  "artifacts.first.sample.conversion": "转化率",
  "artifacts.first.sample.vsLast": "较上周增长",
  "artifacts.first.sample.highlights": "本周要点",
  "artifacts.first.sample.note1": "社区带来的新增团队最多，仍是最大的获客渠道。",
  "artifacts.first.sample.note2": "新的上手清单上线后，搜索渠道的转化率有所提高。",
  "artifacts.first.sample.note3": "团队模板帮助推荐渠道获得了更好的留存。",
  "artifacts.first.sample.source": "示例数据 · 仅在本机生成，用于这份引导",
  "artifacts.provenance": "来历",
  "artifacts.madeBy": "{name}的智能体",
  "artifacts.onComputer": "在 {computer} 上",
  "artifacts.whatChanged": "这一版改了什么",
  "artifacts.compare": "并排对比",
  "artifacts.stopCompare": "退出对比",
  "artifacts.compareLeft": "左侧版本",
  "artifacts.compareRight": "右侧版本",
  "artifacts.restore": "恢复版本 {n}",
  "artifacts.readersTitle": "谁能看",
  "artifacts.owner": "所有者：{name}",
  "artifacts.readers": "可读：{names}",
  "artifacts.readersNote": "能看的人也能让自己的智能体基于它出新版本。页面从不对团队之外开放。",
  "artifacts.sharing.private": "私有",
  "artifacts.sharing.members": "部分成员",
  "artifacts.sharing.team": "全队",
  "artifacts.actionFailed": "操作没有成功，请重试。",
  "artifacts.activity.title": "动态",
  "artifacts.activity.renamed": "由“{before}”改名",
  "artifacts.activity.sharing": "共享变更：{before} → {after}",
  "artifacts.activity.deleted": "已归档",
  "artifacts.activity.restored": "从归档恢复",
  "artifacts.activity.other": "有改动（{action}）",
  "artifacts.deleted.note": "已归档的页面可随时恢复。",
  "artifacts.deleted.none": "暂无已归档的页面。",
  "artifacts.deleted.by": "{name} 于{when}归档",
  "artifacts.deleted.owner": "所有者 {name}",
  "artifacts.deleted.restore": "恢复",
  "artifacts.deleted.restored": "已恢复 {title}",
  "artifacts.deleted.purge": "永久删除",
  "artifacts.deleted.purgeTitle": "彻底删除“{title}”？",
  "artifacts.deleted.purgeConfirm": "它的所有版本会一起删除，此操作无法撤销。",
  "artifacts.deleted.purged": "已彻底删除 {title}",
  "artifacts.share.title": "共享“{title}”",
  "artifacts.share.restrictTitle": "限制“{title}”",
  "artifacts.share.note": "页面只在团队内共享，团队以外的人无法打开。",
  "artifacts.share.restrictNote": "作为团队管理员，你只能收紧这个页面的读者范围，不能放宽。",
  "artifacts.share.privateLabel": "仅自己",
  "artifacts.share.privateNote": "只有所有者和团队管理员能打开。",
  "artifacts.share.membersLabel": "指定成员",
  "artifacts.share.membersNote": "你选择的成员可以打开，并能加新版本。",
  "artifacts.share.teamLabel": "全队开放",
  "artifacts.share.teamNote": "本团队所有成员可以打开，并能加新版本。",
  "artifacts.share.find": "查找成员",
  "artifacts.share.add": "添加 {name}",
  "artifacts.share.remove": "移除 {name}",
  "artifacts.share.save": "保存",
  "artifacts.share.failed": "保存失败，请重试。",
  "artifacts.share.widened": "管理员只能收紧页面的读者范围。",
  "artifacts.share.notInTeam": "你选择的成员已不在团队中。",
  "artifacts.share.pickSomeone": "请至少选择一位成员。",
  "artifacts.noView": "此 DSH 无法在这里显示这个页面。",
  "time.justNow": "刚刚",
  "time.minutes": "{count} 分钟前",
  "time.hours": "{count} 小时前",
  "time.days": "{count} 天前",
  "syncCard.title": "同步",
  "syncCard.body": "团队配置和知识副本一起刷新；同步失败时保留上次结果。",
  "syncCard.auto": "自动同步",
  "syncCard.manual": "自动同步已关闭",
  "syncCard.last": "{when} · {teams} 个团队 · 知识副本 {documents} 篇",
  "teams.show": "在工作台查看",
  "teams.showing": "工作台正在查看",
  "session.title": "当前会话",
  "session.none": "打开一个会话后在这里查看。",
  "session.noPreset": "未使用团队预设",
  "session.newer": "团队已有新版本 v{version}，新会话生效。",
  "session.ready": "必需工具 {ready}/{total} 就绪",
  "session.toolsMissing": "缺少工具：{tools}",
  "session.pluginsNotReady": "插件未就绪：{plugins}",
  "session.knowledgeTeam": "只读 {team} 的知识",
  "session.knowledgeAll": "可读全部团队的知识",
  "session.knowledgeNone": "这台电脑上没有知识副本",
  "session.teamModel": "团队模型",
  "session.counts": "本会话发布产物 {artifacts} 个 · 知识修改 {proposals} 个",
  "noTeam.title": "账号已连接，接下来加入团队",
  "noTeam.body": "在网页中接受邀请或创建团队，完成后回来刷新。",
  "noTeam.open": "加入或创建团队",
  "noTeam.refresh": "我已加入，刷新团队",
  "noTeam.refreshed": "团队列表已刷新",
  "choose.title": "先从哪个团队开始？",
  "choose.body": "这里只决定浏览哪个团队的预设和插件，随时可以在页面顶部切换。",
  "choose.pick": "选择团队",
  "teams.title": "我的团队",
  "teams.body": "切换浏览范围不会改变已有会话或设备配对。",
  "teams.browse": "打开工作台",
  "teams.manage": "管理团队",
  "teams.view": "查看团队",
  "teams.settings": "设置",
  "team.workspaceTitle": "团队工作区",
  "team.usageTitle": "近 30 天",
  "team.usageScope": "仅统计你在当前团队的用量",
  "team.currentQuota": "当前可用额度，不随历史时间范围变化。",
  "team.periodUsage": "本期用量",
  "team.periodLabel": "时间范围",
  "team.periodDays": "近 {count} 天",
  "team.now": "现在",
  "team.byComputer": "按 DSH",
  "team.computerHint": "仅统计经团队服务的用量；未记录 DSH 来源的历史用量单独列出。",
  "team.computersUnavailable": "当前服务器尚不支持按 DSH 统计。",
  "team.unknownComputer": "未记录 DSH",
  "team.unnamedComputer": "未命名 DSH",
  "team.computerTokens": "输入 {input} · 输出 {output} Token",
  "team.sharePoints": "横条表示积分占比。",
  "team.shareCalls": "积分总额为 0 时，横条表示调用次数占比。",
  "team.trendMetric": "图表指标",
  "team.trendHint": "悬停、聚焦或点按日期查看当天用量。",
  "team.zeroPoints": "本期已有用量，积分为 0；可切换到调用次数查看分布。",
  "team.zeroCalls": "本期没有模型调用，计量服务仍可能产生积分消耗。",
  "team.usageLoading": "正在读取…",
  "team.usageUnavailable": "暂时读取不到，请稍后再试。",
  "team.points": "积分",
  "team.calls": "调用",
  "team.callsNote": "模型调用次数",
  "team.unpriced": "{count} 次尚无积分",
  "team.pointsNote": "模型调用及其他计量用量",
  "team.input": "输入 Token",
  "team.inputNote": "其中缓存命中 {cached}",
  "team.output": "输出 Token",
  "team.outputNote": "其中推理 {reasoning}",
  "team.daily": "每日用量",
  "team.dayDetail": "{day} · {count} 次调用",
  "team.peak": "单日最高 {points} 积分",
  "team.noUsage": "这段时间没有用量。",
  "team.byModel": "按模型与服务",
  "team.pointsCount": "{points} 积分",
  "team.callsCount": "{count} 次",
  "team.usageDetail": "在 Web 控制台打开",
  "team.budgetTitle": "当前额度",
  "team.budgetReset": "{time} 重置",
  "team.nearLimit": "{who}{period}预算已用 {threshold}%",
  "team.scope.team": "团队",
  "team.scope.member": "你的",
  "team.scope.provider": "某个服务商的",
  "team.period.day": "今日",
  "team.period.month": "本月",
  "teams.workspaceChange": "更改目录",
  "teams.directoryUse": "使用此目录",
  "teams.directoryPath": "目录路径",
  "teams.directoryUp": "上一级",
  "teams.directoryEmpty": "没有可显示的子目录",
  "teams.directoryHidden": "显示隐藏目录",
  "teams.workspaceSaved": "已更改团队工作区",
  "teams.workspaceHint": "为这个团队新建会话时，优先使用此目录。手机和网页控制台只能使用已获授权的目录。",
  "teams.workspaceUnset": "未设置本地工作区",
  "teams.workspaceCopy": "复制工作区路径",
  "teams.workspaceCopied": "已复制工作区路径",
  "teams.workspaceCopyUnavailable": "此页面无法使用剪贴板。工作区路径为 {path}",
  "tabs.presets": "DSH 预设",
  "tabs.models": "模型",
  "tabs.plugins": "DSH 插件",
  "tabs.skills": "Skill 技能",
  "search.label": "搜索本页",
  "search.placeholder": "搜索名称或用途",
  "empty.noMatch": "没有匹配的资源",
  "assistant.body": "在会话里问它团队的预设、模型和插件，你的用量和预算；它也能把你的预设或插件分享给团队。管理员还可以通过它管理团队，每一项改动都需要你批准。",
  "assistant.examples": "可以这样问",
  "assistant.ask": "问问助理",
  "preset.notReady": "未就绪",
  "preset.details": "详情",
  "preset.newSession": "开启会话",
  "preset.toolsMissing": "缺少必需工具 {tools}，请在 DSH 插件管理器中安装或启用。",
  "tabs.connectors": "MCP 连接器",
  "more.team": "团队",
  "more.users": "{count} 人在用",
  "more.recommended": "团队推荐 · v{version}",
  "more.pinned": "固定在 v{version}",
  "more.follow": "跟随最新版本",
  "more.following": "这台 DSH 现在跟随最新版本。",
  "more.pin": "停留在 v{version}",
  "more.updating": "v{from}，正在更新到 v{to}",
  "more.pinHint": "这台 DSH 保持这个版本；有新版本时，等你选择跟随最新再更新。",
  "more.pinnedHere": "这台 DSH 将停留在 v{version}，直到你选择跟随最新版本。",
  "more.install": "安装到这台",
  "more.installed": "已安装到这台 DSH。",
  "more.failed": "无法读取团队的其他预设和插件。",
  "here.removed": "已从这台 DSH 移除。",
  "preset.tools": "工具",
  "preset.noTools": "无要求",
  "preset.required": "必需",
  "preset.optional": "可选",
  "preset.version": "版本",
  "preset.versionValue": "v{version}，管理员发布新版本后下次同步生效",
  "preset.toolsNote": "工具按当前会话检查；切换会话后和每次请求前都会重新检查。",
  "tool.available": "可用",
  "tool.conditional": "执行时检查",
  "tool.missing": "缺失",
  "tool.unknown": "待检查",
  "list.separator": "、",
  "model.body": "由团队服务器代为调用，provider 密钥留在服务器上。用它开启一个会话，其他会话和本地默认模型都不受影响。",
  "model.context": "上下文窗口 {tokens} tokens",
  "model.maxOutput": "最大输出 {tokens} tokens",
  "model.ioImage": "输入：文本和图像。输出：文本。",
  "model.ioText": "输入：文本。输出：文本。",
  "model.ioUnknown": "输入：文本。输出：文本。图像输入未配置。",
  "model.noWorkspace": "先在 DSH 添加一个工作区，再开启会话。",
  "model.noContextWindow": "团队模型「{name}」没有配置上下文窗口（contextWindow），暂时不能使用。请团队管理员在控制台补充后重新同步。",
  "model.offline": "团队模型「{name}」已被托管方下线，暂时不能使用。请改用其他模型。",
  "plugin.ready": "已启用",
  "plugin.missing": "未安装",
  "plugin.disabled": "已安装未启用",
  "plugin.versionMismatch": "本地版本不符",
  "plugin.failed": "加载失败",
  "plugin.pending": "等待加载",
  "plugin.unknown": "无法确认",
  "plugin.confirmTitle": "安装并启用 {spec}？",
  "plugin.confirmBody": "这会在你的电脑上运行该插件的代码，版本由团队固定。",
  "plugin.confirm": "安装并启用",
  "catalog.plugins.title": "团队插件",
  "catalog.plugins.hint": "团队里的全部插件（包括你上传的），推荐的排在前面，并标出这台 DSH 已安装的。安装只作用于这台 DSH，运行插件代码前会请你确认。",
  "catalog.plugins.empty": "团队里还没有人上传插件。",
  "catalog.presets.title": "团队预设",
  "catalog.presets.hint": "团队里的全部预设（包括你上传的），推荐的排在前面，并标出这台 DSH 已安装的。安装只作用于这台 DSH。",
  "catalog.presets.empty": "团队里还没有人上传预设。",
  "catalog.skills.title": "团队技能",
  "catalog.skills.hint": "团队里的全部技能（包括你上传的），推荐的排在前面，并标出这台 DSH 已安装的。安装后这台 DSH 的每个会话都能用。",
  "catalog.skills.empty": "团队里还没有人上传技能。",
  "plugins.local.title": "本地插件",
  "plugins.local.hint": "这个 DSH profile 里的全部插件（不含 Teamwork 自身），以及它们是否已在团队里。上传前会打包并检查确切的本地版本，最终确认前不会上传任何内容。",
  "plugins.local.empty": "这个 DSH profile 里除了 Teamwork 没有其他插件。",
  "catalog.byMe": "本人上传",
  "plugins.inTeam": "团队已有",
  "catalog.upload": "上传到团队",
  "catalog.reshare": "重新上架",
  "catalog.withdraw": "下架",
  "plugins.enabled": "启用 {name}",
  "plugins.replace": "换成团队版本",
  "plugins.replaceTitle": "用团队的 v{team} 替换这台的 v{local}？",
  "plugins.replaceBody": "会先从这个 DSH profile 卸载 {spec}，再安装并启用团队固定的版本，运行它的代码。本地副本里的改动不会保留。",
  "catalog.withdrawTitle": "从「{team}」下架 {name}？",
  "catalog.withdrawBody": "已经安装的成员会保留它；在你重新上架之前，没人能再安装。",
  "catalog.installed": "已装在这台",
  "plugins.localVersion": "这台装的是 v{version}",
  "plugins.added": "已添加，尚未安装",
  "catalog.withdrawn": "已下架",
  "catalog.shared": "已上传 · v{version}",
  "catalog.unshared": "未上传",
  "catalog.update": "更新到团队",
  "catalog.more": "{name} 的更多操作",
  "local.column.name": "名称",
  "local.column.detail": "标识或地址",
  "local.column.status": "状态",
  "catalog.fromTeam": "来自团队",
  "catalog.uninstall": "卸载",
  "plugins.uninstallTitle": "从这台 DSH 卸载 {spec}？",
  "plugins.uninstallBody": "会从这个 DSH profile 中删除这个包。插件仍留在团队里，之后可以再次安装。",
  "local.failed": "无法读取本地插件列表。",
  "local.unavailable": "请先检查诊断再分享",
  "local.fromTeamwork": "从 Teamwork 安装",
  "localPreset.title": "本地预设",
  "localPreset.hint": "你的原生预设，不包含 DSH 自带和团队预设。可转换的预设可以在检查确切预览后分享。",
  "localPreset.empty": "这个 profile 没有用户自己声明的本地预设。",
  "localPreset.failed": "无法读取本地预设列表。",
  "localPreset.unavailable": "无法在不丢失能力的情况下转换",
  "presetShare.prompt": "角色提示词",
  "presetShare.previewTitle": "把预设「{name}」发布到「{team}」？",
  "presetShare.previewBody": "完整的转换后预设已在本地检查。发布会新建或更新团队预设，不会修改这个原生预设。",
  "skillShare.title": "本地技能",
  "skillShare.hint": "这台电脑上的技能：先是 DSH 技能文件夹（~/.agents/skills）里你自己的，然后是从团队安装的。你自己的技能分享前会先在本机检查；分享不会安装到任何地方，管理员可以把它标为团队推荐。",
  "skillShare.empty": "这台电脑的 DSH 技能文件夹里还没有技能。",
  "skillShare.failed": "无法读取本地技能。",
  "skillShare.unavailable": "当前形式无法分享",
  "skillShare.previewTitle": "把技能「{name}」分享到「{team}」？",
  "skillShare.previewBody": "技能文件夹已在这台电脑上打包并检查。分享会原样上传并以你的名义发布；成员需要自己安装。",
  "skillShare.files": "文件（{count}）",
  "connectors.title": "本团队的连接器",
  "connectors.hint": "由 Teamwork 服务用你自己的账号运行，这台电脑上不保存任何凭据。它们的工具只出现在使用本团队预设的会话中。",
  "connectors.unserved": "这个服务器不运行连接器：连接器在 Teamwork 服务上。",
  "connectors.empty": "这个团队还没有连接器，可以到服务上添加。",
  "connectors.manage": "管理连接器",
  "connectors.team": "团队的",
  "connectors.mine": "你的",
  "connectors.column.owner": "归属",
  "connectors.state.ready": "可用",
  "connectors.state.connect": "未连接",
  "connectors.state.reconnect": "登录已过期",
  "connectors.state.held_out": "与团队连接器重名，未生效",
  "connectors.connect": "连接",
  "connectors.reconnect": "重新连接",
  "connectors.rename": "改名",
  "connectors.waiting": "{count} 个连接器不可用，请检查登录是否过期或名称是否冲突。",
  "mcpLocal.title": "本地 MCP 服务器",
  "mcpLocal.hint": "这台 DSH 自己 MCP 设置里的服务器，在这里的每个会话中都可用；它们的密钥只保存在 DSH 里。",
  "mcpLocal.empty": "这台 DSH 的 MCP 设置里还没有服务器。",
  "mcpLocal.failed": "读不到这台 DSH 的 MCP 服务器。",
  "mcpLocal.state.connected": "已连接",
  "mcpLocal.state.connecting": "连接中",
  "mcpLocal.state.disabled": "已停用",
  "mcpLocal.state.failed": "连接失败",
  "mcpLocal.state.closed": "未连接",
  "share.target": "分享为",
  "share.new": "新的团队插件",
  "share.name": "名称",
  "share.description": "描述",
  "share.previewTitle": "把 {spec} 发布到「{team}」？",
  "share.updateTitle": "把「{team}」里的 {name} 更新为 v{version}？",
  "share.previewBody": "压缩包已在本地完成检查。发布后会出现在团队目录中，但不会安装到任何人的电脑上。",
  "share.confirm": "发布到团队",
  "share.files": "{count} 个文件，{size} MiB",
  "share.publishedSynced": "已发布 v{version} 并同步。这台 DSH 已安装，并跟随最新版本；其他电脑在各自的面板里安装。",
  "share.updatedSynced": "已发布 v{version} 并同步。跟随最新版本的电脑会自动更新到它。",
  "share.publishedNotSynced": "已发布团队资产 v{version}，但同步失败。请先重试同步再安装。",
  "budget.loading": "预算加载中…",
  "budget.unavailable": "预算暂不可用",
  "budget.exhausted": "预算已用尽",
  "budget.unconfirmed": "预算结算中",
  "budget.remaining": "预算剩余 {points} 积分",
  "budget.tokenLimited": "已设 Token 上限",
  "budget.unlimited": "未设预算上限",
  "budget.hint": "所选团队中我的预算；模型或上游仍可能有其他限制。切换浏览的团队不改变当前会话。",
  "account.title": "我的账号",
  "account.editOnWeb": "在网页编辑资料",
  "account.noTeams": "你还没有加入团队。",
  "account.leaveTeam": "退出团队",
  "account.leaveTeamLabel": "在网页退出 {team}",
  "account.leaveTeamHint": "打开网页控制台，在团队菜单中选择「退出团队」。",
  "account.readFailed": "暂时无法读取个人资料",
  "account.unnamed": "Teamwork 用户",
  "account.noEmail": "未设置邮箱",
  "account.connection": "DSH 连接",
  "account.signOut": "退出登录",
  "account.signOutTitle": "退出 Teamwork 登录？",
  "account.signOutConfirm": "确认退出",
  "account.switch": "切换账号",
  "account.switchTitle": "切换 Teamwork 账号？",
  "account.signOutBody": "退出后可以随时重新登录，团队资源会重新同步。正在运行的团队模型请求可能受影响。",
  "account.switchConfirm": "退出并切换",
  "account.signedOut": "已退出 Teamwork",
  "signOut.removes": "将从这台电脑删除",
  "signOut.keeps": "会保留",
  "signOut.token": "登录令牌",
  "signOut.tokenDetail": "同时在服务端撤销",
  "signOut.teams": "团队配置和团队预设",
  "signOut.separator": "、",
  "signOut.knowledge": "知识文档副本",
  "signOut.documents": "{count} 篇",
  "signOut.archives": "不再使用的插件安装包",
  "signOut.archivesDetail": "{count} 个 · {size} MB",
  "signOut.archivesUnknown": "读不到已安装插件，本次不删除",
  "signOut.remote": "远程访问",
  "signOut.remoteDetail": "原生 DSH Web 关闭，手机中转断开",
  "signOut.installed": "已安装的团队插件及其安装包",
  "signOut.installedDetail": "{count} 个安装包 · DSH 重装或修复插件时需要；可在插件页卸载",
  "signOut.installedWhy": "DSH 重装或修复插件时需要；可在插件页卸载",
  "signOut.sessions": "本机会话记录",
  "signOut.sessionsDetail": "其中可能有团队知识和团队模型的输出；需要时在 DSH 中删除会话",
  "signOut.devices": "设备 PIN 和已配对设备",
  "signOut.devicesDetail": "属于这台电脑，换账号后仍生效",
  "signOut.server": "服务器选择和服务端数据",
  "signOut.serverDetail": "你发布的产物、修改建议和知识文档留在服务端",
  "signIn.title": "DSH Teamwork 团队协作空间",
  "signIn.reconnect": "重新连接 Teamwork",
  "signIn.cardTitle": "登录 / 注册 Teamwork",
  "signIn.cardBody": "在浏览器中完成授权，进入你所在团队的协作空间。",
  "signIn.waitingTitle": "等待授权",
  "signIn.pasteTitle": "粘贴授权页上的授权码",
  "signIn.step2Paste": "确认授权，把网页上显示的授权码粘贴到下方（两分钟内有效）",
  "signIn.waiting": "等待你在浏览器中确认。完成后，团队资源会自动出现在这里。",
  "signIn.openPage": "打开授权页面",
  "signIn.otherComputer": "浏览器在另一台电脑上？改用授权码登录",
  "signIn.restart": "重新开始登录",
  "signIn.expiredTitle": "本次登录等待已超时",
  "signIn.expiredBody": "请重新打开授权页面，旧页面的授权码不能用于新的登录请求。",
  "signIn.start": "在浏览器中继续",
  "signIn.paste": "网页上显示的授权码",
  "signIn.finish": "完成授权",
  "signIn.done": "登录完成，团队资源已同步",
  "signIn.resourcesTitle": "统一管理 AI 资源",
  "signIn.resourcesBody": "使用团队统一接入和管理的模型服务，无需各自配置；管理员可按成员精细设置 Token 预算。",
  "signIn.practicesTitle": "共享 Agent 最佳实践",
  "signIn.practicesBody": "共享 DSH 预设、插件和技能，把队友验证过的好做法，变成人人都能复用的工作流。",
  "signIn.assetsTitle": "沉淀业务数字资产",
  "signIn.assetsBody": "通过团队知识文档和共享页面汇集文档、成果与经验，让人与 Agent 共同协作、持续积累。",
  "server.label": "服务器",
  "server.change": "更改",
  "server.field": "服务器地址",
  "server.hint": "自建团队或本地开发时填写你的 DSH Teamwork 地址，例如 http://localhost:3800。更改后需要重新登录。",
  "server.saveSignOut": "退出并更换服务器",
  "server.save": "保存",
  "server.reset": "恢复为 {host}",
  "server.wasReset": "已恢复为默认服务器",
  "server.changed": "服务器已更改",
  "phones.title": "设备连接",
  "phones.how1": "在手机上装好 DSH Teamwork App，或打开 Teamwork 网页的「我的 DSH」，用和这台电脑相同的账号登录。",
  "phones.how2": "在下面生成配对码，用 App 扫码，或在「我的 DSH」中输入。",
  "phones.how3": "核对两边显示的安全码一致，在这里确认。",
  "phones.step1": "扫码或输入",
  "phones.step2": "核对安全码",
  "phones.step3": "完成",
  "phones.stepsLabel": "配对步骤",
  "phones.requestTitle": "{device} 请求配对",
  "phones.safetyLabel": "安全码",
  "phones.confirmOrder": "先在设备上点「安全码一致」，再在这里确认。",
  "phones.waitDevice": "等待设备确认…",
  "phones.paired": "已配对设备",
  "phones.columnDevice": "设备",
  "phones.columnActivity": "使用情况",
  "phones.columnActions": "操作",
  "phones.security": "安全",
  "phones.repairAction": "重新配对",
  "phones.pinChangeNote": "保存后，已打开的设备连接会断开，需用新 PIN 重新连接。",
  "phones.body": "用手机 App 或网页「我的 DSH」操作这台电脑上的 DSH。",
  "relay.offTitle": "设备连接尚未开启",
  "relay.offBody": "这个服务器没有提供设备连接，或账号还没加入团队。",
  "relay.connectingTitle": "正在连接中转服务…",
  "relay.connectingBody": "连上后才能配对或解除配对。",
  "relay.refusedTitle": "中转服务拒绝了这台电脑",
  "relay.refusedBody": "账号可能不在任何团队里、登录已失效，或另一个 DSH 正以这台电脑的身份连接（那个 DSH 退出后，这里会自动重新连上）。加入团队后会在下次同步时自动重连；否则请退出后重新登录。",
  "phones.failed": "设备操作未完成",
  "phones.expiredTitle": "配对码已过期。",
  "phones.newCode": "重新生成",
  "phones.emptyTitle": "在手机或浏览器上用这台电脑的 DSH",
  "phones.pinTitle": "设备 PIN",
  "phones.pinHint": "已配对设备连接前需输入 4 位 PIN。",
  "phones.pinOn": "已开启",
  "phones.pinOff": "未开启",
  "phones.pin": "新 PIN",
  "phones.pinConfirm": "再次输入 PIN",
  "phones.pinMismatch": "两次输入的 PIN 不一致。",
  "phones.pinEnable": "开启",
  "phones.pinChange": "修改",
  "phones.pinSave": "保存 PIN",
  "phones.pinCancel": "取消",
  "phones.pinDisable": "关闭",
  "phones.pinDisableTitle": "关闭设备 PIN？",
  "phones.pinDisableBody": "已配对设备连接这台电脑时将不再需要 PIN。配对和加密仍然有效。",
  "phones.webTitle": "原生 DSH Web",
  "phones.webHint": "让这里登录的账号可以从网页版「我的 DSH」和手机 App 打开这台 DSH 的完整 Web 界面。",
  "phones.webEnable": "开启",
  "phones.webEnableTitle": "开启原生 DSH Web？",
  "phones.webEnableBody": "Teamwork 服务器将把这台 DSH 的完整 Web 界面（包括设置和插件）提供给这里登录的账号，HTTPS 由服务器终止。退出登录或切换服务器会自动关闭。",
  "phones.webTurnedOn": "原生 DSH Web 已开启",
  "phones.webTurnedOff": "原生 DSH Web 已关闭",
  "phones.webBlockedPin": "设置了设备 PIN 时不可用。",
  "phones.webBlockedWorkspace": "本机限制了远程访问，完整网页版不可用。请使用团队控制台或手机 App。",
  "phones.webBlockedWeb": "需要这台电脑运行 DSH 自己的 Web 服务（dsh web）。",
  "phones.webInUse": "正在使用：{count} 个连接。",
  "phones.webLastUsed": "最近使用：{time}。",
  "phones.webDisconnect": "断开所有访问",
  "phones.webDisconnected": "已断开所有原生 DSH Web 访问",
  "phones.pinTurnedOn": "设备 PIN 已开启",
  "phones.pinChanged": "设备 PIN 已修改",
  "phones.pinTurnedOff": "设备 PIN 已关闭",
  "phones.pair": "配对新设备",
  "phones.requested": "{time} 申请",
  "phones.waiting": "等待你确认",
  "phones.handshake": "正在建立加密连接…",
  "phones.reject": "拒绝",
  "phones.rejected": "已拒绝",
  "phones.accept": "确认配对",
  "phones.accepted": "{device} 已配对",
  "phones.lastUsed": "最近使用 {time}",
  "phones.pairedAt": "配对于 {time}",
  "phones.repair": "需重新配对",
  "phones.unpair": "解除配对",
  "phones.unpairTitle": "解除与 {device} 的配对？",
  "phones.unpairBody": "这台设备会立即断开，之后需要重新输入配对码才能再连到这台电脑。",
  "phones.unpaired": "已解除配对",
  "phones.scan": "用 DSH Teamwork App 扫码",
  "phones.manual": "或在 App、网页「我的 DSH」中输入：",
  "phones.expires": "{time} 后失效 · 只能用一次",
  "phones.hide": "取消",
  "phones.qr": "配对二维码",
  "devices.kind.ios": "iOS 手机",
  "devices.kind.android": "Android 手机",
  "devices.kind.web": "网页浏览器",
  "kb.agent": "智能体",
  "agent.ask": "让智能体处理",
  "agent.lead": "用团队助手开一个会话：",
  "agent.other": "其他…",
  "agent.openSession": "打开这个会话",
  "agent.bySession": "本机会话「{title}」",
  "agent.askLabel": "问知识文档",
  "agent.askPlaceholder": "问知识文档，比如「发版流程是怎样的？」",
  "agent.askSend": "问智能体",
  "agent.askPrompt": "根据团队知识文档回答，并注明用到的文档：{question}",
  "agent.document": "团队知识文档《{title}》（{citation}）。",
  "agent.document.askTemplate": "请根据这篇文档回答，并注明依据的章节。\n\n我的问题：【在这里替换为你的问题】\n\n例如：\n- 这篇文档的核心要点是什么？\n- 按文档完成【具体任务】时，有哪些步骤和注意事项？\n- 哪些内容不清楚、前后矛盾或可能已经过时？",
  "agent.space": "团队知识空间「{name}」（空间 {id}）。",
  "agent.space.overview": "写一篇概览",
  "agent.space.overviewPrompt": "读一遍其中的文档，为这个空间写一篇链接到每篇文档的概览，然后用 teamwork_knowledge 新建它。",
  "agent.space.stale": "找出过时文档",
  "agent.space.stalePrompt": "逐篇看一遍，列出看起来已经过时或者彼此重复的文档，并说明原因。",
  "agent.space.tidy": "建议目录结构",
  "agent.space.tidyPrompt": "为其中的文档建议一个更清晰的文件夹结构。我同意之前不要改动。",
  "agent.artifact": "团队共享页面「{title}」（artifactId {id}，第 {version} 版）。",
  "agent.artifact.change": "修改它",
  "agent.artifact.changePrompt": "用 teamwork_artifact 打开这个版本，做如下修改，再发布为下一版：",
  "agent.artifact.summary": "总结内容",
  "agent.artifact.summaryPrompt": "用 teamwork_artifact 打开它，总结它展示的内容。",
  "agent.artifact.review": "检查问题",
  "agent.artifact.reviewPrompt": "用 teamwork_artifact 打开它，检查内容错误和显示问题，列出你发现的问题。",
  "kb.title": "知识文档",
  "kb.emptyTitle": "团队知道的事，集中放在一处",
  "kb.emptyHow": "空间用于保存成员和智能体共同维护的文档。",
  "kb.noSpacesAdmin": "创建第一个空间，开始积累团队知识文档。",
  "kb.noSpaces": "目前还没有你可以访问的知识空间。",
  "kb.documentList": "文档",
  "kb.viewOptions": "视图选项",
  "kb.filterBy": "筛选",
  "kb.find": "查找文档",
  "kb.searchSpace": "搜索{space}中的文档",
  "kb.clearFind": "结束查找",
  "kb.spaceActions": "“{name}”的更多操作",
  "kb.folderActions": "文件夹“{name}”的更多操作",
  "kb.more": "更多",
  "kb.proposalsWaiting": "提议 · {n} 条等你处理",
  "kb.manage.moveTitle": "移动“{title}”",
  "common.close": "关闭",
  "kb.changesTitle": "最近变化",
  "kb.today": "今天",
  "kb.yesterday": "昨天",
  "kb.created": "新文档",
  "kb.noNote": "没有说明",
  "kb.nothingWaiting": "没有等你处理的事。",
  "kb.suggestedBy": "{name} 建议修改《{title}》",
  "kb.suggestedByAgent": "{name}的智能体建议修改《{title}》",
  "kb.savedByAgent": "{name}的智能体直接修改了《{title}》",
  "kb.actedByAgent": "{name}的智能体改动了《{title}》",
  "kb.mentioned": "《{title}》提到了你",
  "kb.seeChange": "查看改动",
  "kb.undo": "撤回",
  "kb.undoTitle": "撤回对《{title}》的这次修改？",
  "kb.undoNote": "版本 {n} 会被恢复为一个新版本，不会丢失任何内容。",
  "kb.undone": "已撤回对《{title}》的修改。",
  "kb.allSuggested": "全部修改建议",
  "kb.allMentions": "全部提到我的",
  "kb.holds": "{documents} 篇文档 · {folders} 个文件夹",
  "kb.recentlyChanged": "最近更新",
  "kb.template": "从模板开始",
  "kb.templateHint": "模板中的 {{title}} 和 {{date}} 会替换为新标题和今天的日期。",
  "kb.blankDocument": "空白文档",
  "kb.showAs": "显示方式",
  "kb.inText": "在正文中",
  "kb.byLine": "逐行对比",
  "kb.sectionLink": "复制此章节的链接",
  "kb.sectionCopied": "已复制章节链接。",
  "kb.comment": "评论",
  "kb.pendingToDecide": "此文档有 {n} 条修改建议等你处理",
  "kb.pendingMine": "此文档有 {n} 条修改建议在等编辑者处理",
  "kb.pendingOpen": "查看",
  "kb.reviewChanges": "确认修改",
  "kb.attention": "有待审批的提案",
  "kb.mentionNotice": "这篇文档提到了你。",
  "kb.mentionOpen": "查看提及",
  "kb.failed": "无法加载这个团队的知识文档。",
  "kb.loadFailed": "无法加载。",
  "kb.tree": "空间与文档",
  "kb.home": "知识文档首页",
  "kb.proposals": "修改建议",
  "kb.mentions": "提到我的",
  "kb.deleted": "已归档",
  "kb.spaceEmpty": "还没有文档。",
  "kb.lead": "团队的文档，由成员和他们的智能体一起维护。每次改动都记下是谁改的：本人还是他的智能体，以及在哪台电脑上。",
  "kb.search": "搜索你能读的全部文档",
  "kb.waiting": "待我处理",
  "kb.toDecide": "待你决定",
  "kb.recent": "最近动态",
  "kb.noChanges": "最近没有改动。",
  "kb.versionN": "版本 {n}",
  "kb.latest": "版本 {n} · 最新",
  "kb.spaces": "空间",
  "kb.documents": "{count} 篇文档",
  "kb.changed": "{when}有改动",
  "kb.readMembers": "仅空间成员可读",
  "kb.readTeam": "全团队可读",
  "kb.reviews": "智能体需审核",
  "kb.reviewsHint": "智能体在这里的修改会成为修改建议，由空间所有者决定。",
  "kb.direct": "编辑者及其智能体可直接修改",
  "kb.readOnly": "只读",
  "kb.mentionOwner": "你是它的所有者",
  "kb.activity.root": "空间根目录",
  "kb.activity.document_renamed": "由「{before}」改名",
  "kb.activity.document_moved": "从 {before} 移到 {after}",
  "kb.activity.document_deleted": "已归档",
  "kb.activity.document_restored": "从归档恢复",
  "kb.activity.document_purged": "被彻底删除",
  "kb.activity.folder_renamed": "文件夹由「{before}」改名",
  "kb.activity.folder_deleted": "删除了文件夹",
  "kb.activity.space_renamed": "空间由「{before}」改名",
  "kb.activity.space_settings": "设置变更：{before} → {after}",
  "kb.activity.space_access": "访问权限变更：{before} → {after}",
  "kb.activity.space_deleted": "删除了空间",
  "kb.activity.proposal_accepted": "接受了修改建议",
  "kb.activity.proposal_declined": "拒绝了修改建议",
  "kb.activity.proposal_declinedWhy": "拒绝了修改建议：{reason}",
  "kb.activity.other": "有改动（{action}）",
  "kb.unavailable": "你无法查看它，或它已被删除。",
  "kb.fromCopy": "本机副本",
  "kb.fromCopyHint": "读自这台电脑上的知识文档副本（智能体搜索的就是它）；服务器上有更新的版本时会自动替换。",
  "kb.offline": "连不上服务器",
  "kb.backToLatest": "回到最新版本",
  "kb.history": "历史版本",
  "kb.lastChange": "这个版本",
  "kb.backlinks": "被这些文档链接",
  "kb.attachments": "附件",
  "kb.whatChanged": "改了什么",
  "kb.compareTitle": "版本 {n} 改了什么",
  "kb.proposalsNote": "尚未并入文档的修改：提给你能编辑的空间的，以及你自己提的。在审核智能体的空间里，智能体的修改都是建议。",
  "kb.state.pending": "待处理",
  "kb.state.accepted": "已接受",
  "kb.state.declined": "已拒绝",
  "kb.state.withdrawn": "已撤回",
  "kb.allProposals": "全部",
  "kb.noPending": "没有待处理的修改建议。",
  "kb.noProposals": "还没有修改建议。",
  "kb.onVersion": "基于版本 {n}",
  "kb.stale": "已过期",
  "kb.proposedBy": "提出人",
  "kb.why": "为什么这样改",
  "kb.declinedWhy": "已拒绝：{reason}",
  "kb.acceptedAs": "已接受为版本 {n}。",
  "kb.staleNote": "提出后文档又有了新版本，所以不能按原样接受。",
  "kb.proposed": "建议内容",
  "kb.mentionsNote": "你能读的文档里提到你的，最近改动的在前。",
  "kb.noMentions": "没有文档提到你。",
  "kb.deletedNote": "已归档的文档可随时恢复。",
  "kb.noDeleted": "暂无已归档的文档。",
  "kb.deletedBy": "{name} {when}归档",
  "kb.attach.tooLarge": "{name} 超过 20 MB，文件最大 20 MB。",
  "kb.attach.type": "文档不能放 {name} 这种文件。",
  "kb.attach.uploading": "正在上传…",
  "kb.comments.title": "评论",
  "kb.comments.none": "还没有评论。在正文里选中文字就能评论。",
  "kb.comments.new": "新评论",
  "kb.comments.placeholder": "对这段文字说点什么",
  "kb.comments.post": "评论",
  "kb.comments.reply": "回复",
  "kb.comments.resolve": "解决",
  "kb.comments.reopen": "重新打开",
  "kb.comments.resolved": "已解决（{count}）",
  "kb.comments.resolvedBy": "{name} 已解决",
  "kb.comments.delete": "删除评论",
  "kb.comments.deleteTitle": "删除这条评论？",
  "kb.decide.accept": "接受",
  "kb.decide.accepted": "已接受，成为文档的下一个版本。",
  "kb.decide.decline": "拒绝",
  "kb.decide.declined": "已拒绝。",
  "kb.decide.declineTitle": "拒绝对“{title}”的修改？",
  "kb.decide.declineNote": "提议人会看到你的理由。",
  "kb.decide.reason": "理由（可选）",
  "kb.decide.withdraw": "撤回",
  "kb.decide.withdrawn": "已撤回。",
  "kb.edit.suggest": "提议修改",
  "kb.edit.autoNote": "在 DSH 中编辑",
  "kb.edit.saved": "已保存",
  "kb.edit.saving": "正在保存…",
  "kb.edit.unsaved": "有未保存的修改",
  "kb.edit.proposing": "正在提议修改",
  "kb.edit.restored": "你之前没保存的修改已恢复。",
  "kb.edit.save": "保存",
  "kb.edit.saveNow": "立即保存",
  "kb.edit.conflict": "你编辑期间，文档已经更新到版本 {n}。你的文字都保留着：先看看改了什么，再把你的修改保存在它之上。",
  "kb.edit.compare": "看改了什么",
  "kb.edit.rebase": "在新版本上保存我的",
  "kb.edit.rebasePropose": "改用新版本",
  "kb.edit.discard": "放弃我的修改",
  "kb.edit.giveUpTitle": "放弃你提议的修改？",
  "kb.edit.giveUpNote": "它还没有提交，你输入的内容会丢失。",
  "kb.edit.keepEditing": "继续编辑",
  "kb.edit.mine": "你的文字",
  "kb.edit.note": "改了什么、为什么",
  "kb.edit.notePlaceholder": "改了什么、为什么，写给做决定的编辑者",
  "kb.edit.send": "提交审阅",
  "kb.edit.nothing": "没有改动。",
  "kb.edit.proposed": "已提交，由空间的编辑者接受或拒绝。",
  "kb.err.stale": "文档在此期间已更新。",
  "kb.err.nameTaken": "这里已经有这个名字了。",
  "kb.err.folderNotEmpty": "只能删除空文件夹，请先移走或删除里面的内容。",
  "kb.err.tooLarge": "太大了：文档最大 1 MB，文件最大 20 MB。",
  "kb.err.teamFull": "团队的文件已达上限，需要管理员腾出空间。",
  "kb.err.notEditor": "只有空间的编辑者能这样做。",
  "kb.err.notAuthor": "只有提议人能这样做。",
  "kb.err.decided": "它已经被处理过了。",
  "kb.err.ownerNotEditor": "负责人必须是空间的编辑者。",
  "kb.err.notInTeam": "选中的人里有不在团队里的。",
  "kb.err.commentReply": "不能回复一条回复，请回复整个讨论。",
  "kb.err.storage": "现在无法存储文件，请稍后再试。",
  "kb.err.invalid": "服务器不接受这个请求。",
  "kb.err.offline": "连不上 DSH。",
  "kb.manage.rename": "重命名",
  "kb.manage.folder": "文件夹",
  "kb.manage.move": "移到文件夹",
  "kb.manage.moved": "已移动。",
  "kb.manage.root": "空间根目录",
  "kb.manage.restoreVersion": "恢复版本 {n}",
  "kb.manage.restoredVersion": "版本 {n} 已作为新版本恢复为最新。",
  "kb.manage.restore": "恢复",
  "kb.manage.restored": "“{title}”已恢复。",
  "kb.manage.purge": "永久删除",
  "kb.manage.purged": "“{title}”已彻底删除。",
  "kb.manage.purgeTitle": "彻底删除“{title}”？",
  "kb.manage.purgeNote": "它的所有版本、评论和文件都会删除，无法找回。",
  "kb.manage.newDocument": "新建文档",
  "kb.manage.newFolder": "新建文件夹",
  "kb.manage.newSpace": "新建空间",
  "kb.manage.space": "空间",
  "kb.manage.create": "创建",
  "kb.manage.createdNote": "在 DSH 中创建",
  "kb.manage.name": "名称",
  "kb.manage.titlePlaceholder": "标题",
  "kb.manage.folderPlaceholder": "文件夹名称",
  "kb.manage.noSlash": "名称里不能有斜杠。",
  "kb.manage.renameFolder": "重命名文件夹",
  "kb.manage.deleteFolder": "删除文件夹",
  "kb.manage.deleteFolderTitle": "删除文件夹“{name}”？",
  "kb.manage.deleteFolderNote": "只有空文件夹会被删除。",
  "kb.manage.settings": "设置",
  "kb.manage.spaceSettings": "{name} 设置",
  "kb.manage.settingsNote": "团队管理员和空间的创建者始终可以编辑。",
  "kb.manage.templates": "模板目录",
  "kb.manage.noTemplates": "不使用模板目录",
  "kb.manage.templatesNote": "新建文档时，可以使用此目录中的文档作为模板。",
  "kb.manage.spaceName": "名称",
  "kb.manage.renameSpace": "重命名空间",
  "kb.manage.spacePlaceholder": "空间名称",
  "kb.manage.newSpaceName": "空间名称",
  "kb.manage.newSpaceNote": "新空间对全队可读；可以在空间设置里限定给选定成员，并指定编辑者。",
  "kb.manage.spaceNameHint": "最多 80 个字符。",
  "kb.manage.owner": "负责人",
  "kb.manage.agentEdits": "编辑者的智能体",
  "kb.manage.editsDirect": "直接修改",
  "kb.manage.editsReview": "提议修改，由负责人决定",
  "kb.manage.reading": "谁能读",
  "kb.manage.readingTeamNote": "每位成员都能阅读，包括在控制台和智能体的副本中。",
  "kb.manage.readingMembersNote": "只有选择的阅读者、编辑者和团队管理员能看到。",
  "kb.manage.readers": "阅读者",
  "kb.manage.readersHint": "可以阅读空间并提出修改。",
  "kb.manage.editors": "编辑者",
  "kb.manage.editorsHint": "可以保存版本、设置权限、处理修改建议。",
  "kb.manage.find": "按邮箱查找成员",
  "kb.manage.noMatch": "没有匹配的成员。",
  "kb.manage.remove": "移除 {name}",
  "kb.manage.ownerHint": "负责人会收到编辑者智能体直接保存的通知，且必须能编辑这个空间。",
  "kb.manage.editsDirectNote": "编辑者的智能体改完即保存并告知负责人；只读成员仍然只能提建议。",
  "kb.manage.editsReviewNote": "所有智能体的修改都是修改建议，由编辑者采纳后才写入。",
  "kb.manage.save": "保存",
  "kb.manage.member": "成员",
  "kb.manage.reads": "可读",
  "kb.manage.edits": "可编辑",
  "kb.manage.saveAccess": "保存权限",
  "kb.manage.saved": "已保存。",
  "kb.manage.deleteSpace": "删除空间",
  "kb.manage.deleteSpaceTitle": "删除空间“{name}”？",
  "kb.manage.deleteSpaceNote": "里面所有文件夹、文档、版本和提议都会删除，无法找回。输入空间名称以继续。",
  "kb.manage.typeName": "空间名称",
  "kb.manage.nameMismatch": "请准确输入“{name}”才能删除。",
  // Loops
  "loops.title": "等你处理",
  "loops.count": "{count} 项待回复、确认或决定",
  "loops.all": "全部协作事项",
  "loops.none": "没有等你处理的事：没有要回复的事项，也没有要决定的修改。",
  "loops.listFailed": "无法列出等你处理的事项。",
  "loops.asked": "{who} · {kind}",
  "loops.answered": "你发起的 · 已回复 {replied}/{total}",
  "loops.handling": "处理中",
  "loops.handle": "我来处理",
  "loops.bring": "带回会话",
  "loops.close": "确认完成",
  "loops.closed": "已完成",
  "loops.decline": "拒绝",
  "loops.declineTitle": "拒绝“{title}”？",
  "loops.declineNote": "发起人会看到你的理由。",
  "loops.declineReason": "拒绝的原因",
  "loops.openConsole": "在控制台中打开",
  "loops.actions": "“{title}”的更多操作",
  "loops.changed": "这个事项已有变化：它已关闭，或你已经回复过。",
  "loops.gone": "你已无法查看这个事项。",
  "loops.failed": "操作没有完成，请重试。",
  "loops.kind.ask": "提问",
  "loops.kind.do": "任务",
  "loops.kind.review": "审阅",
  "loops.kind.handoff": "交接",
  "loops.prompt.handle": "Teamwork 协作事项 {id}——{owner} 发来的{kind}：{title}\n\n{body}",
  "loopPage.handoff.team": "团队：{name}（ID：{id}）",
  "loopPage.handoff.work": "让 DSH 来处理",
  "loopPage.handoff.help": "如何用 DSH 处理？",
  "loopPage.handoff.hint": "在新会话中预填事项 ID、原始诉求和进展。AI 建议可用时会附上起步计划和原文引用。草稿可修改，不会自动发送。",
  "loopPage.handoff.due": "截止时间：{at}",
  "loopPage.handoff.refs": "关联资料：{refs}",
  "loopPage.handoff.suggested": "起步计划（AI 建议，请核对原文）：{action}",
  "loopPage.handoff.plan": "请先阅读关联资料，给出可执行的处理计划并指出缺少的信息，暂不执行。等我明确要求时，再用 teamwork_loop（reply，loopId {id}）起草回复，由我确认后发送。",
  "loops.prompt.reply": "{who} 的回复：\n{body}",
  "loops.prompt.bring": "我发起的协作事项“{title}”收到的回复。\n\n我的请求：\n{body}",
  "loops.overdue": "已逾期",
  "loops.dueHours": "{count} 小时后截止",
  "loops.dueDays": "{count} 天后截止",
  "loops.snoozed": "已稍后提醒",
  "loops.later": "稍后提醒",
  "loops.inHour": "一小时后",
  "loops.tomorrow": "明天上午",
  "loops.wake": "现在放回列表",
  "loops.putOff": "稍后（{count}）",
  "loops.draft.replyTo": "回复“{title}”",
  "loops.draft.byAgent": "智能体起草",
  "loops.draft.byYou": "你的草稿",
  "loops.draft.warn": "有人看不了链接",
  "loops.draft.review": "确认并发送",
  "loops.draft.inConsole": "在控制台中修改",
  "loops.draft.discard": "丢弃",
  "loops.draft.discarded": "草稿已丢弃",
  "loops.draft.agentNote": "这是你的智能体为{to}起草的。你点发送之前，什么都不会发出。",
  "loops.draft.note": "发给{to}。你点发送之前，什么都不会发出。",
  "loops.draft.everyone": "团队所有人",
  "loops.draft.send": "发送",
  "loops.draft.body": "内容",
  "loops.draft.cannotRead": "{people} 看不了它链接的内容。事项不会授予权限。",
  "loops.draft.replied": "已回复",
  "loops.draft.opened": "事项已发出",
  "loops.draft.gone": "这份草稿已经发送或丢弃了。"
};
var catalogs = { en, "zh-CN": zhCN };
function words(locale) {
  return Object.assign(translator(catalogs, locale), { locale });
}
var Words = (0, import_react12.createContext)(words("en"));
function useT() {
  return (0, import_react12.useContext)(Words);
}

// src/web/TeamDirectoryPicker.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
function parent(path) {
  const windows = /^[A-Za-z]:[\\/]|^\\\\/.test(path);
  const root = windows ? path.match(/^(?:[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+\\?)/)?.[0] ?? "" : "/";
  if (path.length <= root.length) return void 0;
  const at = windows ? Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/")) : path.lastIndexOf("/");
  return at < root.length ? root : path.slice(0, at);
}
var code = (e) => e?.rpcError?.code;
function TeamDirectoryPicker({ host: host2, start, close, select }) {
  const t = useT();
  const [target, go] = (0, import_react13.useState)({ path: start, initial: true });
  const [listing, setListing] = (0, import_react13.useState)(), [error, fail] = (0, import_react13.useState)(""), [hidden2, showHidden] = (0, import_react13.useState)(false), [saving, save] = (0, import_react13.useState)(false);
  const callbacks = (0, import_react13.useRef)({ close, select });
  callbacks.current = { close, select };
  (0, import_react13.useEffect)(() => {
    const controller = new AbortController(), { signal } = controller;
    setListing(void 0);
    fail("");
    void (async () => {
      let path = target.path;
      for (; ; ) {
        try {
          const next = await host2.uiWorkspace.listDirectory(path, signal);
          if (!signal.aborted) setListing(next);
          return;
        } catch (reason) {
          if (signal.aborted) return;
          if (target.initial && code(reason) === "directory-picker/unavailable") {
            const picked = await host2.uiWorkspace.pickDirectory();
            if (signal.aborted) return;
            if (!picked || await callbacks.current.select(picked)) callbacks.current.close();
            return;
          }
          const up = parent(path);
          if (!target.initial || code(reason) !== "directory-picker/unreadable" || !up) throw reason;
          path = up;
        }
      }
    })().catch((e) => {
      if (!signal.aborted) fail(e instanceof Error ? e.message : String(e));
    });
    return () => controller.abort();
  }, [host2, target]);
  const enter = (path) => {
    setListing(void 0);
    go({ path, initial: false });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Confirm, { wide: true, title: t("teams.workspaceChange"), confirmLabel: t("teams.directoryUse"), cancelLabel: t("common.cancel"), onCancel: close, busy: saving, confirmDisabled: !listing || !!error, onConfirm: async () => {
    if (!listing) return;
    save(true);
    try {
      if (await select(listing.path)) close();
    } finally {
      save(false);
    }
  }, children: error ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { role: "alert", children: error }) : !listing ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { role: "status", children: t("artifacts.loading") }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "twui-directory-browser", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "twui-directory-location", "aria-label": t("teams.directoryPath"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Icon, { name: "folder" }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(LocalDirectoryPath, { path: listing.path }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Button, { size: "sm", disabled: saving || listing.crumbs.length < 2, onClick: () => enter(listing.crumbs[listing.crumbs.length - 2].path), children: t("teams.directoryUp") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "twui-directory-entries", children: listing.entries.some((e) => hidden2 || !e.hidden) ? listing.entries.filter((e) => hidden2 || !e.hidden).map((e) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Button, { icon: "folder", trailingIcon: "chevronRight", variant: "ghost", disabled: saving, onClick: () => enter(e.path), children: e.name }, e.path)) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "twui-muted", children: t("teams.directoryEmpty") }) }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("label", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("input", { type: "checkbox", checked: hidden2, onChange: (e) => showHidden(e.target.checked) }),
      " ",
      t("teams.directoryHidden")
    ] })
  ] }) });
}

// src/web/common.tsx
var import_react14 = require("react");
var import_jsx_runtime15 = require("react/jsx-runtime");
var open = (url) => window.open(url, "_blank", "noopener");
function servedAddress(served) {
  if (location.protocol === "http:" || location.protocol === "https:") return new URL(served.path.slice(1), document.baseURI).href;
  return served.origin ? new URL(served.path, served.origin).href : null;
}
function useResourceRefresh(reload, enabled = true) {
  const latest = (0, import_react14.useRef)(reload);
  latest.current = reload;
  (0, import_react14.useEffect)(() => {
    if (!enabled) return;
    const refresh = () => {
      if (document.visibilityState === "visible") latest.current();
    };
    const timer2 = window.setInterval(refresh, 2e4);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer2);
      window.removeEventListener("focus", refresh);
    };
  }, [enabled]);
}
function useRead(read, deps) {
  const [value, setValue] = (0, import_react14.useState)();
  const [attempt, setAttempt] = (0, import_react14.useState)(0);
  const lastDeps = (0, import_react14.useRef)(null);
  (0, import_react14.useEffect)(() => {
    let alive = true;
    const same = lastDeps.current?.length === deps.length && lastDeps.current.every((d, i) => Object.is(d, deps[i]));
    lastDeps.current = deps;
    if (!same) setValue(void 0);
    read().then((next) => {
      if (alive) setValue(next);
    }, () => {
      if (alive) setValue((previous) => same && previous ? previous : null);
    });
    return () => {
      alive = false;
    };
  }, [...deps, attempt]);
  return [value, () => setAttempt((n) => n + 1)];
}
function ago(t, iso, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 6e4));
  if (!Number.isFinite(minutes)) return "";
  if (minutes < 1) return t("time.justNow");
  if (minutes < 60) return t("time.minutes", { count: minutes });
  if (minutes < 60 * 24) return t("time.hours", { count: Math.round(minutes / 60) });
  return t("time.days", { count: Math.round(minutes / 1440) });
}
function personName(p) {
  return p.name || (p.handle ? `@${p.handle}` : null);
}
function Byline({ person, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "twui-byline", children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(PersonAvatar, { id: person.id, name: person.name, image: person.image, size: 16 }),
    children
  ] });
}
var Agent = (0, import_react14.createContext)({ session: () => void 0 });
var useAgent = () => (0, import_react14.useContext)(Agent);
function AgentSource({ sessionId, computer }) {
  const t = useT();
  const session = useAgent().session(sessionId ?? "");
  if (session) {
    return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("button", { type: "button", className: "twui-link", title: t("agent.openSession"), onClick: (e) => {
      e.stopPropagation();
      session.open();
    }, children: t("agent.bySession", { title: session.title }) });
  }
  return computer ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_jsx_runtime15.Fragment, { children: t("artifacts.onComputer", { computer }) }) : null;
}
function ActionMenu({ label, items, icon = "more" }) {
  const [shown, setShown] = (0, import_react14.useState)(false);
  const box2 = (0, import_react14.useRef)(null);
  (0, import_react14.useEffect)(() => {
    if (!shown) return;
    box2.current?.querySelector('[role="menu"] button')?.focus();
    const away = (e) => {
      if (!box2.current?.contains(e.target)) setShown(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setShown(false);
        box2.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [shown]);
  if (!items.length) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { ref: box2, className: "twui-menu-anchor", children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Button, { size: "sm", variant: "ghost", icon, "aria-label": label, title: label, "aria-haspopup": "menu", "aria-expanded": shown, onClick: () => setShown((x) => !x) }),
    shown && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "twui-menu", role: "menu", "aria-label": label, onKeyDown: (event) => {
      const choices = Array.from(event.currentTarget.querySelectorAll("button"));
      const index = choices.indexOf(document.activeElement);
      const next = event.key === "ArrowDown" ? (index + 1) % choices.length : event.key === "ArrowUp" ? (index - 1 + choices.length) % choices.length : event.key === "Home" ? 0 : event.key === "End" ? choices.length - 1 : void 0;
      if (next !== void 0) {
        event.preventDefault();
        choices[next]?.focus();
      }
    }, children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { children: [
      item.heading && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "twui-menu-heading", children: item.heading }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
        "button",
        {
          type: "button",
          role: item.checked === void 0 ? "menuitem" : "menuitemradio",
          "aria-checked": item.checked,
          "data-danger": item.danger || void 0,
          onClick: () => {
            setShown(false);
            item.onSelect();
            box2.current?.querySelector("button")?.focus();
          },
          children: [
            item.icon && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Icon, { name: item.icon, size: 14 }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: item.label }),
            item.checked && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Icon, { name: "check", size: 14 })
          ]
        }
      )
    ] }, item.label)) })
  ] });
}

// src/web/Loading.tsx
var import_jsx_runtime16 = require("react/jsx-runtime");
function RowsSkeleton({ count = 3 }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-loading-rows", role: "status", "aria-label": t("load.pending"), "aria-busy": "true", children: Array.from({ length: count }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-loading-row", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 32, height: 32 }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: `${65 - i % 3 * 10}%`, height: 15 }),
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "80%", height: 12 })
    ] })
  ] }, i)) });
}
function DocumentSkeleton() {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-loading-document", role: "status", "aria-label": t("load.pending"), "aria-busy": "true", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { "aria-hidden": "true", className: "twui-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "55%", height: 26 }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "30%", height: 12 }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-stack", style: { gap: 10, paddingTop: 16 }, children: [100, 94, 98, 72, 0, 100, 96, 84].map((width, i) => width ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: `${width}%`, height: 14 }, i) : /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { style: { height: 16 } }, i)) })
  ] }) });
}
function TeamIdentitySkeleton() {
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-team-header twui-loading-identity", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-team twui-nav-team-single", children: [
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "twui-nav-team-mark", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 30, height: 30 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-team-text", children: [
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("strong", { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "70%", height: 14 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("small", { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "35%", height: 12 }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-nav-collapse", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 16, height: 16 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-nav-expand", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 30, height: 30 }) })
  ] });
}
function NavAccountSkeleton() {
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-account twui-loading-identity", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-profile", children: [
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "twui-loading-avatar", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 30, height: 30 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-profile-text", children: [
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("strong", { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "65%", height: 14 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("small", { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "40%", height: 12 }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "twui-nav-settings", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "twui-loading-settings", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 16, height: 16 }) }) })
  ] });
}
function NavItemsSkeleton({ count = 5 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-loading-nav-items", "aria-hidden": "true", children: Array.from({ length: count }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "twui-nav-item", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "twui-loading-nav-icon", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 16, height: 16 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "twui-nav-label", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: 94 - i % 3 * 12, height: 14 }) })
  ] }, i)) });
}
function CardsSkeleton() {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "twui-artifact-grid", role: "status", "aria-label": t("load.pending"), "aria-busy": "true", children: [0, 1, 2].map((i) => /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { "aria-hidden": "true", className: "twui-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { height: 130 }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "65%", height: 16 }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Skeleton, { width: "45%", height: 12 })
  ] }) }, i)) });
}

// src/web/Artifacts.tsx
var import_react15 = require("react");
var import_jsx_runtime17 = require("react/jsx-runtime");
var teamPath = (team2) => `teams/${encodeURIComponent(team2)}`;
var artifactPath = (team2, id) => `${teamPath(team2)}/artifacts/${encodeURIComponent(id)}`;
var copyText = (text) => navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error("Clipboard unavailable"));
function TeamArtifacts({ state, team: team2, notify, view, onView, query = "", layoutTarget }) {
  const setView = onView;
  const [changes, setChanges] = (0, import_react15.useState)(0);
  const changed = () => setChanges((n) => n + 1);
  const consoleUrl = state.teams.find((x) => x.id === team2)?.consoleUrl;
  const person = (p) => ({ ...p, image: accountImage(p.image, state.server) });
  if (view.kind === "artifact") {
    const back = () => setView({ kind: "list", list: view.from });
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      ArtifactStage,
      {
        team: team2,
        id: view.id,
        consoleUrl,
        person,
        notify,
        back,
        onChanged: (deleted) => {
          changed();
          if (deleted) back();
        }
      },
      view.id
    );
  }
  if (view.kind === "sample") return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(SampleStage, { back: () => setView({ kind: "list", list: view.from }) });
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(ArtifactList, { state, team: team2, view, setView, query, layoutTarget, person, notify, onChanged: changed }, changes);
}
var LAYOUT_KEY = "artifacts.layout";
function useArtifactList(team2, list) {
  const key = `${team2}/${list}`;
  const request = (0, import_react15.useRef)(0);
  const [state, setState] = (0, import_react15.useState)(null);
  const [loading2, setLoading] = (0, import_react15.useState)(false);
  const [moreFailed, setMoreFailed] = (0, import_react15.useState)(false);
  const reload = (0, import_react15.useCallback)(async () => {
    const attempt = ++request.current;
    setMoreFailed(false);
    try {
      const page = await api.artifacts(team2, list);
      if (attempt === request.current) setState({ key, items: page.artifacts, next: page.next, counts: page.counts });
    } catch (error) {
      if (attempt === request.current) setState({ key, items: [], next: null, error });
    }
  }, [team2, list, key]);
  (0, import_react15.useEffect)(() => {
    void reload();
  }, [reload]);
  useResourceRefresh(reload, !loading2 && (state?.items.length ?? 0) <= 50);
  const current = state?.key === key ? state : null;
  const shown = current ?? (state?.key.startsWith(`${team2}/`) ? state : null);
  const more = async () => {
    if (!current?.next || loading2) return;
    setLoading(true);
    setMoreFailed(false);
    try {
      const page = await api.artifacts(team2, list, current.next);
      setState((previous) => previous === current ? { ...current, items: [...current.items, ...page.artifacts], next: page.next, counts: page.counts } : previous);
    } catch {
      setMoreFailed(true);
    } finally {
      setLoading(false);
    }
  };
  return { items: shown?.items, next: current?.next ?? null, counts: shown?.counts, error: current?.error, stale: !current && !!shown, loading: loading2, moreFailed, reload, more };
}
function HomeArtifacts({ state, team: team2, onView }) {
  const t = useT();
  const [lists, reload] = useRead(() => Promise.all([api.artifacts(team2, "mine"), api.artifacts(team2, "shared")]), [team2]);
  const shown = lists && [...lists[0].artifacts.map((artifact) => ({ artifact, list: "mine" })), ...lists[1].artifacts.map((artifact) => ({ artifact, list: "shared" }))].filter((entry, index, all) => all.findIndex((other) => other.artifact.id === entry.artifact.id) === index).sort((a, b) => b.artifact.updatedAt.localeCompare(a.artifact.updatedAt)).slice(0, 5);
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "twui-stack", "aria-labelledby": "teamwork-home-artifacts", children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      SectionTitle,
      {
        id: "teamwork-home-artifacts",
        title: t("artifacts.title"),
        note: lists && t("home.artifactCounts", { mine: lists[0].counts.mine, shared: lists[0].counts.shared }),
        action: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => onView({ kind: "list", list: "mine" }), children: t("home.allArtifacts") })
      }
    ),
    lists === void 0 && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(RowsSkeleton, { count: 2 }),
    lists === null && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("p", { className: "twui-muted", role: "alert", children: [
      t("artifacts.failed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
    ] }),
    shown && !shown.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t("artifacts.none") }),
    !!shown?.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "twui-home-table", children: shown.map(({ artifact, list }) => {
      const raw = artifact.updatedBy ?? artifact.owner;
      const by = { ...raw, image: accountImage(raw.image, state.server) };
      const name = personName(by) ?? t("inbox.someone");
      return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
        EntityRow,
        {
          icon: "shapes",
          title: artifact.title,
          onActivate: () => onView({ kind: "artifact", id: artifact.id, from: list }),
          meta: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Byline, { person: by, children: [
              name,
              " · ",
              t("artifacts.versionN", { n: artifact.currentVersion })
            ] }),
            artifact.via ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Byline, { person: { ...artifact.owner, image: accountImage(artifact.owner.image, state.server) }, children: [
              personName(artifact.owner) ?? t("inbox.someone"),
              " · ",
              t(artifact.via === "team" ? "artifacts.viaTeam" : "artifacts.viaYou")
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(SharingBadge, { t, sharing: artifact.sharing })
          ] }),
          time: ago(t, artifact.updatedAt)
        }
      ) }, artifact.id);
    }) })
  ] });
}
function ArtifactList({ state, team: team2, view, setView, query, layoutTarget, person, notify, onChanged }) {
  const t = useT();
  const [list, setList] = (0, import_react15.useState)(view.kind === "list" ? view.list : "mine");
  const listed = useArtifactList(team2, list);
  const [layout, setLayout] = (0, import_react15.useState)(() => {
    try {
      return localStorage.getItem(LAYOUT_KEY) === "grid" ? "grid" : "list";
    } catch {
      return "list";
    }
  });
  const chooseLayout = (next) => {
    setLayout(next);
    try {
      localStorage.setItem(LAYOUT_KEY, next);
    } catch {
    }
  };
  const items = listed.items ?? [];
  const words2 = query.trim().toLocaleLowerCase();
  const matching = words2 ? items.filter((a) => a.title.toLocaleLowerCase().includes(words2)) : items;
  const deleted = view.kind === "deleted";
  const tab = deleted ? "deleted" : list;
  const fresh = useAttention().get(team2)?.fresh.artifactShares;
  const shared = tab === "shared" && !listed.stale && !!listed.items && !listed.error;
  const summary = useSeenSummary(team2, "artifactShares", shared && !words2, tab === "shared");
  const title = (a) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-row-title", children: [
    shared && isNew(a.sharedAt, summary.seen) && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-info-dot", role: "img", "aria-label": t("artifacts.newShare") }),
    a.title
  ] });
  const count = (n) => n === void 0 || n === null ? {} : { count: n };
  const openArtifact = (a) => setView({ kind: "artifact", id: a.id, from: list });
  const via = (a) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Byline, { person: a.owner, children: [
    personName(a.owner) ?? t("inbox.someone"),
    " · ",
    t(a.via === "team" ? "artifacts.viaTeam" : "artifacts.viaYou")
  ] });
  const origin = (a) => a.via ? via(a) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(SharingBadge, { t, sharing: a.sharing });
  const updated = (a) => {
    const raw = a.updatedBy ?? a.owner;
    const by = { ...raw, image: accountImage(raw.image, state.server) };
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-updated", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(PersonAvatar, { id: by.id, name: by.name, image: by.image, size: 16 }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: by.name ?? (by.handle ? `@${by.handle}` : null) ?? t("inbox.someone") }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { children: [
        " · ",
        t("artifacts.versionN", { n: a.currentVersion })
      ] })
    ] });
  };
  const layoutControl = !deleted && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-layout", role: "radiogroup", "aria-label": t("artifacts.layout.label"), children: ["list", "grid"].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
    Button,
    {
      size: "sm",
      variant: "ghost",
      icon: mode === "list" ? "list" : "layoutGrid",
      role: "radio",
      "aria-checked": layout === mode,
      "aria-label": t(`artifacts.layout.${mode}`),
      title: t(`artifacts.layout.${mode}`),
      onClick: () => chooseLayout(mode)
    },
    mode
  )) });
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "twui-stack twui-artifacts", "aria-label": t("artifacts.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-tabs", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Tabs, { endAligned: "deleted", label: t("artifacts.lists"), value: tab, onChange: (id) => {
      if (id === "deleted") setView({ kind: "deleted" });
      else {
        setList(id);
        setView({ kind: "list", list: id });
      }
    }, items: [
      { id: "mine", label: t("artifacts.mine"), ...count(listed.counts?.mine) },
      { id: "shared", label: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
        t("artifacts.shared"),
        tab !== "shared" && !!fresh?.count && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-info-dot", role: "img", "aria-label": t("nav.shared", { count: fresh.count }) })
      ] }), ...count(listed.counts?.shared) },
      { id: "deleted", label: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Icon, { name: "archive", size: 14 }),
        t("artifacts.deletedTab")
      ] }) }
    ] }) }),
    layoutTarget === void 0 ? layoutControl : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Portal, { into: layoutTarget, children: layoutControl }),
    deleted ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(DeletedArtifacts, { team: team2, person, notify, onChanged }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
      !!summary.count && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { ref: summary.ref, className: "twui-subtle", children: t("nav.shared", { count: summary.count }) }),
      !listed.items && !listed.error && (layout === "grid" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(CardsSkeleton, {}) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(RowsSkeleton, {})),
      listed.error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("p", { className: "twui-muted", role: "alert", children: [
        t("artifacts.failed"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => void listed.reload(), children: t("common.retry") })
      ] }),
      listed.items?.length === 0 && !listed.error && !listed.stale && (list === "mine" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(FirstArtifact, { openSample: () => setView({ kind: "sample", from: list }), notify }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t(list === "shared" ? "artifacts.noneShared" : "artifacts.noneAll") })),
      !!items.length && !matching.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t("artifacts.noMatch") }),
      !!matching.length && layout === "list" && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "twui-artifact-list", "aria-busy": listed.stale, "data-stale": listed.stale || void 0, children: matching.map((a) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("button", { type: "button", className: "twui-artifact-row", onClick: () => openArtifact(a), children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-tile", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Icon, { name: "shapes", size: 18 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-row-main", children: [
          title(a),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-row-meta", children: [
            updated(a),
            origin(a)
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-time", children: ago(t, a.updatedAt) })
      ] }) }, a.id)) }),
      !!matching.length && layout === "grid" && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "twui-artifact-grid", "aria-busy": listed.stale, "data-stale": listed.stale || void 0, children: matching.map((a) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("button", { type: "button", className: "twui-artifact-card", onClick: () => openArtifact(a), children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Preview, { team: team2, artifact: a }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-card-copy", children: [
          title(a),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-row-meta", children: [
            updated(a),
            origin(a),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-time", children: ago(t, a.updatedAt) })
          ] })
        ] })
      ] }) }, a.id)) }),
      listed.moreFailed && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", role: "alert", children: t("artifacts.failed") }),
      listed.next && !query && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-more", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "secondary", busy: listed.loading, onClick: () => void listed.more(), children: t("artifacts.more") }) })
    ] })
  ] });
}
var PAGE_WIDTH = 1280;
function useFitScale(width) {
  const [box2, setBox] = (0, import_react15.useState)(null);
  const [scale, setScale] = (0, import_react15.useState)(0);
  (0, import_react15.useEffect)(() => {
    if (!box2) return;
    const fit = () => setScale(Math.min(1, (box2.clientWidth || width) / width));
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(box2);
    return () => observer.disconnect();
  }, [box2, width]);
  return { ref: setBox, box: box2, scale };
}
function Preview({ team: team2, artifact }) {
  const { ref, box: box2, scale } = useFitScale(PAGE_WIDTH);
  const [near, setNear] = (0, import_react15.useState)(false);
  (0, import_react15.useEffect)(() => {
    if (!box2 || near) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setNear(true);
    }, { rootMargin: "200px" });
    observer.observe(box2);
    return () => observer.disconnect();
  }, [box2, near]);
  const url = useArtifactFrame(team2, artifact.id, near ? artifact.currentVersion : void 0);
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { ref, className: "twui-artifact-preview", children: typeof url === "string" && scale > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
    "iframe",
    {
      title: artifact.title,
      src: url,
      sandbox: "allow-scripts",
      referrerPolicy: "no-referrer",
      loading: "lazy",
      tabIndex: -1,
      "aria-hidden": true,
      className: "twui-artifact-preview-frame",
      style: { width: PAGE_WIDTH + 20, height: PAGE_WIDTH / 1.6, transform: `scale(${scale})` }
    }
  ) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-preview-empty", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Icon, { name: "shapes", size: 32 }) }) });
}
function SharingBadge({ t, sharing }) {
  if (sharing !== "private" && sharing !== "members" && sharing !== "team") return null;
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Badge, { outline: true, children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Icon, { name: sharing === "private" ? "lock" : sharing === "members" ? "users" : "usersRound", size: 12 }),
    t(`artifacts.sharing.${sharing}`)
  ] });
}
function FirstArtifact({ openSample, notify }) {
  const t = useT();
  const agent = useAgent();
  const [copied, setCopied] = (0, import_react15.useState)("");
  const prompts = [t("artifacts.first.prompts.weekly"), t("artifacts.first.prompts.dashboard"), t("artifacts.first.prompts.diagram")];
  const { ref, scale } = useFitScale(880);
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-first", children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-first-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h2", { children: t("artifacts.first.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { children: t("artifacts.first.how") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ol", { className: "twui-artifact-first-steps", children: ["ask", "publish", "share"].map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: t("artifacts.first.step", { n: index + 1 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("strong", { children: t(`artifacts.first.steps.${step}`) })
    ] }, step)) }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-first-columns", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.first.try") }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "twui-artifact-prompts", children: prompts.map((prompt) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: prompt }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
            Button,
            {
              size: "sm",
              variant: "ghost",
              icon: copied === prompt ? "check" : "copy",
              "aria-label": t("artifacts.first.copy"),
              title: t("artifacts.first.copy"),
              onClick: () => void copyText(prompt).then(() => setCopied(prompt), () => notify(t("artifacts.actionFailed"), "danger"))
            }
          )
        ] }, prompt)) }),
        agent.start && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { icon: "messageSquare", onClick: () => agent.start(), children: t("artifacts.first.newSession") }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.first.sampleTitle") }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
          "button",
          {
            ref,
            type: "button",
            className: "twui-artifact-sample-preview",
            "aria-label": t("artifacts.first.sampleOpen"),
            onClick: openSample,
            style: { height: 520 * (scale || 0.5) },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                "iframe",
                {
                  title: t("artifacts.first.sample.title"),
                  sandbox: "",
                  tabIndex: -1,
                  "aria-hidden": true,
                  srcDoc: sampleArtifact(t),
                  style: { width: 880, height: 520, transform: `scale(${scale || 0.5})` }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: t("artifacts.first.sampleBadge") })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-subtle", children: t("artifacts.first.sampleNote") })
      ] })
    ] })
  ] });
}
function SampleStage({ back }) {
  const t = useT();
  const agent = useAgent();
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "twui-artifact-page", "aria-label": t("artifacts.first.sample.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("header", { className: "twui-artifact-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", icon: "arrowLeft", onClick: back, children: t("artifacts.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-divider", "aria-hidden": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h2", { className: "twui-artifact-title", children: t("artifacts.first.sample.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { children: t("artifacts.first.sampleBadge") })
      ] }),
      agent.start && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-actions", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", icon: "messageSquare", onClick: () => agent.start(), children: t("artifacts.first.newSession") }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-workspace", "data-rail": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-stage", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("iframe", { title: t("artifacts.first.sample.title"), sandbox: "", srcDoc: sampleArtifact(t), className: "twui-artifact-frame" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("aside", { className: "twui-artifact-rail", "aria-label": t("artifacts.first.sampleTitle"), children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.first.sampleTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t("artifacts.first.sampleNote") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.first.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t("artifacts.first.how") })
        ] })
      ] })
    ] })
  ] });
}
var escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function sampleArtifact(t) {
  const s = (key) => escapeHtml(t(`artifacts.first.sample.${key}`));
  const metric = (label, value) => `<div class="metric"><span>${s(label)}</span><strong>${value}</strong><small>${s("vsLast")}</small></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,sans-serif;color:#18181b;background:#fff}main{padding:30px 36px}header{margin-bottom:24px}h1{margin:0 0 5px;font-size:28px}header p{margin:0;color:#71717a}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.metric{display:flex;flex-direction:column;padding:16px;border:1px solid #e4e4e7;border-radius:10px}.metric span,.metric small{color:#71717a}.metric strong{font-size:28px}.metric small{color:#15803d}.card{margin-top:20px;padding:20px;border:1px solid #e4e4e7;border-radius:10px}.card h2{margin:0 0 12px;font-size:16px}.card ul{margin:0;padding-left:20px}.card li+li{margin-top:9px}footer{margin-top:20px;color:#a1a1aa;font-size:12px}
  </style></head><body><main><header><h1>${s("title")}</h1><p>${s("subtitle")}</p></header><div class="metrics">${metric("newTeams", "128")}${metric("retention", "41%")}${metric("conversion", "6.2%")}</div><section class="card"><h2>${s("highlights")}</h2><ul><li>${s("note1")}</li><li>${s("note2")}</li><li>${s("note3")}</li></ul></section><footer>${s("source")}</footer></main></body></html>`;
}
function DeletedArtifacts({ team: team2, person, notify, onChanged }) {
  const t = useT();
  const base2 = `${teamPath(team2)}/artifacts/deleted`;
  const [data, reload] = useRead(() => api.team("GET", base2), [base2]);
  const [busy, setBusy] = (0, import_react15.useState)("");
  const [query, setQuery] = (0, import_react15.useState)("");
  const matches2 = data?.artifacts.filter((row) => row.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) ?? [];
  useResourceRefresh(reload);
  const [purging, setPurging] = (0, import_react15.useState)();
  const act = async (p, purge) => {
    setBusy(p.id);
    try {
      if (purge) await api.team("DELETE", `${base2}/${encodeURIComponent(p.id)}`, { query: { revision: p.revision ?? "" } });
      else await api.team("POST", `${base2}/${encodeURIComponent(p.id)}/restore`);
      notify(t(purge ? "artifacts.deleted.purged" : "artifacts.deleted.restored", { title: p.title }));
      setPurging(void 0);
      reload();
      onChanged();
    } catch {
      notify(t("artifacts.actionFailed"), "danger");
    } finally {
      setBusy("");
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-archive-toolbar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t("artifacts.deleted.note") }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Input, { icon: "search", type: "search", value: query, onChange: (event) => setQuery(event.target.value), "aria-label": t("resource.search"), placeholder: t("resource.search") })
    ] }),
    data === void 0 && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(RowsSkeleton, { count: 2 }),
    data === null && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("p", { className: "twui-muted", children: [
      t("artifacts.loadFailed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
    ] }),
    data && !matches2.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t(query.trim() ? "empty.noMatch" : "artifacts.deleted.none") }),
    data && !!matches2.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-archive-list", children: matches2.map((p) => {
      const by = person(p.deletedBy);
      return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
        Item,
        {
          icon: "shapes",
          title: p.title,
          subtitle: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Byline, { person: by, children: [
            personName(by) ?? t("inbox.someone"),
            p.owner.id !== p.deletedBy.id && t("artifacts.deleted.owner", { name: personName(person(p.owner)) ?? "" }),
            ago(t, p.deletedAt)
          ].filter(Boolean).join(" · ") }),
          actions: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "secondary", icon: "restore", busy: busy === p.id && !purging, disabled: !!busy, onClick: () => void act(p, false), children: t("artifacts.deleted.restore") }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", icon: "trash", disabled: !!busy, onClick: () => setPurging(p), children: t("artifacts.deleted.purge") })
          ] })
        },
        p.id
      );
    }) }),
    purging && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      Confirm,
      {
        tone: "warning",
        confirmDanger: true,
        title: t("artifacts.deleted.purgeTitle", { title: purging.title }),
        description: t("artifacts.deleted.purgeConfirm"),
        confirmLabel: t("artifacts.deleted.purge"),
        cancelLabel: t("common.cancel"),
        busy: busy === purging.id,
        onConfirm: () => void act(purging, true),
        onCancel: () => setPurging(void 0)
      }
    )
  ] });
}
function useArtifactFrame(team2, id, n) {
  const [frame, setFrame] = (0, import_react15.useState)(null);
  (0, import_react15.useEffect)(() => {
    if (!n) return;
    let live = true;
    let timer2;
    const mint = async () => {
      try {
        const view = await api.artifactView(team2, id, n);
        if (!live) return;
        setFrame({ n, url: servedAddress(view) ?? false });
        timer2 = setTimeout(() => void mint(), Math.max(6e4, Date.parse(view.expiresAt) - Date.now() - 5 * 6e4));
      } catch {
        if (live) setFrame({ n, url: false });
      }
    };
    void mint();
    return () => {
      live = false;
      clearTimeout(timer2);
    };
  }, [team2, id, n]);
  return frame && frame.n === n ? frame.url : null;
}
function ArtifactFrame({ title, url }) {
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
    "iframe",
    {
      className: "twui-artifact-frame",
      title,
      src: url,
      referrerPolicy: "no-referrer",
      allow: "fullscreen",
      sandbox: "allow-scripts allow-popups allow-forms allow-modals allow-downloads"
    },
    url
  );
}
function Stage({ title, url }) {
  const t = useT();
  if (url === null) return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-stage-loading", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(DocumentSkeleton, {}) });
  if (url === false) return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted twui-artifact-stage-message", role: "alert", children: t("artifacts.noView") });
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(ArtifactFrame, { title, url });
}
function AgainstStage({ team: team2, id, title, n }) {
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Stage, { title, url: useArtifactFrame(team2, id, n) });
}
function ArtifactStage({ team: team2, id, consoleUrl, person, notify, back, onChanged }) {
  const t = useT();
  const agent = useAgent();
  const base2 = artifactPath(team2, id);
  const [artifact, setArtifact] = (0, import_react15.useState)();
  const [attempt, setAttempt] = (0, import_react15.useState)(0);
  (0, import_react15.useEffect)(() => {
    let live = true;
    api.team("GET", base2).then(
      (got) => {
        if (live) setArtifact(got);
      },
      (error) => {
        if (live) setArtifact(error instanceof TeamApiError && error.status === 404 ? "gone" : null);
      }
    );
    return () => {
      live = false;
    };
  }, [base2, attempt]);
  const reload = () => setAttempt((n) => n + 1);
  useResourceRefresh(reload);
  const [chosen, setChosen] = (0, import_react15.useState)();
  const [against, setAgainst] = (0, import_react15.useState)(null);
  const [rail, setRail] = (0, import_react15.useState)(true);
  const [acting, setActing] = (0, import_react15.useState)(false);
  const [sharing, setSharing] = (0, import_react15.useState)(false);
  const [deleting, setDeleting] = (0, import_react15.useState)();
  const consoleLink = consoleUrl && `${consoleUrl}/artifacts/${encodeURIComponent(id)}`;
  const requested = chosen ?? (artifact && artifact !== "gone" ? artifact.currentVersion : void 0);
  const view = useArtifactFrame(team2, id, requested);
  const act = async (run, deleted = false) => {
    setActing(true);
    try {
      await run();
      if (!deleted) reload();
      onChanged(deleted);
      return true;
    } catch {
      notify(t("artifacts.actionFailed"), "danger");
      return false;
    } finally {
      setActing(false);
    }
  };
  const backButton = /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", icon: "arrowLeft", onClick: back, children: t("artifacts.title") });
  if (artifact === void 0) return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "twui-artifact-page twui-artifact-page-message", children: [
    backButton,
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(DocumentSkeleton, {})
  ] });
  if (artifact === null || artifact === "gone") {
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "twui-artifact-page twui-artifact-page-message", children: [
      backButton,
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("p", { className: "twui-muted", role: "alert", children: [
        artifact === "gone" ? t("artifacts.unavailable") : t("artifacts.loadFailed"),
        artifact === null && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
      ] })
    ] });
  }
  const shown = chosen ?? artifact.currentVersion;
  const version = artifact.versions.find((v) => v.number === shown);
  const owner = person(artifact.owner);
  const sharingNow = artifact.sharing === "members" && artifact.members.length ? `${t("artifacts.share.membersLabel")} · ${artifact.members.length}` : t(`artifacts.share.${artifact.sharing}Label`);
  const copyLink = async () => {
    if (!consoleLink) return;
    try {
      await copyText(consoleLink);
      notify(t("artifacts.copied"));
    } catch {
      notify(t("artifacts.actionFailed"), "danger");
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "twui-artifact-page", "aria-label": artifact.title, children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("header", { className: "twui-artifact-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-heading", children: [
        backButton,
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-divider", "aria-hidden": "true" }),
        artifact.archived && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { outline: true, children: t("artifacts.deletedTab") }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h2", { className: "twui-artifact-title", children: artifact.access === "owner" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(TitleEditor, { title: artifact.title, onSave: (title) => void act(() => api.team("PATCH", base2, { body: { title } })) }) : artifact.title }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-muted twui-artifact-current-version", children: shown === artifact.currentVersion ? t("artifacts.latest", { n: shown }) : t("artifacts.versionN", { n: shown }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-actions", children: [
        artifact.access !== "reader" && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Button,
          {
            size: "sm",
            variant: "secondary",
            icon: artifact.sharing === "private" ? "lock" : artifact.sharing === "members" ? "users" : "usersRound",
            trailingIcon: "chevronDown",
            disabled: acting,
            title: artifact.access === "owner" ? t("artifacts.share") : t("artifacts.restrict"),
            "aria-label": `${artifact.access === "owner" ? t("artifacts.share") : t("artifacts.restrict")}: ${sharingNow}`,
            onClick: () => setSharing(true),
            children: sharingNow
          }
        ),
        consoleLink && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "secondary", icon: "copy", "aria-label": t("artifacts.copyLink"), title: t("artifacts.copyLink"), onClick: () => void copyLink() }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Button,
          {
            size: "sm",
            variant: "secondary",
            icon: "external",
            "aria-label": t("artifacts.openTab"),
            title: t("artifacts.openTab"),
            disabled: typeof view !== "string",
            onClick: () => {
              if (typeof view === "string") open(view);
            }
          }
        ),
        against !== null && !rail && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", icon: "columns", onClick: () => setAgainst(null), children: t("artifacts.stopCompare") }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Button,
          {
            size: "sm",
            variant: "ghost",
            icon: rail ? "panelRightClose" : "panelRightOpen",
            "aria-pressed": rail,
            "aria-label": t(rail ? "artifacts.hideRail" : "artifacts.showRail"),
            title: t(rail ? "artifacts.hideRail" : "artifacts.showRail"),
            onClick: () => setRail(!rail)
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-workspace", "data-rail": rail ? "" : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "twui-artifact-stage", "data-compare": against !== null ? "" : void 0, children: against === null ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Stage, { title: artifact.title, url: view }) : [against, shown].map((n, side) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-compare-pane", children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          "select",
          {
            className: "twui-input",
            "aria-label": t(side === 0 ? "artifacts.compareLeft" : "artifacts.compareRight"),
            value: n,
            onChange: (e) => side === 0 ? setAgainst(Number(e.target.value)) : setChosen(Number(e.target.value)),
            children: artifact.versions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("option", { value: v.number, children: t("artifacts.versionN", { n: v.number }) }, v.number))
          }
        ),
        side === 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(AgainstStage, { team: team2, id, title: artifact.title, n }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Stage, { title: artifact.title, url: view })
      ] }, side)) }),
      rail && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("aside", { className: "twui-artifact-rail", "aria-label": t("artifacts.provenance"), children: [
        version && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.provenance") }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Provenance, { t, version, person })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-section-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.versions") }),
            artifact.versions.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
              Button,
              {
                size: "sm",
                variant: "ghost",
                icon: "columns",
                "aria-pressed": against !== null,
                onClick: () => setAgainst(against === null ? (artifact.versions.find((v) => v.number < shown) ?? artifact.versions.find((v) => v.number !== shown)).number : null),
                children: against === null ? t("artifacts.compare") : t("artifacts.stopCompare")
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ol", { className: "twui-artifact-versions", children: artifact.versions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { "aria-current": v.number === shown, children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-timeline", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-artifact-dot" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("button", { type: "button", className: "twui-artifact-version", "aria-current": v.number === shown, onClick: () => setChosen(v.number), children: [
                /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-artifact-version-line", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("strong", { children: v.number === artifact.currentVersion ? t("artifacts.latest", { n: v.number }) : t("artifacts.versionN", { n: v.number }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "twui-subtle", children: [
                    personName(person(v.author)),
                    " · ",
                    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("time", { dateTime: v.createdAt, children: new Date(v.createdAt).toLocaleString(t.locale, { dateStyle: "medium", timeStyle: "short" }) })
                  ] })
                ] }),
                v.note && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-subtle", children: v.note })
              ] }),
              artifact.access === "owner" && v.number !== artifact.currentVersion && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                Button,
                {
                  size: "sm",
                  variant: "ghost",
                  icon: "restore",
                  disabled: acting,
                  onClick: () => void act(() => api.team("POST", `${base2}/versions/${v.number}/restore`).then(() => setChosen(void 0))),
                  children: t("artifacts.restore", { n: v.number })
                }
              )
            ] })
          ] }, v.number)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.readersTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(SharingBadge, { t, sharing: artifact.sharing }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Byline, { person: owner, children: t("artifacts.owner", { name: personName(owner) ?? "" }) })
          ] }),
          artifact.sharing === "members" && !!artifact.members.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", children: t("artifacts.readers", { names: artifact.members.map((m) => personName(person(m)) ?? "").join(", ") }) }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-subtle", children: t("artifacts.readersNote") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(ArtifactActivity, { base: base2, person }, `${artifact.title}/${artifact.sharing}/${artifact.members.length}/${artifact.currentVersion}`),
        artifact.access !== "reader" && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-artifact-delete-row", children: [
          artifact.archived ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", disabled: acting, onClick: () => void act(() => api.team("POST", `${teamPath(team2)}/artifacts/deleted/${encodeURIComponent(id)}/restore`)), children: t("artifacts.deleted.restore") }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", disabled: acting, onClick: () => void act(async () => {
            await api.team("POST", `${base2}/archive`);
            notify(t("artifacts.deletedTab"), "neutral", async () => {
              await api.team("POST", `${teamPath(team2)}/artifacts/deleted/${encodeURIComponent(id)}/restore`);
              onChanged(false);
            });
          }, true), children: t("resource.archive") }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", className: "twui-artifact-delete", icon: "trash", disabled: acting, onClick: () => setDeleting({ revision: artifact.revision }), children: t("artifacts.deleted.purge") })
        ] })
      ] })
    ] }),
    agent.start && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      Button,
      {
        className: "twui-kb-doc-ask",
        variant: "primary",
        icon: "bot",
        onClick: () => agent.start(`${t("agent.artifact", { title: artifact.title, id, version: shown })}

`),
        children: t("agent.ask")
      }
    ),
    sharing && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      ShareDialog,
      {
        team: team2,
        artifact,
        person,
        onClose: () => setSharing(false),
        onSaved: () => {
          setSharing(false);
          reload();
          onChanged(false);
        }
      }
    ),
    deleting && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      Confirm,
      {
        tone: "warning",
        confirmDanger: true,
        title: t("artifacts.deleted.purgeTitle", { title: artifact.title }),
        description: t("artifacts.deleted.purgeConfirm"),
        confirmLabel: t("artifacts.deleted.purge"),
        cancelLabel: t("common.cancel"),
        busy: acting,
        onConfirm: () => void act(() => api.team("DELETE", `${teamPath(team2)}/artifacts/permanent/${encodeURIComponent(id)}`, { query: { revision: deleting.revision ?? "" } }), true).then(() => setDeleting(void 0)),
        onCancel: () => setDeleting(void 0)
      }
    )
  ] });
}
function TitleEditor({ title, onSave }) {
  const t = useT();
  const [draft, setDraft] = (0, import_react15.useState)(null);
  const keep = (0, import_react15.useRef)(true);
  if (draft === null) {
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("button", { type: "button", title: t("artifacts.rename"), "aria-label": t("artifacts.renameTitle", { title }), onClick: () => {
      keep.current = true;
      setDraft(title);
    }, children: title });
  }
  const finish = () => {
    const next = draft.trim();
    setDraft(null);
    if (keep.current && next && next !== title) onSave(next);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
    Input,
    {
      autoFocus: true,
      value: draft,
      maxLength: 120,
      "aria-label": t("artifacts.rename"),
      onChange: (e) => setDraft(e.target.value),
      onFocus: (e) => e.target.select(),
      onBlur: finish,
      onKeyDown: (e) => {
        if (e.key === "Escape") keep.current = false;
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
      }
    }
  );
}
function Provenance({ t, version, person }) {
  const author = person(version.author);
  const name = personName(author) ?? t("inbox.someone");
  const agent = useAgent();
  const session = version.sessionId ? agent.session(version.sessionId) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Byline, { person: author, children: [
      version.actor === "agent" && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Icon, { name: "bot", size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("strong", { children: version.actor === "agent" ? t("artifacts.madeBy", { name }) : name })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-subtle", children: [
      version.computer && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
        t("artifacts.onComputer", { computer: version.computer }),
        " · "
      ] }),
      ago(t, version.createdAt)
    ] }),
    version.note && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("p", { className: "twui-artifact-note", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-subtle", children: t("artifacts.whatChanged") }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("br", {}),
      version.note
    ] }),
    session && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("button", { type: "button", className: "twui-link twui-artifact-session-link", onClick: session.open, children: t("artifacts.openSessionLink") })
  ] });
}
function ArtifactActivity({ base: base2, person }) {
  const t = useT();
  const [data] = useRead(() => api.team("GET", `${base2}/activity`), [base2]);
  if (!data || !data.entries.length) return null;
  const what = (a) => {
    const known = ["renamed", "sharing", "deleted", "restored"];
    return known.includes(a.action) ? t(`artifacts.activity.${a.action}`, { before: a.before, after: a.after }) : t("artifacts.activity.other", { action: a.action });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { children: t("artifacts.activity.title") }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ol", { className: "twui-artifact-versions", children: data.entries.map((a) => {
      const by = person(a.by);
      return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "aria-hidden": "true", children: a.actor === "agent" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Icon, { name: "bot", size: 14 }) : null }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { children: what(a) }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-subtle", children: [
            a.actor === "agent" ? t("artifacts.madeBy", { name: personName(by) ?? t("inbox.someone") }) : personName(by),
            (a.computer || a.actor === "agent" && a.sessionId) && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
              " · ",
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(AgentSource, { sessionId: a.actor === "agent" ? a.sessionId : "", computer: a.computer })
            ] }),
            " · ",
            ago(t, a.createdAt)
          ] })
        ] })
      ] }, a.id);
    }) })
  ] });
}
function ShareDialog({ team: team2, artifact, person, onClose, onSaved }) {
  const t = useT();
  const narrowing = artifact.access === "admin";
  const [members] = useRead(() => api.team("GET", teamPath(team2)).then((x) => x.members), [team2]);
  const [mode, setMode] = (0, import_react15.useState)(artifact.sharing);
  const [picked, setPicked] = (0, import_react15.useState)(artifact.members.map((m) => m.id));
  const [query, setQuery] = (0, import_react15.useState)("");
  const [busy, setBusy] = (0, import_react15.useState)(false);
  const [failed, setFailed] = (0, import_react15.useState)();
  const before = (0, import_react15.useMemo)(() => new Set(artifact.members.map((m) => m.id)), [artifact.members]);
  const allowed = (id) => id !== artifact.owner.id && (!narrowing || artifact.sharing === "team" || before.has(id));
  const available = (m) => !narrowing || m === "private" || m === artifact.sharing || m === "members" && artifact.sharing === "team";
  const name = (id) => {
    const m = members?.find((x) => x.userId === id);
    const p = m ? { id: m.userId, name: m.name ?? null, handle: m.handle, image: m.image } : artifact.members.find((x) => x.id === id);
    return (p && personName(person(p))) ?? id;
  };
  const words2 = query.trim().toLocaleLowerCase();
  const matches2 = (members ?? []).filter((m) => allowed(m.userId) && !picked.includes(m.userId) && (!words2 || `${m.name ?? ""} ${m.handle}`.toLocaleLowerCase().includes(words2))).slice(0, 20);
  const save = async () => {
    setBusy(true);
    setFailed(void 0);
    try {
      await api.team("PUT", `${artifactPath(team2, artifact.id)}/sharing`, { body: mode === "members" ? { mode, members: picked } : { mode } });
      onSaved();
    } catch (error) {
      const code2 = error instanceof TeamApiError ? error.code : "";
      setFailed(code2 === "artifact_sharing_widened" ? t("artifacts.share.widened") : code2 === "artifact_member_not_in_team" ? t("artifacts.share.notInTeam") : t("artifacts.share.failed"));
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
    Confirm,
    {
      title: t(narrowing ? "artifacts.share.restrictTitle" : "artifacts.share.title", { title: artifact.title }),
      description: t(narrowing ? "artifacts.share.restrictNote" : "artifacts.share.note"),
      confirmLabel: t("artifacts.share.save"),
      cancelLabel: t("common.cancel"),
      busy,
      onConfirm: () => {
        if (mode === "members" && !picked.length) setFailed(t("artifacts.share.pickSomeone"));
        else void save();
      },
      onCancel: onClose,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("fieldset", { className: "twui-artifact-pick", children: ["private", "members", "team"].filter(available).map((m) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("label", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("input", { type: "radio", name: "teamwork-artifact-sharing", checked: mode === m, onChange: () => setMode(m) }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("strong", { children: t(`artifacts.share.${m}Label`) }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("br", {}),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "twui-subtle", children: t(`artifacts.share.${m}Note`) })
          ] })
        ] }, m)) }),
        mode === "members" && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "twui-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Input, { icon: "search", value: query, onChange: (e) => setQuery(e.target.value), placeholder: t("artifacts.share.find"), "aria-label": t("artifacts.share.find") }),
          members === void 0 && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(RowsSkeleton, { count: 2 }),
          !!matches2.length && words2 && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "twui-artifact-people", children: matches2.map((m) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: name(m.userId) }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", icon: "plus", "aria-label": t("artifacts.share.add", { name: name(m.userId) }), onClick: () => {
              setPicked([...picked, m.userId]);
              setQuery("");
            } })
          ] }, m.userId)) }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "twui-artifact-people", children: picked.map((id) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: name(id) }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button, { size: "sm", variant: "ghost", icon: "close", "aria-label": t("artifacts.share.remove", { name: name(id) }), onClick: () => setPicked(picked.filter((x) => x !== id)) })
          ] }, id)) })
        ] }),
        failed && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "twui-muted", role: "alert", children: failed })
      ]
    }
  );
}

// src/web/Knowledge.tsx
var import_react18 = require("react");

// ../../home/kerwin/code/dsh-teamwork/dsh-teamwork/vendor/knowledge-ui/dist/format.js
var FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)(?:\r?\n)*/;
function splitFrontMatter(text) {
  const match = FRONT_MATTER.exec(text);
  return match ? { frontMatter: match[0], body: text.slice(match[0].length) } : { frontMatter: "", body: text };
}
function parseWikiTarget(raw) {
  const bar = raw.indexOf("|");
  const target = bar === -1 ? raw : raw.slice(0, bar);
  const alias = bar === -1 ? "" : raw.slice(bar + 1).trim();
  const hash = target.indexOf("#");
  const title = (hash === -1 ? target : target.slice(0, hash)).trim();
  const heading = hash === -1 ? "" : target.slice(hash + 1).trim();
  return { title, heading, label: alias || (heading ? title ? `${title} › ${heading}` : heading : title) };
}
function headingSlug(text) {
  return text.trim().toLowerCase().replace(/\s+/g, "-");
}
var FORMATTING_NOTE = "Formatting";
function planSave(stored, normalised, edited, note) {
  if (edited === stored) return [];
  if (normalised === stored) return [{ text: edited, note }];
  if (edited === normalised) return [{ text: normalised, note: FORMATTING_NOTE }];
  return [
    { text: normalised, note: FORMATTING_NOTE },
    { text: edited, note }
  ];
}
var ATTACHMENT_EXTENSIONS = /* @__PURE__ */ new Set(["png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "pdf", "txt", "csv", "json", "docx", "xlsx", "pptx", "zip"]);
var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set(["png", "jpg", "jpeg", "gif", "webp", "avif", "svg"]);
var MAX_ATTACHMENT = 20 << 20;
var extension = (name) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};
function splitLeadingTitle(body, title) {
  const match = /^(\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\r?\n|$)(?:[ \t]*\r?\n)*)/.exec(body);
  if (!match || match[2].trim() !== title.trim()) return { lead: "", rest: body };
  return { lead: match[1], rest: body.slice(match[1].length) };
}
function isAttachmentName(name) {
  return ATTACHMENT_EXTENSIONS.has(extension(name.trim()));
}
function isImageName(name) {
  return IMAGE_EXTENSIONS.has(extension(name.trim()));
}
function attachmentNameOf(fileName) {
  return fileName.replace(/[[\]|#^/\\\u0000-\u001f\u007f]/g, "-").trim();
}
function pastedName(at, ext) {
  const p = (n) => String(n).padStart(2, "0");
  return `Pasted image ${at.getFullYear()}${p(at.getMonth() + 1)}${p(at.getDate())}${p(at.getHours())}${p(at.getMinutes())}${p(at.getSeconds())}.${ext}`;
}
function suggestAttachmentName(name, taken) {
  const used = new Set(taken);
  used.add(name);
  const dot = name.lastIndexOf(".");
  const stem = (dot > 0 ? name.slice(0, dot) : name).replace(/ \(\d+\)$/, "");
  const ext = dot > 0 ? name.slice(dot) : "";
  for (let n = 2; ; n++) {
    const next = `${stem} (${n})${ext}`;
    if (!used.has(next)) return next;
  }
}
function fillTemplate(text, title, today) {
  const p = (n) => String(n).padStart(2, "0");
  const date = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`;
  return text.replace(/\{\{\s*(title|date)\s*\}\}/g, (_m, key) => key === "title" ? title : date);
}
function readableLine(line, nameOf2) {
  return line.replace(/@\[([^\]\n]*)\]\(([\w-]+)\)/g, (_m, name, id) => `@${nameOf2(id) ?? name}`).replace(/!?\[\[([^[\]\n]+)\]\]/g, (_m, raw) => parseWikiTarget(raw).label || raw);
}
var matches = (title, query) => title.toLocaleLowerCase().includes(query);
function nestSpace(space, query = "") {
  const q = query.trim().toLocaleLowerCase();
  const ids = new Set(space.folders.map((f) => f.id));
  const build = (parentId, seen) => space.folders.filter((f) => (parentId === "" ? f.parentId === "" || !ids.has(f.parentId) : f.parentId === parentId) && !seen.has(f.id)).map((folder) => {
    const inner = new Set(seen).add(folder.id);
    return { folder, folders: build(folder.id, inner), documents: space.documents.filter((d) => d.folderId === folder.id && (!q || matches(d.title, q))) };
  }).filter((node) => !q || node.documents.length > 0 || node.folders.length > 0);
  return {
    space,
    folders: build("", /* @__PURE__ */ new Set()),
    documents: space.documents.filter((d) => (d.folderId === "" || !ids.has(d.folderId)) && (!q || matches(d.title, q)))
  };
}
function folderPaths(space) {
  const out = [];
  const walk = (nodes, path) => {
    for (const node of nodes) {
      const here = [...path, node.folder.name];
      out.push({ id: node.folder.id, path: here });
      walk(node.folders, here);
    }
  };
  walk(nestSpace(space).folders, []);
  return out;
}
function findDocument(tree, documentId) {
  for (const space of tree.spaces) {
    const document2 = space.documents.find((d) => d.id === documentId);
    if (document2) return { space, document: document2 };
  }
  return null;
}
function resolveWikiLink(tree, raw, from) {
  const target = parseWikiTarget(raw);
  const anchor = target.heading ? headingSlug(target.heading) : "";
  if (!target.title) return target.heading ? { documentId: from.documentId, anchor, label: target.label } : null;
  const all = tree.spaces.flatMap((space) => space.documents.map((document2) => ({ space, document: document2 })));
  const lower = target.title.toLocaleLowerCase();
  for (const same of [(t) => t === target.title, (t) => t.toLocaleLowerCase() === lower]) {
    const found2 = all.filter((c) => same(c.document.title));
    if (found2.length > 0) {
      const pick = found2.find((c) => c.space.id === from.spaceId) ?? found2[0];
      return { documentId: pick.document.id, anchor, label: target.label };
    }
  }
  return null;
}

// src/web/knowledge/load.ts
var import_react16 = require("react");
var loading;
var server = "";
function setKnowledgeServer(endpoint) {
  server = endpoint.replace(/\/+$/, "");
}
function loadKnowledge() {
  loading ?? (loading = (async () => {
    if (typeof require === "undefined" || typeof require.async !== "function") throw new Error("This DSH cannot load the knowledge editor.");
    const chunk = await require.async("./client.knowledge.js");
    chunk.setup({
      loadMermaid: async () => (await require.async("./client.mermaid.js")).default,
      coverUrl: (id) => `${server}/knowledge-covers/${encodeURIComponent(id)}.svg`
    });
    return chunk;
  })());
  loading.catch(() => {
    loading = void 0;
  });
  return loading;
}
function useKnowledge() {
  const [chunk, setChunk] = (0, import_react16.useState)();
  (0, import_react16.useEffect)(() => {
    let live = true;
    loadKnowledge().then((got) => {
      if (live) setChunk(got);
    }, () => {
      if (live) setChunk(null);
    });
    return () => {
      live = false;
    };
  }, []);
  return chunk;
}

// src/web/KnowledgeEdit.tsx
var import_react17 = require("react");
var import_jsx_runtime18 = require("react/jsx-runtime");
var CODES = {
  knowledge_stale: "kb.err.stale",
  knowledge_name_taken: "kb.err.nameTaken",
  knowledge_folder_not_empty: "kb.err.folderNotEmpty",
  knowledge_too_large: "kb.err.tooLarge",
  knowledge_team_full: "kb.err.teamFull",
  knowledge_not_editor: "kb.err.notEditor",
  knowledge_not_author: "kb.err.notAuthor",
  knowledge_not_found: "kb.unavailable",
  knowledge_proposal_decided: "kb.err.decided",
  knowledge_owner_not_editor: "kb.err.ownerNotEditor",
  knowledge_member_not_in_team: "kb.err.notInTeam",
  knowledge_comment_reply: "kb.err.commentReply",
  knowledge_storage_unavailable: "kb.err.storage",
  invalid_request: "kb.err.invalid"
};
function failure(t, error) {
  if (error instanceof TeamApiError) return t(CODES[error.code] ?? "artifacts.actionFailed");
  if (error instanceof HostUnreachable) return t("kb.err.offline");
  return error instanceof Error && error.message ? error.message : t("artifacts.actionFailed");
}
var composing = (e) => e.nativeEvent.isComposing || e.keyCode === 229;
function useAct(notify) {
  const t = useT();
  const [busy, setBusy] = (0, import_react17.useState)("");
  const act = async (id, run, done) => {
    setBusy(id);
    try {
      await run();
      if (done) notify(done);
      return true;
    } catch (error) {
      notify(failure(t, error), "danger");
      return false;
    } finally {
      setBusy("");
    }
  };
  return { busy, act };
}
var DRAFT_AFTER = 800;
var SAVE_AFTER = 6e4;
var SAVE_KEYS = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘S" : "Ctrl+S";
var draftKey = (team2, id) => `teamwork.knowledge.draft.${team2}.${id}`;
function readDraft(team2, id) {
  try {
    const got = JSON.parse(localStorage.getItem(draftKey(team2, id)) ?? "null");
    return got && typeof got.text === "string" && typeof got.base === "number" ? got : null;
  } catch {
    return null;
  }
}
function keepDraft(team2, id, draft) {
  try {
    localStorage.setItem(draftKey(team2, id), JSON.stringify(draft));
  } catch {
  }
}
function forgetDraft(team2, id) {
  try {
    localStorage.removeItem(draftKey(team2, id));
  } catch {
  }
}
function draftMode(team2, id) {
  const draft = readDraft(team2, id);
  return draft ? draft.proposing ? "propose" : "edit" : null;
}
function partsOf(text, title) {
  const { frontMatter, body } = splitFrontMatter(text);
  const { lead, rest } = splitLeadingTitle(body, title);
  return { frontMatter, lead, body: rest };
}
function DocumentEditor(props) {
  const { team: team2, kui, doc, path, proposing, notify, onSaved, onClose } = props;
  const t = useT();
  const editor = (0, import_react17.useRef)(null);
  const [start] = (0, import_react17.useState)(() => {
    let draft = readDraft(team2, doc.id);
    if (draft && draft.text === doc.text) {
      forgetDraft(team2, doc.id);
      draft = null;
    }
    const text = draft && draft.text !== doc.text ? draft.text : doc.text;
    return { parts: partsOf(text, doc.title), restored: text !== doc.text, conflict: !!draft && draft.text !== doc.text && draft.base !== doc.version, base: draft?.base ?? doc.version };
  });
  const saved = (0, import_react17.useRef)({ base: start.conflict ? start.base : doc.version, stored: doc.text, normalised: void 0 });
  const [front, setFront] = (0, import_react17.useState)(start.parts.frontMatter);
  const frontNow = (0, import_react17.useRef)(front);
  frontNow.current = front;
  const [status, setStatus] = (0, import_react17.useState)(start.restored ? "dirty" : "saved");
  const [conflict, setConflict] = (0, import_react17.useState)(start.conflict ? { current: doc, mine: doc.text } : null);
  const conflictNow = (0, import_react17.useRef)(conflict);
  conflictNow.current = conflict;
  const [comparing, setComparing] = (0, import_react17.useState)(false);
  const [note, setNote] = (0, import_react17.useState)("");
  const [sending, setSending] = (0, import_react17.useState)(false);
  const [uploading, setUploading] = (0, import_react17.useState)(0);
  const [attached, setAttached] = (0, import_react17.useState)([]);
  const picker = (0, import_react17.useRef)(null);
  const last = (0, import_react17.useRef)(null);
  const mine = () => {
    try {
      const body = editor.current?.markdown();
      if (body !== void 0) last.current = body;
    } catch {
    }
    return frontNow.current + start.parts.lead + (last.current ?? start.parts.body);
  };
  const unchanged = (text) => text === saved.current.stored || text === saved.current.normalised;
  const syncCopy = () => {
    void api.syncKnowledge().catch(() => notify(t("knowledge.failedTitle"), "danger"));
  };
  const writeDraft = () => {
    const text = mine();
    if (unchanged(text)) {
      forgetDraft(team2, doc.id);
      if (!committing.current) setStatus("saved");
    } else {
      keepDraft(team2, doc.id, { base: saved.current.base, text, proposing });
    }
  };
  const idle = (0, import_react17.useRef)(void 0);
  const drafting = (0, import_react17.useRef)(void 0);
  const committing = (0, import_react17.useRef)(null);
  const changed = () => {
    setStatus("dirty");
    clearTimeout(drafting.current);
    drafting.current = setTimeout(writeDraft, DRAFT_AFTER);
    if (proposing) return;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => void commit(), SAVE_AFTER);
  };
  function commit() {
    if (committing.current) return committing.current.then(() => commit());
    const run = async () => {
      clearTimeout(idle.current);
      if (proposing || conflictNow.current) return false;
      const edited = mine();
      if (unchanged(edited)) {
        forgetDraft(team2, doc.id);
        setStatus("saved");
        return true;
      }
      setStatus("saving");
      try {
        const now = saved.current;
        let base2 = now.base;
        for (const step of planSave(now.stored, now.normalised ?? now.stored, edited, t("kb.edit.autoNote")))
          base2 = (await api.team("POST", `${path}/versions`, { body: { baseVersion: base2, text: step.text, note: step.note } })).currentVersion;
        saved.current = { base: base2, stored: edited, normalised: edited };
        forgetDraft(team2, doc.id);
        setStatus(mine() === edited ? "saved" : "dirty");
        onSaved();
        syncCopy();
        return true;
      } catch (error) {
        setStatus("dirty");
        keepDraft(team2, doc.id, { base: saved.current.base, text: edited, proposing });
        if (error instanceof TeamApiError && error.code === "knowledge_stale") await showConflict(edited);
        else notify(failure(t, error), "danger");
        return false;
      }
    };
    committing.current = run().finally(() => {
      committing.current = null;
    });
    return committing.current;
  }
  async function showConflict(edited) {
    try {
      const latest = await api.team("GET", path);
      setConflict({ current: latest, mine: edited });
      setComparing(false);
    } catch (error) {
      notify(failure(t, error), "danger");
    }
  }
  async function propose() {
    const edited = mine();
    if (unchanged(edited)) {
      notify(t("kb.edit.nothing"));
      return;
    }
    setSending(true);
    try {
      await api.team("POST", `${path}/proposals`, { body: { baseVersion: saved.current.base, text: edited, note: note.trim() } });
      forgetDraft(team2, doc.id);
      notify(t("kb.edit.proposed"));
      onSaved();
      onClose();
    } catch (error) {
      keepDraft(team2, doc.id, { base: saved.current.base, text: edited, proposing });
      if (error instanceof TeamApiError && error.code === "knowledge_stale") await showConflict(edited);
      else notify(failure(t, error), "danger");
    } finally {
      setSending(false);
    }
  }
  function rebase() {
    if (!conflict) return;
    saved.current = { base: conflict.current.version, stored: conflict.current.text, normalised: void 0 };
    conflictNow.current = null;
    setConflict(null);
    keepDraft(team2, doc.id, { base: conflict.current.version, text: mine(), proposing });
    if (!proposing) void commit();
  }
  function discard() {
    clearTimeout(idle.current);
    clearTimeout(drafting.current);
    forgetDraft(team2, doc.id);
    saved.current = { ...saved.current, stored: mine() };
    onSaved();
    onClose();
  }
  const [giving, setGiving] = (0, import_react17.useState)(false);
  function done() {
    if (unchanged(mine())) onClose();
    else setGiving(true);
  }
  (0, import_react17.useEffect)(() => {
    const keys = (event) => {
      if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey) || event.altKey) return;
      event.preventDefault();
      if (!proposing) void commit();
    };
    const leaving = () => writeDraft();
    window.addEventListener("keydown", keys);
    window.addEventListener("beforeunload", leaving);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("beforeunload", leaving);
    };
  });
  (0, import_react17.useLayoutEffect)(() => () => {
    clearTimeout(idle.current);
    clearTimeout(drafting.current);
    const text = mine();
    if (unchanged(text)) {
      if (!committing.current) forgetDraft(team2, doc.id);
      return;
    }
    keepDraft(team2, doc.id, { base: saved.current.base, text, proposing });
    if (!proposing) void commit();
  }, []);
  async function attach(files, pasted, place2 = true) {
    const names = [];
    setUploading((n) => n + files.length);
    try {
      for (const file of files) {
        let name = pasted && file.type.startsWith("image/") ? pastedName(/* @__PURE__ */ new Date(), file.type.slice(6).replace("jpeg", "jpg").replace("svg+xml", "svg")) : attachmentNameOf(file.name);
        if (!isAttachmentName(name)) {
          notify(t("kb.attach.type", { name: name || file.name }), "danger");
          continue;
        }
        if (file.size > MAX_ATTACHMENT) {
          notify(t("kb.attach.tooLarge", { name }), "danger");
          continue;
        }
        const taken = new Set([...doc.attachments, ...attached].map((a) => a.name));
        for (let tries = 0; ; tries++) {
          try {
            const got = await api.attachKnowledge(team2, doc.id, new File([file], name, { type: file.type }));
            setAttached((list) => [...list, { name: got.name, size: got.size }]);
            props.onAttached({ name: got.name, size: got.size });
            names.push(got.name);
            if (place2) editor.current?.insert(got.name, isImageName(got.name));
            break;
          } catch (error) {
            if (error instanceof TeamApiError && error.code === "knowledge_name_taken" && tries < 20) {
              taken.add(name);
              name = suggestAttachmentName(name, taken);
              continue;
            }
            notify(`${name}: ${failure(t, error)}`, "danger");
            break;
          }
        }
      }
      if (names.length) syncCopy();
    } finally {
      setUploading((n) => n - files.length);
      editor.current?.redraw();
    }
    return names;
  }
  const setFrontMatter = (next) => {
    frontNow.current = next;
    setFront(next);
    changed();
  };
  const uploadCover = (file) => void attach([file], false, false).then(([name]) => {
    if (!name) return;
    const next = props.kui.withCover(frontNow.current, name);
    if (next !== null) setFrontMatter(next);
  });
  const mentionable = (0, import_react17.useMemo)(() => props.members.map((m) => ({ id: m.userId, name: m.name || m.handle, detail: `@${m.handle}` })), [props.members]);
  const locale = t.locale === "zh-CN" ? "zh-CN" : "en";
  const statusWord = proposing ? t("kb.edit.proposing") : status === "saving" ? t("kb.edit.saving") : status === "dirty" ? t("kb.edit.unsaved") : t("kb.edit.saved");
  const theirs = conflict && partsOf(conflict.current.text, doc.title).body;
  const state = /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "twui-kb-savestate", role: "status", children: [
    !!uploading && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.attach.uploading") }),
    status === "dirty" && !conflict ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Button, { size: "sm", variant: "secondary", onClick: () => void commit(), title: t("kb.edit.saveNow"), "aria-keyshortcuts": "Control+S Meta+S", children: [
      t("kb.edit.save"),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("kbd", { className: "twui-kbd", children: SAVE_KEYS })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: conflict ? t("kb.edit.unsaved") : status === "saving" ? t("kb.edit.saving") : t("kb.edit.saved") })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Portal, { into: props.topSlot, children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      kui.EditTop,
      {
        locale,
        frontMatter: front,
        coverImage: props.coverImage,
        members: props.members,
        uploading: !!uploading,
        onChange: setFrontMatter,
        onUpload: uploadCover,
        children: props.heading
      }
    ) }),
    props.inPlace && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Portal, { into: props.statusSlot, children: state }),
    start.restored && props.inPlace && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-subtle", children: t("kb.edit.restored") }),
    !props.inPlace && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-editbar", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Badge, { tone: proposing ? "accent" : status === "saved" ? "success" : "neutral", outline: true, children: statusWord }),
      start.restored && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.edit.restored") }),
      !!uploading && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.attach.uploading") }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "twui-kb-editbar-actions", children: [
        !proposing && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "secondary", busy: status === "saving", disabled: status === "saved" || !!conflict, onClick: () => void commit(), children: t("kb.edit.saveNow") }),
        proposing && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", onClick: done, children: t("common.cancel") })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("input", { ref: picker, type: "file", multiple: true, hidden: true, onChange: (e) => {
      const files = [...e.target.files ?? []];
      e.target.value = "";
      if (files.length) void attach(files, false);
    } }),
    conflict && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-conflict", role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Icon, { name: "alert", size: 14 }),
        " ",
        t("kb.edit.conflict", { n: conflict.current.version })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-editbar-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", "aria-pressed": comparing, onClick: () => setComparing((v) => !v), children: t("kb.edit.compare") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "primary", onClick: rebase, children: t(proposing ? "kb.edit.rebasePropose" : "kb.edit.rebase") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", onClick: discard, children: t("kb.edit.discard") })
      ] }),
      comparing && theirs !== null && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        kui.Diff,
        {
          locale,
          before: theirs,
          after: partsOf(mine(), doc.title).body,
          beforeLabel: t("kb.versionN", { n: conflict.current.version }),
          afterLabel: t("kb.edit.mine")
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "twui-kb-text", "data-editing": "", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      kui.Editor,
      {
        ref: editor,
        locale,
        body: start.parts.body,
        resolve: props.resolve,
        attachment: props.attachment,
        member: props.member,
        onNavigate: props.onNavigate,
        label: doc.title,
        members: mentionable,
        documents: props.documents,
        onReady: (normalised) => {
          var _a;
          (_a = saved.current).normalised ?? (_a.normalised = start.restored ? void 0 : start.parts.frontMatter + start.parts.lead + normalised);
        },
        onChange: changed,
        onFiles: (files, pasted) => void attach(files, pasted),
        onAttach: () => picker.current?.click(),
        onComment: props.onComment,
        onCopyHeading: props.onCopyHeading
      }
    ) }),
    proposing && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-propose", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Input, { value: note, maxLength: 200, placeholder: t("kb.edit.notePlaceholder"), "aria-label": t("kb.edit.note"), onChange: (e) => setNote(e.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "primary", busy: sending, disabled: !note.trim() || !!conflict, onClick: () => void propose(), children: t("kb.edit.send") })
    ] }),
    giving && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      Confirm,
      {
        tone: "warning",
        title: t("kb.edit.giveUpTitle"),
        description: t("kb.edit.giveUpNote"),
        confirmLabel: t("kb.edit.discard"),
        cancelLabel: t("kb.edit.keepEditing"),
        onConfirm: () => {
          setGiving(false);
          discard();
        },
        onCancel: () => setGiving(false)
      }
    )
  ] });
}
function threadsOf(comments) {
  const replies = /* @__PURE__ */ new Map();
  for (const c of comments) if (c.parentId) replies.set(c.parentId, [...replies.get(c.parentId) ?? [], c]);
  return comments.filter((c) => !c.parentId).map((head) => ({ head, replies: replies.get(head.id) ?? [] }));
}
function useComments(path) {
  const [data, reload] = useRead(() => api.team("GET", `${path}/comments`).then((x) => x.comments), [path]);
  const threads = (0, import_react17.useMemo)(() => data ? threadsOf(data) : [], [data]);
  const marks = (0, import_react17.useMemo)(() => threads.filter((x) => !x.head.resolvedAt).map((x) => ({ id: x.head.id, quote: x.head.quote })), [threads]);
  return { data, threads, marks, reload };
}
function CommentsRail({ path, version, threads, failed, reload, quote, onQuoteDone, active, onActive, person, notify }) {
  const t = useT();
  const { busy, act } = useAct(notify);
  const [body, setBody] = (0, import_react17.useState)("");
  const [showResolved, setShowResolved] = (0, import_react17.useState)(false);
  const base2 = path.replace(/\/documents\/[^/]+$/, "");
  const open2 = threads.filter((x) => !x.head.resolvedAt);
  const resolved = threads.filter((x) => x.head.resolvedAt);
  const post = (input) => act("post", () => api.team("POST", `${path}/comments`, { body: { ...input, version } }).then(reload));
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("section", { className: "twui-kb-comments", "aria-label": t("kb.comments.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("h3", { children: [
      t("kb.comments.title"),
      " ",
      !!open2.length && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: open2.length })
    ] }),
    failed && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "twui-muted", children: [
      t("kb.loadFailed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
    ] }),
    quote && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-thread", "data-new": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("blockquote", { children: quote.quote }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("textarea", { className: "twui-input", rows: 3, maxLength: 4e3, autoFocus: true, value: body, placeholder: t("kb.comments.placeholder"), "aria-label": t("kb.comments.new"), onChange: (e) => setBody(e.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-editbar-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => {
          setBody("");
          onQuoteDone();
        }, children: t("common.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          Button,
          {
            size: "sm",
            variant: "primary",
            busy: busy === "post",
            disabled: !body.trim(),
            onClick: () => void post({ parentId: "", quote: quote.quote, anchor: quote.anchor, body: body.trim() }).then((ok) => {
              if (ok) {
                setBody("");
                onQuoteDone();
              }
            }),
            children: t("kb.comments.post")
          }
        )
      ] })
    ] }),
    !quote && !threads.length && !failed && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-subtle", children: t("kb.comments.none") }),
    open2.map((x) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      ThreadView,
      {
        thread: x,
        active: x.head.id === active,
        onActive,
        person,
        busy,
        reply: (text) => post({ parentId: x.head.id, quote: "", anchor: "", body: text }),
        resolve: (on) => act(x.head.id, () => api.team("PATCH", `${base2}/comments/${encodeURIComponent(x.head.id)}`, { body: { resolved: on } }).then(reload)),
        remove: (id) => act(id, () => api.team("DELETE", `${base2}/comments/${encodeURIComponent(id)}`).then(reload))
      },
      x.head.id
    )),
    !!resolved.length && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", "aria-expanded": showResolved, onClick: () => setShowResolved((v) => !v), children: t("kb.comments.resolved", { count: resolved.length }) }),
    showResolved && resolved.map((x) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      ThreadView,
      {
        thread: x,
        active: false,
        onActive,
        person,
        busy,
        reply: (text) => post({ parentId: x.head.id, quote: "", anchor: "", body: text }),
        resolve: (on) => act(x.head.id, () => api.team("PATCH", `${base2}/comments/${encodeURIComponent(x.head.id)}`, { body: { resolved: on } }).then(reload)),
        remove: (id) => act(id, () => api.team("DELETE", `${base2}/comments/${encodeURIComponent(id)}`).then(reload))
      },
      x.head.id
    ))
  ] });
}
function ThreadView({ thread, active, onActive, person, busy, reply, resolve, remove }) {
  const t = useT();
  const [text, setText] = (0, import_react17.useState)("");
  const [deleting, setDeleting] = (0, import_react17.useState)(null);
  const { head } = thread;
  const one = (c) => {
    const who = person(c.author);
    return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-comment", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Byline, { person: who, children: [
        c.actor === "agent" && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Icon, { name: "bot", size: 14, label: t("kb.agent") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { children: [
          c.actor === "agent" ? t("artifacts.madeBy", { name: personName(who) ?? "" }) : personName(who),
          " · ",
          ago(t, c.createdAt)
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { children: c.body }),
      c.canDelete && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", icon: "trash", disabled: !!busy, "aria-label": t("kb.comments.delete"), onClick: () => setDeleting(c) })
    ] }, c.id);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-thread", "data-active": active ? "" : void 0, onClick: () => onActive(head.id), children: [
    head.quote && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("blockquote", { children: head.quote }),
    one(head),
    thread.replies.map(one),
    head.resolvedAt && head.resolvedBy && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-subtle", children: t("kb.comments.resolvedBy", { name: personName(person(head.resolvedBy)) ?? "" }) }),
    active && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-reply", onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        Input,
        {
          value: text,
          maxLength: 4e3,
          placeholder: t("kb.comments.reply"),
          "aria-label": t("kb.comments.reply"),
          onChange: (e) => setText(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && !composing(e) && text.trim()) void reply(text.trim()).then((ok) => {
              if (ok) setText("");
            });
          }
        }
      ),
      head.canResolve && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        Button,
        {
          size: "sm",
          variant: "ghost",
          icon: head.resolvedAt ? "restore" : "check",
          busy: busy === head.id,
          onClick: () => void resolve(!head.resolvedAt),
          children: t(head.resolvedAt ? "kb.comments.reopen" : "kb.comments.resolve")
        }
      )
    ] }),
    deleting && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      Confirm,
      {
        tone: "warning",
        title: t("kb.comments.deleteTitle"),
        description: deleting.body.slice(0, 140),
        confirmLabel: t("kb.comments.delete"),
        cancelLabel: t("common.cancel"),
        busy: busy === deleting.id,
        onConfirm: () => void remove(deleting.id).then(() => setDeleting(null)),
        onCancel: () => setDeleting(null)
      }
    )
  ] });
}
function folderChoices(t, space) {
  return [{ value: "", label: t("kb.manage.root") }, ...space ? folderPaths(space).map((f) => ({ value: f.id, label: f.path.join(" / ") })) : []];
}
function MoveDocument({ space, folderId, busy, onMove }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.manage.folder") }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Select, { value: folderId, disabled: busy, label: t("kb.manage.move"), options: folderChoices(t, space), onChange: (value) => {
      if (value !== folderId) onMove(value);
    } })
  ] });
}
function NameEditor({ value, label, onSave, children }) {
  const [draft, setDraft] = (0, import_react17.useState)(null);
  const keep = (0, import_react17.useRef)(true);
  if (draft === null) return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("button", { type: "button", className: "twui-kb-title-link", title: label, "aria-label": label, onClick: () => {
    keep.current = true;
    setDraft(value);
  }, children: children ?? value });
  const finish = () => {
    const next = draft.trim();
    setDraft(null);
    if (keep.current && next && next !== value) onSave(next);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    Input,
    {
      autoFocus: true,
      value: draft,
      maxLength: 120,
      "aria-label": label,
      onChange: (e) => setDraft(e.target.value),
      onFocus: (e) => e.target.select(),
      onBlur: finish,
      onKeyDown: (e) => {
        if (composing(e)) return;
        if (e.key === "Escape") keep.current = false;
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
      }
    }
  );
}
function NewInSpace({ base: base2, space, spaces = [], kind, folderId, notify, onMade, onClose }) {
  const t = useT();
  const [name, setName] = (0, import_react17.useState)("");
  const [where, setWhere] = (0, import_react17.useState)(folderId ?? "");
  const [template, setTemplate] = (0, import_react17.useState)("");
  const { busy, act } = useAct(notify);
  const templates = kind === "document" ? [space, ...spaces.filter((s) => s.id !== space.id)].filter((s) => s.templatesFolderId).flatMap((s) => s.documents.filter((d) => d.folderId === s.templatesFolderId).map((d) => ({ value: d.id, label: s.id === space.id ? d.title : `${s.name} / ${d.title}` }))) : [];
  const make = () => act("make", async () => {
    const title = name.trim();
    const text = template ? fillTemplate((await api.team("GET", `${base2}/documents/${encodeURIComponent(template)}`)).text, title, /* @__PURE__ */ new Date()) : "";
    const made = kind === "document" ? await api.team("POST", `${base2}/documents`, { body: { spaceId: space.id, folderId: where, title, text, note: t("kb.manage.createdNote") } }) : await api.team("POST", `${base2}/folders`, { body: { spaceId: space.id, parentId: where, name: title } });
    onMade(made.id);
  });
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    Confirm,
    {
      title: t(kind === "document" ? "kb.manage.newDocument" : "kb.manage.newFolder"),
      confirmLabel: t("kb.manage.create"),
      cancelLabel: t("common.cancel"),
      busy: busy === "make",
      onConfirm: () => {
        if (name.trim() && !/[/\\]/.test(name)) void make();
      },
      onCancel: onClose,
      children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          Input,
          {
            "data-autofocus": true,
            value: name,
            maxLength: 120,
            placeholder: t(kind === "document" ? "kb.manage.titlePlaceholder" : "kb.manage.folderPlaceholder"),
            "aria-label": t("kb.manage.name"),
            onChange: (e) => setName(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && !composing(e) && name.trim()) void make();
            }
          }
        ),
        /[/\\]/.test(name) && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-muted", role: "alert", children: t("kb.manage.noSlash") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.manage.folder") }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Select, { value: where, label: t("kb.manage.folder"), options: folderChoices(t, space), onChange: setWhere })
        ] }),
        !!templates.length && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.template") }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Select, { value: template, label: t("kb.template"), options: [{ value: "", label: t("kb.blankDocument") }, ...templates], onChange: setTemplate }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.templateHint") })
        ] })
      ] })
    }
  );
}
function RenameFolder({ base: base2, folderId, name, notify, onDone, onClose }) {
  const t = useT();
  const [draft, setDraft] = (0, import_react17.useState)(name);
  const { busy, act } = useAct(notify);
  const next = draft.trim();
  const bad = /[/\\]/.test(draft);
  const save = () => {
    if (!next || bad) return;
    if (next === name) {
      onClose();
      return;
    }
    void act("rename", () => api.team("PATCH", `${base2}/folders/${encodeURIComponent(folderId)}`, { body: { name: next } })).then((ok) => {
      if (ok) onDone();
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Confirm, { title: t("kb.manage.renameFolder"), confirmLabel: t("kb.manage.rename"), cancelLabel: t("common.cancel"), busy: busy === "rename", onConfirm: save, onCancel: onClose, children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      Input,
      {
        "data-autofocus": true,
        value: draft,
        maxLength: 120,
        "aria-label": t("kb.manage.name"),
        onChange: (e) => setDraft(e.target.value),
        onFocus: (e) => e.target.select(),
        onKeyDown: (e) => {
          if (e.key === "Enter" && !composing(e)) save();
        }
      }
    ),
    bad && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-muted", role: "alert", children: t("kb.manage.noSlash") })
  ] });
}
function DeleteFolder({ base: base2, folderId, name, notify, onDone, onClose }) {
  const t = useT();
  const { busy, act } = useAct(notify);
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    Confirm,
    {
      tone: "warning",
      title: t("kb.manage.deleteFolderTitle", { name }),
      description: t("kb.manage.deleteFolderNote"),
      confirmLabel: t("kb.manage.deleteFolder"),
      cancelLabel: t("common.cancel"),
      busy: busy === "delete",
      onCancel: onClose,
      onConfirm: () => void act("delete", () => api.team("DELETE", `${base2}/folders/${encodeURIComponent(folderId)}`)).then((ok) => {
        if (ok) onDone();
      })
    }
  );
}
function SpaceSettings({ base: base2, space, members, notify, onChanged, onDeleted, onCancel }) {
  const t = useT();
  const path = `${base2}/spaces/${encodeURIComponent(space.id)}`;
  const [access, reloadAccess] = useRead(() => api.team("GET", `${path}/access`), [path]);
  const [draft, setDraft] = (0, import_react17.useState)(null);
  const [name, setName] = (0, import_react17.useState)(space.name);
  const [templates, setTemplates] = (0, import_react17.useState)(space.templatesFolderId);
  const [owner, setOwner] = (0, import_react17.useState)(space.ownerId);
  const [edits, setEdits] = (0, import_react17.useState)(space.edits);
  const { busy, act } = useAct(notify);
  const [deleting, setDeleting] = (0, import_react17.useState)(false);
  const [typed, setTyped] = (0, import_react17.useState)("");
  const [mismatch, setMismatch] = (0, import_react17.useState)(false);
  (0, import_react17.useEffect)(() => {
    if (access) setDraft(access);
  }, [access]);
  const nameOf2 = (id) => {
    const m = members.find((x) => x.userId === id);
    return m ? m.name || `@${m.handle}` : id;
  };
  const admins = new Set(members.filter((m) => m.role === "admin").map((m) => m.userId));
  const choosable = members.filter((m) => !admins.has(m.userId));
  const owners = draft ? members.filter((m) => admins.has(m.userId) || draft.editors.includes(m.userId) || m.userId === space.ownerId) : [];
  const save = () => act("save", async () => {
    if (!draft) return;
    await api.team("PUT", `${path}/access`, { body: draft.reading === "team" ? { ...draft, readers: [] } : draft });
    const patch = {
      ...name.trim() !== space.name ? { name: name.trim() } : {},
      ...templates !== space.templatesFolderId ? { templatesFolderId: templates } : {},
      ...owner !== space.ownerId ? { ownerId: owner } : {},
      ...edits !== space.edits ? { edits } : {}
    };
    if (Object.keys(patch).length) await api.team("PATCH", path, { body: patch });
    reloadAccess();
    onChanged();
  }, t("kb.manage.saved"));
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("section", { className: "twui-stack twui-kb-settings", "aria-label": t("kb.manage.settings"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-field-label", children: t("kb.manage.spaceName") }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Input, { value: name, maxLength: 80, disabled: busy === "save", "aria-label": t("kb.manage.spaceName"), onChange: (event) => setName(event.target.value) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-field-label", children: t("kb.manage.templates") }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        Select,
        {
          value: templates,
          disabled: busy === "save",
          label: t("kb.manage.templates"),
          options: [{ value: "", label: t("kb.manage.noTemplates") }, ...folderPaths(space).map((f) => ({ value: f.id, label: f.path.join(" / ") }))],
          onChange: setTemplates
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.manage.templatesNote") })
    ] }),
    access === void 0 && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(RowsSkeleton, { count: 3 }),
    access === null && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "twui-muted", children: [
      t("kb.loadFailed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", onClick: reloadAccess, children: t("common.retry") })
    ] }),
    draft && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("fieldset", { className: "twui-kb-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("legend", { className: "twui-field-label", children: t("kb.manage.reading") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { role: "radiogroup", "aria-label": t("kb.manage.reading"), className: "twui-kb-choice-list", children: ["team", "members"].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": draft.reading === mode,
            "data-active": draft.reading === mode || void 0,
            onClick: () => setDraft({ ...draft, reading: mode }),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Icon, { name: mode === "team" ? "users" : "user", size: 16 }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: t(mode === "team" ? "kb.readTeam" : "kb.readMembers") }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: t(mode === "team" ? "kb.manage.readingTeamNote" : "kb.manage.readingMembersNote") })
              ] }),
              draft.reading === mode && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Icon, { name: "check", size: 14 })
            ]
          },
          mode
        )) })
      ] }),
      draft.reading === "members" && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        MemberPicker,
        {
          label: t("kb.manage.readers"),
          hint: t("kb.manage.readersHint"),
          members: choosable.filter((m) => !draft.editors.includes(m.userId)),
          picked: draft.readers,
          all: members,
          change: (readers) => setDraft({ ...draft, readers })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        MemberPicker,
        {
          label: t("kb.manage.editors"),
          hint: t("kb.manage.editorsHint"),
          members: choosable,
          picked: draft.editors,
          all: members,
          change: (editors) => setDraft({ ...draft, editors, readers: draft.readers.filter((id) => !editors.includes(id)) })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-field-label", children: t("kb.manage.owner") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          Select,
          {
            value: owner,
            disabled: busy === "save",
            label: t("kb.manage.owner"),
            options: [
              ...owners.some((m) => m.userId === owner) ? [] : [{ value: owner, label: nameOf2(owner) }],
              ...owners.map((m) => ({ value: m.userId, label: [m.name, `@${m.handle}`].filter(Boolean).join(" · ") }))
            ],
            onChange: setOwner
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.manage.ownerHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("fieldset", { className: "twui-kb-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("legend", { className: "twui-field-label", children: t("kb.manage.agentEdits") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { role: "radiogroup", "aria-label": t("kb.manage.agentEdits"), className: "twui-kb-choice-list", children: ["direct", "review"].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": edits === mode,
            "data-active": edits === mode || void 0,
            onClick: () => setEdits(mode),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Icon, { name: mode === "direct" ? "pencil" : "pullRequest", size: 16 }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: t(mode === "direct" ? "kb.manage.editsDirect" : "kb.manage.editsReview") }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: t(mode === "direct" ? "kb.manage.editsDirectNote" : "kb.manage.editsReviewNote") })
              ] }),
              edits === mode && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Icon, { name: "check", size: 14 })
            ]
          },
          mode
        )) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-settings-footer", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "danger", icon: "trash", disabled: busy === "save", onClick: () => setDeleting(true), children: t("kb.manage.deleteSpace") }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-editbar-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", onClick: onCancel, children: t("common.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "primary", busy: busy === "save", disabled: !draft || !name.trim(), onClick: () => void save(), children: t("kb.manage.save") })
      ] })
    ] }),
    deleting && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
      Confirm,
      {
        tone: "warning",
        confirmDanger: true,
        title: t("kb.manage.deleteSpaceTitle", { name: space.name }),
        description: t("kb.manage.deleteSpaceNote"),
        confirmLabel: t("kb.manage.deleteSpace"),
        cancelLabel: t("common.cancel"),
        busy: busy === "delete",
        onConfirm: () => {
          if (typed.trim() === space.name) void act("delete", () => api.team("DELETE", path).then(onDeleted)).then(() => setDeleting(false));
          else setMismatch(true);
        },
        onCancel: () => {
          setDeleting(false);
          setTyped("");
          setMismatch(false);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Input, { "data-autofocus": true, value: typed, placeholder: space.name, "aria-label": t("kb.manage.typeName"), onChange: (e) => {
            setTyped(e.target.value);
            setMismatch(false);
          } }),
          mismatch && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-muted", role: "alert", children: t("kb.manage.nameMismatch", { name: space.name }) })
        ]
      }
    )
  ] });
}
function MemberPicker({ label, hint, members, picked, change, all }) {
  const t = useT();
  const [query, setQuery] = (0, import_react17.useState)("");
  const nameOf2 = (id) => {
    const m = all.find((x) => x.userId === id);
    return m ? m.name || `@${m.handle}` : id;
  };
  const q = query.trim().toLocaleLowerCase();
  const matches2 = members.filter((m) => !picked.includes(m.userId) && `${m.name ?? ""} ${m.handle} ${m.email ?? ""}`.toLocaleLowerCase().includes(q));
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-field-label", children: label }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-subtle", children: hint })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "twui-kb-member-picker", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        Input,
        {
          icon: "search",
          value: query,
          placeholder: t("kb.manage.find"),
          "aria-label": `${label}: ${t("kb.manage.find")}`,
          onChange: (event) => setQuery(event.target.value)
        }
      ),
      !!q && !matches2.length && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "twui-subtle", children: t("kb.manage.noMatch") }),
      (!!q || !picked.length) && !!matches2.length && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("ul", { className: "twui-kb-member-options", children: matches2.map((m) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("button", { type: "button", onClick: () => {
        change([...picked, m.userId]);
        setQuery("");
      }, children: nameOf2(m.userId) }) }, m.userId)) }),
      !!picked.length && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("ul", { className: "twui-kb-member-selected", children: picked.map((id) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("li", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { children: nameOf2(id) }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Button, { size: "sm", variant: "ghost", icon: "close", "aria-label": t("kb.manage.remove", { name: nameOf2(id) }), onClick: () => change(picked.filter((x) => x !== id)) })
      ] }, id)) })
    ] })
  ] });
}
function NewSpace({ base: base2, notify, onMade, onClose }) {
  const t = useT();
  const [name, setName] = (0, import_react17.useState)("");
  const { busy, act } = useAct(notify);
  const make = () => act("make", async () => onMade((await api.team("POST", `${base2}/spaces`, { body: { name: name.trim() } })).id));
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    Confirm,
    {
      title: t("kb.manage.newSpace"),
      description: t("kb.manage.newSpaceNote"),
      confirmLabel: t("kb.manage.create"),
      cancelLabel: t("common.cancel"),
      busy: busy === "make",
      confirmDisabled: !name.trim(),
      onConfirm: () => {
        if (name.trim()) void make();
      },
      onCancel: onClose,
      children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { className: "twui-kb-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-field-label", children: t("kb.manage.newSpaceName") }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          Input,
          {
            "data-autofocus": true,
            className: "twui-kb-create-space-input",
            value: name,
            maxLength: 80,
            "aria-label": t("kb.manage.newSpaceName"),
            onChange: (e) => setName(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && !composing(e) && name.trim()) void make();
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "twui-subtle", children: t("kb.manage.spaceNameHint") })
      ] })
    }
  );
}

// src/web/Knowledge.tsx
var import_jsx_runtime19 = require("react/jsx-runtime");
var LINK = "#teamwork-knowledge/";
var linkTo = (id, anchor = "") => `${LINK}${encodeURIComponent(id)}${anchor ? `/${encodeURIComponent(anchor)}` : ""}`;
function linkTarget(href) {
  const at = href.indexOf(LINK);
  if (at < 0) return null;
  const [id, anchor] = href.slice(at + LINK.length).split("/");
  try {
    return id ? { id: decodeURIComponent(id), anchor: anchor ? decodeURIComponent(anchor) : void 0 } : null;
  } catch {
    return null;
  }
}
var knowledgePath = (team2) => `teams/${encodeURIComponent(team2)}/knowledge`;
function readableBody(text, title) {
  return splitLeadingTitle(splitFrontMatter(text).body, title).rest;
}
function ByOrigin({ person, origin, children }) {
  const t = useT();
  const name = personName(person) ?? t("inbox.someone");
  const agent = origin.actor === "agent";
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Byline, { person, children: [
    agent && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "bot", size: 14, label: t("kb.agent") }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
      agent ? t("artifacts.madeBy", { name }) : name,
      agent && (origin.computer || origin.sessionId) && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
        " · ",
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AgentSource, { sessionId: origin.sessionId, computer: origin.computer })
      ] }),
      children
    ] })
  ] });
}
function TeamKnowledgeBrowser({ state, team: team2, local, notify, view: shownView, onView, onPlace, headerActionsTarget, sync, onNewSpace, revision = 0 }) {
  const t = useT();
  const [ownView, setOwnView] = (0, import_react18.useState)({ kind: "home" });
  const view = shownView ?? ownView;
  const setView = onView ?? setOwnView;
  setKnowledgeServer(state.server);
  const base2 = knowledgePath(team2);
  const [tree, reloadTree] = useRead(() => api.team("GET", base2), [base2, revision]);
  useResourceRefresh(reloadTree);
  const [waiting, reloadWaiting] = useRead(() => api.team("GET", `${base2}/proposals`, { query: { state: "pending" } }), [base2]);
  const [mentions, reloadMentions] = useRead(() => api.team("GET", `${base2}/mentions`), [base2]);
  const [members] = useRead(() => api.team("GET", `teams/${encodeURIComponent(team2)}`).then((x) => x.members), [team2]);
  const [profile] = useRead(() => api.profile(), []);
  const consoleUrl = state.teams.find((x) => x.id === team2)?.consoleUrl;
  const person = (p) => ({ ...p, image: accountImage(p.image, state.server) });
  const first = view.kind === "home" && tree ? tree.spaces[0] : void 0;
  const currentView = first ? { kind: "space", id: first.id } : view;
  const fresh = useAttention().get(team2)?.fresh;
  const openDocument = currentView.kind === "document" && tree ? findDocument(tree, currentView.id) : null;
  const spaceId = currentView.kind === "space" || currentView.kind === "spaceSettings" ? currentView.id : currentView.kind === "deleted" ? currentView.spaceId ?? "" : openDocument?.space.id ?? "";
  const go = (next) => {
    setView(next);
    document.querySelector(".twui-shell-body")?.scrollTo({ top: 0 });
  };
  const spacePage = currentView.kind === "space" ? tree?.spaces.find((s) => s.id === spaceId) : void 0;
  const loading2 = tree === void 0;
  (0, import_react18.useEffect)(() => {
    onPlace?.({ team: team2, server: state.server, spaceId, loading: loading2, spacePage });
  }, [onPlace, team2, state.server, spaceId, loading2, spacePage]);
  (0, import_react18.useEffect)(() => () => onPlace?.(void 0), [onPlace]);
  if (tree === void 0) return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-stack", children: [
    view.kind === "home" || view.kind === "space" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(SpaceSkeleton, {}) : /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-loading-space", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { width: "35%", height: 24 }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { width: "60%", height: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 4 })
    ] }),
    local
  ] });
  if (tree === null) {
    return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "twui-muted", role: "alert", children: [
        t("kb.failed"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: reloadTree, children: t("common.retry") })
      ] }),
      local
    ] });
  }
  const ctx = {
    newSpace: onNewSpace,
    team: team2,
    tree,
    base: base2,
    go,
    person,
    consoleUrl,
    members: members ?? [],
    me: profile?.id ?? "",
    notify,
    reloadTree,
    pending: waiting?.proposals ?? [],
    reloadPending: () => {
      reloadWaiting();
      void refreshAttention();
    },
    sync,
    mentions: mentions?.documents ?? [],
    reloadMentions,
    mentionsReady: !!mentions,
    dots: documentDots(profile?.id ?? "", waiting?.proposals ?? [], fresh)
  };
  const page = currentView.kind === "home" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Home, { ctx }) : currentView.kind === "space" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(SpacePage, { ctx, id: currentView.id, headerActionsTarget }, currentView.id) : currentView.kind === "spaceSettings" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(SpaceSettingsPage, { ctx, id: currentView.id }, currentView.id) : currentView.kind === "document" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentPage, { ctx, view: currentView }, currentView.id) : currentView.kind === "proposals" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Proposals, { ctx, id: currentView.id }, currentView.id ?? "") : currentView.kind === "mentions" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Mentions, { ctx }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DeletedList, { ctx, spaceId: currentView.kind === "deleted" ? currentView.spaceId : void 0 });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(import_jsx_runtime19.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-kb", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-kb-grid", "data-home": currentView.kind === "home" || currentView.kind === "space" ? "" : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-kb-page", children: page }) }) }) });
}
function DocumentDot({ level }) {
  const t = useT();
  if (!level) return null;
  const label = t(level === "action" ? "kb.attention" : "kb.newUpdate");
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: `twui-kb-attention ${level === "action" ? "twui-signal-dot" : "twui-info-dot"}`, title: label, role: "img", "aria-label": label });
}
function KnowledgeGlyph({ icon }) {
  const kui = useKnowledge();
  const fallback = /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "fileText", size: 22 });
  return kui ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(kui.Glyph, { icon, fallback }) : icon && !icon.startsWith("tw:") ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(import_jsx_runtime19.Fragment, { children: icon }) : fallback;
}
function HomeKnowledge({ state, team: team2, open: go }) {
  const t = useT();
  const base2 = knowledgePath(team2);
  const [changes, reload] = useRead(() => api.team("GET", `${base2}/changes`).then((x) => x.changes), [base2]);
  const [tree] = useRead(() => api.team("GET", base2), [base2]);
  const documents = new Map(tree && Array.isArray(tree.spaces) ? tree.spaces.flatMap((space) => space.documents.map((document2) => [document2.id, { icon: document2.icon, space: space.name }])) : []);
  const shown = changes?.filter((change, index, all) => all.findIndex((other) => other.documentId === change.documentId) === index).slice(0, 5);
  const person = (author) => ({ ...author, image: accountImage(author.image, state.server) });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-labelledby": "teamwork-home-knowledge", children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      SectionTitle,
      {
        id: "teamwork-home-knowledge",
        title: t("knowledge.title"),
        action: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => go({ kind: "home" }), children: t("home.openKnowledge") })
      }
    ),
    changes === void 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 2 }),
    changes === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "twui-muted", role: "alert", children: [
      t("kb.failed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
    ] }),
    shown && !shown.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t("home.knowledgeEmpty") }),
    !!shown?.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "twui-home-table", children: shown.map((change) => {
      const author = person(change.author);
      const name = personName(author) ?? t("inbox.someone");
      const document2 = documents.get(change.documentId);
      return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
        EntityRow,
        {
          media: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(KnowledgeGlyph, { icon: document2?.icon ?? "" }),
          title: change.title,
          onActivate: () => go({ kind: "document", id: change.documentId }),
          meta: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Byline, { person: author, children: [
            change.actor === "agent" ? `${name} · ${t("kb.agent")}` : name,
            t("kb.versionN", { n: change.number }),
            document2?.space,
            change.note
          ].filter(Boolean).join(" · ") }),
          time: ago(t, change.createdAt)
        }
      ) }, change.documentId);
    }) })
  ] });
}
function SpaceDocuments({ ctx, space }) {
  const t = useT();
  const kui = useKnowledge();
  const [folded, setFolded] = (0, import_react18.useState)(/* @__PURE__ */ new Set());
  const [dialog, setDialog] = (0, import_react18.useState)(null);
  const toggle = (id) => setFolded((was) => {
    const next = new Set(was);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const documentRow = (d, depth) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("button", { type: "button", className: "twui-kb-row twui-kb-document-row", style: { paddingInlineStart: 8 + depth * 14 }, onClick: () => ctx.go({ kind: "document", id: d.id }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-glyph", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(KnowledgeGlyph, { icon: d.icon }) }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-document-copy", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-document-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-label", children: d.title }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentDot, { level: ctx.dots.get(d.id) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-document-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-document-author", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(PersonAvatar, { id: d.updatedBy.id, name: d.updatedBy.name, image: ctx.person(d.updatedBy).image, size: 16 }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: personName(ctx.person(d.updatedBy)) ?? t("inbox.someone") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
          t("kb.versionN", { n: d.currentVersion }),
          paths.get(d.folderId) ? ` · ${paths.get(d.folderId)}` : ""
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-document-time", children: ago(t, d.updatedAt) })
  ] }) }, d.id);
  const folderRows = (node2, depth) => {
    const shut = folded.has(node2.folder.id);
    const { id, name } = node2.folder;
    return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("li", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-folder", style: { paddingInlineStart: 4 + depth * 14 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("button", { type: "button", className: "twui-kb-row", "aria-expanded": !shut, onClick: () => toggle(id), children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-glyph", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: shut ? "chevronRight" : "chevronDown", size: 14 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-glyph", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "folder", size: 14 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-label", children: name })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ActionMenu, { label: t("kb.folderActions", { name }), items: space.canEdit ? [
          { label: t("kb.manage.newDocument"), icon: "filePlus", onSelect: () => setDialog({ kind: "new", what: "document", space, folderId: id }) },
          { label: t("kb.manage.newFolder"), icon: "folderPlus", onSelect: () => setDialog({ kind: "new", what: "folder", space, folderId: id }) },
          { label: t("kb.manage.rename"), icon: "pencil", onSelect: () => setDialog({ kind: "rename", space, folderId: id, name }) },
          { label: t("kb.manage.deleteFolder"), icon: "trash", danger: true, onSelect: () => setDialog({ kind: "delete", space, folderId: id, name }) }
        ] : [] })
      ] }),
      !shut && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("ul", { children: [
        node2.folders.map((f) => folderRows(f, depth + 1)),
        node2.documents.map((d) => documentRow(d, depth + 1))
      ] })
    ] }, id);
  };
  const node = nestSpace(space);
  const paths = new Map(folderPaths(space).map((f) => [f.id, f.path.join(" / ")]));
  const changed = () => ctx.reloadTree();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack twui-kb-space-documents", "aria-label": t("kb.documentList"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h3", { className: "twui-kb-h3", children: t("kb.documentList") }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ActionMenu, { icon: "slidersHorizontal", label: t("kb.viewOptions"), items: [
        { label: t("kb.documentList"), heading: t("kb.filterBy"), checked: true, onSelect: () => ctx.go({ kind: "space", id: space.id }) },
        ...space.canEdit ? [{ label: t("kb.deleted"), checked: false, onSelect: () => ctx.go({ kind: "deleted", spaceId: space.id }) }] : []
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("ul", { children: [
      node.folders.map((f) => folderRows(f, 0)),
      node.documents.map((d) => documentRow(d, 0))
    ] }),
    dialog?.kind === "new" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      NewInSpace,
      {
        base: ctx.base,
        space: dialog.space,
        spaces: ctx.tree.spaces,
        kind: dialog.what,
        folderId: dialog.folderId,
        notify: ctx.notify,
        onClose: () => setDialog(null),
        onMade: (made) => {
          const document2 = dialog.what === "document";
          setDialog(null);
          changed();
          if (document2) ctx.go({ kind: "document", id: made });
        }
      }
    ),
    dialog?.kind === "rename" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      RenameFolder,
      {
        base: ctx.base,
        folderId: dialog.folderId,
        name: dialog.name,
        notify: ctx.notify,
        onClose: () => setDialog(null),
        onDone: () => {
          setDialog(null);
          changed();
        }
      }
    ),
    dialog?.kind === "delete" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      DeleteFolder,
      {
        base: ctx.base,
        folderId: dialog.folderId,
        name: dialog.name,
        notify: ctx.notify,
        onClose: () => setDialog(null),
        onDone: () => {
          setDialog(null);
          changed();
        }
      }
    )
  ] });
}
function SpaceSettingsPage({ ctx, id }) {
  const t = useT();
  const space = ctx.tree.spaces.find((s) => s.id === id);
  if (!space || !space.canEdit) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", role: "alert", children: t("kb.unavailable") });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack twui-kb-settings-page", "aria-label": t("kb.manage.spaceSettings", { name: space.name }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-kb-head", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "arrowLeft", onClick: () => ctx.go({ kind: "space", id: space.id }), children: space.name }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { children: t("kb.manage.spaceSettings", { name: space.name }) }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t("kb.manage.settingsNote") })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      SpaceSettings,
      {
        base: ctx.base,
        space,
        members: ctx.members,
        notify: ctx.notify,
        onChanged: ctx.reloadTree,
        onCancel: () => ctx.go({ kind: "space", id: space.id }),
        onDeleted: () => {
          ctx.reloadTree();
          ctx.go({ kind: "home" });
          void ctx.sync();
        }
      }
    )
  ] });
}
function Head({ title, note, link }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-head", children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
      title && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { children: title }),
      note && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: note })
    ] }),
    link && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", trailingIcon: "external", onClick: () => open(link), children: t("knowledge.console") })
  ] });
}
function Failed({ retry }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "twui-muted", role: "alert", children: [
    t("kb.loadFailed"),
    " ",
    retry && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: retry, children: t("common.retry") })
  ] });
}
function Home({ ctx }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-kb-empty-guide", "aria-label": t("knowledge.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "library", size: 24 }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { children: t("kb.emptyTitle") }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { children: t("kb.emptyHow") }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { children: t(ctx.tree.canCreateSpace ? "kb.noSpacesAdmin" : "kb.noSpaces") }),
    ctx.tree.canCreateSpace && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { variant: "primary", icon: "plus", onClick: ctx.newSpace, children: t("kb.manage.newSpace") })
  ] });
}
function SpaceSkeleton() {
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb twui-kb-space-skeleton twui-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { height: 32 }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-home", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-head", "aria-hidden": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { width: 80, height: 16 }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { width: 24, height: 24 })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 4 })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-card", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { width: 72, height: 16 }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Skeleton, { width: "70%", height: 14 })
      ] })
    ] })
  ] });
}
function SpaceHeaderMeta({ space }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-space-meta", children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-reading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: space.reading === "members" ? "lock" : "users", size: 12 }),
      t(space.reading === "members" ? "kb.readMembers" : "kb.readTeam")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: t("kb.holds", { documents: space.documents.length, folders: space.folders.length }) }),
    space.edits === "review" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { outline: true, title: t("kb.reviewsHint"), children: t("kb.reviews") }),
    !space.canEdit && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { outline: true, children: t("kb.readOnly") })
  ] });
}
var TOLD_FOR = 14 * 864e5;
function Waiting({ ctx, pending, changes, activity, deleted, onChanged, spaceId = "" }) {
  const t = useT();
  const { busy, act } = useAct(ctx.notify);
  const [undoing, setUndoing] = (0, import_react18.useState)(null);
  const me = ctx.me;
  const now = Date.now();
  const owned = new Map(ctx.tree.spaces.filter((s) => s.ownerId === me && s.edits === "direct").map((s) => [s.id, s]));
  const current = (c) => owned.get(c.spaceId)?.documents.find((d) => d.id === c.documentId)?.currentVersion === c.number;
  const told = changes.filter((c) => c.actor === "agent" && c.author.id !== me && owned.has(c.spaceId) && c.number > 1 && now - Date.parse(c.createdAt) < TOLD_FOR);
  const acted = activity.filter((a) => a.actor === "agent" && a.by.id !== me && owned.has(a.spaceId) && a.action !== "restored" && a.subject !== "proposal" && now - Date.parse(a.createdAt) < TOLD_FOR);
  const restorable = new Set(deleted.map((d) => d.id));
  const live = new Set(ctx.tree.spaces.flatMap((s) => s.documents.map((d) => d.id)));
  const toDecide = pending.filter((p) => p.canDecide && p.author.id !== me);
  const named = ctx.mentions.filter((d) => !spaceId || d.spaceId === spaceId).slice(0, 3);
  const name = (p) => personName(ctx.person(p)) ?? t("inbox.someone");
  const nothing = !toDecide.length && !told.length && !acted.length && !named.length;
  const icon = (icon2, label, to) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-kb-column-button", "aria-label": label, title: label, onClick: () => ctx.go(to), children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: icon2, size: 16 }) });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-kb-card", "aria-label": t("kb.waiting"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-card-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("h3", { className: "twui-kb-h3", children: [
        !!toDecide.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-dot-inline", "aria-hidden": "true" }),
        t("kb.waiting")
      ] }),
      !spaceId && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
        icon("pullRequest", t("kb.proposals"), { kind: "proposals" }),
        icon("atSign", t("kb.mentions"), { kind: "mentions" }),
        ctx.tree.spaces.some((s) => s.canEdit) && icon("trash", t("kb.deleted"), { kind: "deleted" })
      ] })
    ] }),
    nothing && ctx.mentionsReady && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted twui-kb-card-note", children: t("kb.nothingWaiting") }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("ul", { className: "twui-kb-card-list", children: [
      toDecide.slice(0, 5).map((p) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("button", { type: "button", onClick: () => ctx.go({ kind: "proposals", id: p.id }), children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "pullRequest", size: 14 }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: t(p.actor === "agent" ? "kb.suggestedByAgent" : "kb.suggestedBy", { name: name(p.author), title: p.documentTitle }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: ago(t, p.createdAt) })
        ] })
      ] }) }, p.id)),
      told.slice(0, 5).map((c) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-brand", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "bot", size: 14 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: t("kb.savedByAgent", { name: name(c.author), title: c.title }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: [t("kb.versionN", { n: c.number }), ago(t, c.createdAt)].join(" · ") }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-card-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "document", id: c.documentId, tab: "history", compare: c.number }), children: t("kb.seeChange") }),
            current(c) && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", disabled: !!busy, onClick: () => setUndoing(c), children: t("kb.undo") })
          ] })
        ] })
      ] }) }, `${c.documentId}-${c.number}`)),
      acted.slice(0, 5).map((a) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-brand", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "bot", size: 14 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: t("kb.actedByAgent", { name: name(a.by), title: a.title }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: [activityLine(t, a), ago(t, a.createdAt)].join(" · ") }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-card-actions", children: [
            a.subject === "document" && live.has(a.subjectId) && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "document", id: a.subjectId }), children: t("kb.seeChange") }),
            a.subject === "document" && a.action === "deleted" && restorable.has(a.subjectId) && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
              "button",
              {
                type: "button",
                className: "twui-link",
                disabled: !!busy,
                onClick: () => void act(
                  a.id,
                  () => api.team("POST", `${ctx.base}/deleted/${encodeURIComponent(a.subjectId)}/restore`).then(onChanged),
                  t("kb.manage.restored", { title: a.title })
                ),
                children: t("kb.manage.restore")
              }
            )
          ] })
        ] })
      ] }) }, a.id)),
      named.map((d) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("button", { type: "button", onClick: () => ctx.go({ kind: "document", id: d.id, anchor: d.heading ? headingSlug(d.heading) : void 0 }), children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "fileText", size: 14 }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: t("kb.mentioned", { title: d.title }) }),
          d.snippet && !/^owner\s*:/.test(d.snippet) && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle twui-kb-clamp", children: mentionLine(t, ctx, d.snippet) })
        ] })
      ] }) }, `m:${d.id}`))
    ] }),
    !spaceId && (toDecide.length > 5 || ctx.mentions.length > 3) && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-card-foot", children: [
      toDecide.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "proposals" }), children: t("kb.allSuggested") }),
      ctx.mentions.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "mentions" }), children: t("kb.allMentions") })
    ] }),
    undoing && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Confirm,
      {
        title: t("kb.undoTitle", { title: undoing.title }),
        description: t("kb.undoNote", { n: undoing.number - 1 }),
        confirmLabel: t("kb.undo"),
        cancelLabel: t("common.cancel"),
        busy: !!busy,
        onCancel: () => setUndoing(null),
        onConfirm: () => void act("undo", () => api.team("POST", `${ctx.base}/documents/${encodeURIComponent(undoing.documentId)}/versions/${undoing.number - 1}/restore`).then(onChanged), t("kb.undone", { title: undoing.title })).then(() => setUndoing(null))
      }
    )
  ] });
}
var nameOf = (ctx) => (id) => {
  const m = ctx.members.find((x) => x.userId === id);
  return m ? m.name || `@${m.handle}` : null;
};
function mentionLine(t, ctx, snippet) {
  return /^owner\s*:/.test(snippet) ? t("kb.mentionOwner") : readableLine(snippet, nameOf(ctx));
}
var ACTIVITY = [
  "document_renamed",
  "document_moved",
  "document_deleted",
  "document_restored",
  "document_purged",
  "folder_renamed",
  "folder_deleted",
  "space_renamed",
  "space_settings",
  "space_access",
  "space_deleted",
  "proposal_accepted",
  "proposal_declined"
];
function activityLine(t, a) {
  const key = `${a.subject}_${a.action}`;
  const values = { before: a.before || t("kb.activity.root"), after: a.after || t("kb.activity.root") };
  if (key === "proposal_declined" && a.after) return t("kb.activity.proposal_declinedWhy", { reason: a.after });
  return ACTIVITY.includes(key) ? t(`kb.activity.${key}`, values) : t("kb.activity.other", { action: a.action });
}
function SearchResults({ ctx, query, spaceId = "" }) {
  const t = useT();
  const q = query.trim();
  const [found2, setFound] = (0, import_react18.useState)();
  (0, import_react18.useEffect)(() => {
    let live = true;
    const timer2 = setTimeout(() => {
      api.team("GET", `${ctx.base}/search`, { query: { q } }).then(
        (got) => {
          if (live) setFound({ q, results: got.results });
        },
        () => {
          if (live) setFound({ q, results: null });
        }
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer2);
    };
  }, [ctx.base, q]);
  const spaceName = new Map(ctx.tree.spaces.map((s) => [s.id, s.name]));
  const icons = new Map(ctx.tree.spaces.flatMap((s) => s.documents.map((d) => [d.id, d.icon])));
  if (!found2 || found2.q !== q) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 2 });
  if (found2.results === null) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", role: "status", children: t("knowledge.searchFailed") });
  const results = found2.results.filter((f) => !spaceId || f.spaceId === spaceId);
  if (!results.length) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", role: "status", children: t("knowledge.noHits") });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-resource-list", "aria-label": t("knowledge.hits", { count: results.length }), children: results.map((f) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
    Item,
    {
      media: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(KnowledgeGlyph, { icon: icons.get(f.id) ?? "" }),
      title: f.title,
      onActivate: () => ctx.go({ kind: "document", id: f.id, anchor: f.heading ? headingSlug(f.heading) : void 0 }),
      tags: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: [spaceName.get(f.spaceId), f.heading, t("kb.versionN", { n: f.version })].filter(Boolean).join(" · ") }),
      actions: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: ago(t, f.updatedAt) }),
      description: f.snippet ? readableLine(f.snippet, nameOf(ctx)) : void 0
    },
    f.id
  )) });
}
function SpacePage({ ctx, id, headerActionsTarget }) {
  const t = useT();
  const kui = useKnowledge();
  const space = ctx.tree.spaces.find((s) => s.id === id);
  const [making, setMaking] = (0, import_react18.useState)(null);
  const [query, setQuery] = (0, import_react18.useState)("");
  const [changes, reloadChanges] = useRead(() => api.team("GET", `${ctx.base}/changes`).then((x) => x.changes), [ctx.base]);
  const [activity, reloadActivity] = useRead(() => api.team("GET", `${ctx.base}/activity`).then((x) => x.entries), [ctx.base]);
  const editable = !!space?.canEdit;
  const [deleted, reloadDeleted] = useRead(() => editable ? api.team("GET", `${ctx.base}/deleted`).then((x) => x.documents) : Promise.resolve([]), [ctx.base, editable]);
  const changed = () => {
    reloadChanges();
    reloadActivity();
    reloadDeleted();
    ctx.reloadTree();
    ctx.reloadPending();
  };
  const { busy, act } = useAct(ctx.notify);
  const overview = !!space && !query.trim();
  const attention = useAttention().get(ctx.team);
  const mentions = attention?.fresh.knowledgeMentions.count ?? 0;
  const edits = useSeenSummary(ctx.team, "knowledgeEdits", overview && !!changes && space.ownerId === ctx.me && space.edits === "direct");
  const reviews = attention?.actions.proposals ?? 0;
  if (!space) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", role: "alert", children: t("kb.unavailable") });
  const recent = [...space.documents].sort((a, b) => a.updatedAt < b.updatedAt ? 1 : -1).slice(0, 12);
  const start = (documents) => void act("start", async () => {
    let first = "";
    for (const d of documents) {
      first = (await api.team("POST", `${ctx.base}/documents`, { body: { spaceId: space.id, folderId: "", title: d.title, text: d.text, note: t("kb.manage.createdNote") } })).id;
    }
    ctx.reloadTree();
    ctx.go({ kind: "document", id: first });
  });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-label": space.name, children: [
    (reviews > 0 || mentions > 0 || edits.count > 0) && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-row twui-subtle", children: [
      reviews > 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "proposals" }), children: t("nav.review", { count: reviews }) }),
      mentions > 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "mentions" }), children: t("kb.newMentions", { count: mentions }) }),
      !!edits.count && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { ref: edits.ref, children: t("kb.newEdits", { count: edits.count }) })
    ] }),
    space.canEdit && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Portal, { into: headerActionsTarget, children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "secondary", icon: "filePlus", onClick: () => setMaking("document"), children: t("kb.manage.newDocument") }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "folderPlus", onClick: () => setMaking("folder"), children: t("kb.manage.newFolder") }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "settings", onClick: () => ctx.go({ kind: "spaceSettings", id: space.id }), children: t("kb.manage.settings") })
    ] }),
    !!recent.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Input,
      {
        type: "search",
        icon: "search",
        value: query,
        onChange: (event) => setQuery(event.target.value),
        placeholder: t("kb.searchSpace", { space: space.name }),
        "aria-label": t("kb.searchSpace", { space: space.name })
      }
    ),
    !recent.length ? space.canEdit ? kui === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentSkeleton, {}) : kui ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(kui.Starter, { locale: t.locale === "zh-CN" ? "zh-CN" : "en", space: space.name, busy: busy === "start", onStart: start }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t("kb.spaceEmpty") }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t("kb.spaceEmpty") }) : query.trim() ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(SearchResults, { ctx, query, spaceId: space.id }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-home", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(SpaceDocuments, { ctx, space }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
        Waiting,
        {
          ctx,
          spaceId: space.id,
          pending: ctx.pending.filter((p) => p.spaceId === space.id),
          changes: (changes ?? []).filter((c) => c.spaceId === space.id),
          activity: (activity ?? []).filter((a) => a.spaceId === space.id),
          deleted: (deleted ?? []).filter((d) => d.spaceId === space.id),
          onChanged: changed
        }
      )
    ] }),
    making && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      NewInSpace,
      {
        base: ctx.base,
        space,
        spaces: ctx.tree.spaces,
        kind: making,
        notify: ctx.notify,
        onClose: () => setMaking(null),
        onMade: (made) => {
          setMaking(null);
          ctx.reloadTree();
          if (making === "document") ctx.go({ kind: "document", id: made });
        }
      }
    )
  ] });
}
function place(space, folderId) {
  if (!space) return [];
  return [space.name, ...folderPaths(space).find((f) => f.id === folderId)?.path ?? []];
}
function size(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
function DocumentPage({ ctx, view }) {
  const t = useT();
  const kui = useKnowledge();
  const agent = useAgent();
  const path = `${ctx.base}/documents/${encodeURIComponent(view.id)}`;
  const [copy] = useRead(() => api.knowledgeCopy(ctx.team, view.id).catch(() => null), [ctx.team, view.id]);
  const [online, setOnline] = (0, import_react18.useState)();
  const [attempt, setAttempt] = (0, import_react18.useState)(0);
  const shownKey = (0, import_react18.useRef)("");
  (0, import_react18.useEffect)(() => {
    let live = true;
    const key = `${path}@${view.version ?? ""}`;
    if (shownKey.current !== key) setOnline(void 0);
    shownKey.current = key;
    api.team("GET", path, view.version ? { query: { version: String(view.version) } } : {}).then(
      (got) => {
        if (live) setOnline(got);
      },
      (error) => {
        if (live) setOnline((was) => error instanceof TeamApiError && (error.status === 404 || error.status === 403) ? "gone" : was && was !== "gone" ? was : null);
      }
    );
    return () => {
      live = false;
    };
  }, [path, view.version, attempt]);
  const reload = () => setAttempt((n) => n + 1);
  useResourceRefresh(reload);
  const [files, setFiles] = (0, import_react18.useState)(null);
  (0, import_react18.useEffect)(() => {
    let live = true;
    let timer2;
    const mint = () => api.knowledgeFiles(ctx.team, view.id).then((got) => {
      if (!live) return;
      setFiles(servedAddress(got));
      timer2 = setTimeout(() => void mint(), Math.max(6e4, Date.parse(got.expiresAt) - Date.now() - 5 * 6e4));
    }, () => {
      if (live) setFiles(null);
    });
    void mint();
    return () => {
      live = false;
      clearTimeout(timer2);
    };
  }, [ctx.team, view.id]);
  const [editing, setEditing] = (0, import_react18.useState)(null);
  const [added, setAdded] = (0, import_react18.useState)([]);
  const comments = useComments(path);
  const [quote, setQuote] = (0, import_react18.useState)(null);
  const [activeComment, setActiveComment] = (0, import_react18.useState)("");
  const [commentsOpen, setCommentsOpen] = (0, import_react18.useState)(false);
  const [moving, setMoving] = (0, import_react18.useState)(false);
  const { busy, act } = useAct(ctx.notify);
  const [deleting, setDeleting] = (0, import_react18.useState)();
  const summary = findDocument(ctx.tree, view.id);
  const doc = online && online !== "gone" ? online : null;
  const latestShown = !!doc && !view.version && doc.version === doc.currentVersion;
  const tab = view.tab ?? "read";
  const inPlace = latestShown && tab === "read" && !!doc?.canEdit && !!kui;
  (0, import_react18.useEffect)(() => {
    if (editing) return;
    const kept = latestShown ? draftMode(ctx.team, view.id) : null;
    if (inPlace) setEditing("edit");
    else if (kept) setEditing(doc.canEdit ? kept : "propose");
  }, [latestShown, inPlace, editing]);
  const editingNow = editing && latestShown && tab === "read" ? editing : null;
  const [slot, setSlot] = (0, import_react18.useState)(null);
  const [topSlot, setTopSlot] = (0, import_react18.useState)(null);
  const [picked, setPicked] = (0, import_react18.useState)(null);
  const [hovered, setHovered] = (0, import_react18.useState)(null);
  const fromCopy = !view.version && copy && (!doc || copy.version > doc.version) ? copy : null;
  const title = doc?.title ?? summary?.document.title ?? "";
  const text = fromCopy ? fromCopy.text : doc?.text;
  const shownVersion = fromCopy ? fromCopy.version : doc?.version;
  const current = doc?.versions.find((v) => v.number === shownVersion);
  const readRef = useSeenMention(ctx.team, view.id, latestShown && !fromCopy && !doc.archived && tab === "read" && kui !== void 0 ? current?.createdAt : void 0);
  const spaceId = doc?.spaceId ?? summary?.space.id ?? "";
  const space = ctx.tree.spaces.find((s) => s.id === spaceId);
  const set = (next) => ctx.go({ ...view, ...next });
  const resolve = (raw) => {
    const link = resolveWikiLink(ctx.tree, raw, { spaceId, documentId: view.id });
    return link ? linkTo(link.documentId, link.anchor) : null;
  };
  const known = new Map([...doc?.attachments ?? [], ...added].map((a) => [a.name, a]));
  const attachment = (name) => {
    const file = known.get(name);
    if (!files || !file && (!fromCopy || !isAttachmentName(name))) return null;
    return { href: `${files}${encodeURIComponent(name)}`, inline: isImageName(name) || /\.pdf$/i.test(name), size: file ? size(file.size) : "" };
  };
  const member = (id) => {
    const m = ctx.members.find((x) => x.userId === id);
    return m ? { name: m.name || m.handle, handle: m.handle, me: m.userId === ctx.me } : null;
  };
  const navigate = (href) => {
    const target = linkTarget(href);
    if (target) {
      if (target.id === view.id) scrollToAnchor(target.anchor);
      else ctx.go({ kind: "document", id: target.id, anchor: target.anchor });
    } else if (/^https?:/i.test(href)) open(href);
  };
  const linkable = (0, import_react18.useMemo)(() => ctx.tree.spaces.flatMap((s) => s.documents.filter((d) => d.id !== view.id).map((d) => ({ id: d.id, title: d.title, detail: s.name }))), [ctx.tree, view.id]);
  (0, import_react18.useEffect)(() => {
    if (text !== void 0 && kui && view.anchor) scrollToAnchor(view.anchor);
  }, [text !== void 0, kui, view.anchor]);
  const consoleLink = ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/${encodeURIComponent(view.id)}`;
  const copySection = (id) => {
    if (!consoleLink) return;
    void navigator.clipboard.writeText(`${consoleLink}#${encodeURIComponent(id)}`).then(() => ctx.notify(t("kb.sectionCopied")), () => {
    });
  };
  const comment = (next) => {
    setQuote(next);
    setPicked(null);
    setCommentsOpen(true);
    window.getSelection()?.removeAllRanges();
  };
  if (online === "gone" && !fromCopy) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("section", { className: "twui-stack", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", role: "alert", children: t("kb.unavailable") }) });
  if (text === void 0) return online === null && !fromCopy ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, { retry: reload }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentSkeleton, {});
  const canChange = !!doc && doc.canEdit;
  const locale = t.locale === "zh-CN" ? "zh-CN" : "en";
  const body = readableBody(text, title);
  const folders = place(space, doc?.folderId ?? summary?.document.folderId ?? "").slice(1);
  const reading = tab === "read" && !editingNow;
  const waiting = ctx.pending.filter((p) => p.documentId === view.id);
  const mention = ctx.mentions.find((d) => d.id === view.id);
  const toDecide = waiting.filter((p) => p.canDecide).length;
  const openThreads = comments.marks.length;
  const rename = (next) => void act("rename", () => api.team("PATCH", path, { body: { title: next } }).then(() => {
    reload();
    ctx.reloadTree();
  }));
  const coverImage = (name) => files && known.has(name) && isImageName(name) ? `${files}${encodeURIComponent(name)}` : null;
  const heading = /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { className: "twui-kb-title", children: canChange && latestShown && editingNow !== "propose" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(NameEditor, { value: title, label: t("kb.manage.rename"), onSave: rename }) : title });
  const more = [
    ...canChange && latestShown ? [
      { label: t("kb.manage.move"), icon: "folderInput", onSelect: () => setMoving(true) },
      { label: t("resource.archive"), onSelect: () => void act("archive", () => api.team("POST", `${path}/archive`)).then((ok) => {
        if (ok) {
          ctx.reloadTree();
          ctx.go({ kind: "space", id: spaceId });
          ctx.notify(t("artifacts.deletedTab"), "neutral", async () => {
            await api.team("POST", `${ctx.base}/deleted/${encodeURIComponent(view.id)}/restore`);
            ctx.reloadTree();
          });
        }
      }) },
      { label: t("kb.manage.purge"), icon: "trash", danger: true, onSelect: () => setDeleting({ revision: doc?.revision }) }
    ] : [],
    // Archived, it is read-only: an editor of its space may only bring it back or delete it for good.
    ...doc?.archived && doc.canRestore ? [
      { label: t("artifacts.deleted.restore"), onSelect: () => void act("restore", () => api.team("POST", `${ctx.base}/deleted/${encodeURIComponent(view.id)}/restore`, { body: {} }), t("kb.manage.restored", { title })).then((ok) => {
        if (ok) {
          reload();
          ctx.reloadTree();
        }
      }) },
      { label: t("kb.manage.purge"), icon: "trash", danger: true, onSelect: () => setDeleting({ revision: doc.revision }) }
    ] : []
  ];
  const rail = commentsOpen && latestShown || kui && kui.hasOutline(body);
  const overHeading = (event) => {
    if (!consoleLink) return;
    const target = event.target.closest("h1[id], h2[id], h3[id], h4[id]");
    if (!target) {
      if (!event.target.closest(".twui-kb-anchor")) setHovered(null);
      return;
    }
    const box2 = target.getBoundingClientRect();
    const top = box2.top + box2.height / 2;
    if (hovered?.id !== target.id || hovered.top !== top) setHovered({ id: target.id, top, left: box2.left });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-kb-doc", "aria-label": title, children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("header", { className: "twui-kb-doc-head", children: [
      space && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("button", { type: "button", className: "twui-kb-back", onClick: () => ctx.go({ kind: "space", id: space.id }), children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "arrowLeft", size: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: space.name })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-sep", "aria-hidden": "true" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-crumb", children: [
        folders.map((name, i) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-subtle", children: [
          name,
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "chevronRight", size: 12 })
        ] }, i)),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("strong", { children: title })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-version twui-subtle", children: [
        t("kb.versionN", { n: view.version ?? shownVersion ?? "" }),
        current && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
          " · ",
          ago(t, current.createdAt)
        ] }),
        current?.actor === "agent" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "bot", size: 14, label: t("kb.agent") })
      ] }),
      fromCopy && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { outline: true, title: t("kb.fromCopyHint"), children: t("kb.fromCopy") }),
      online === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "warning", outline: true, children: t("kb.offline") }),
      doc?.archived && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { outline: true, children: t("artifacts.deletedTab") }),
      doc && !doc.canEdit && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { outline: true, children: t("kb.readOnly") }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-doc-actions", children: [
        editingNow === "edit" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { ref: setSlot, className: "twui-kb-slot" }),
        view.version && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => set({ version: void 0 }), children: t("kb.backToLatest") }),
        latestShown && reading && kui && doc && !doc.archived && !doc.canEdit && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "secondary", icon: "pullRequest", onClick: () => setEditing("propose"), children: t("kb.edit.suggest") }),
        latestShown && tab === "read" && editingNow !== "propose" && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-kb-toggle", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Button,
            {
              size: "sm",
              variant: "ghost",
              icon: "messageSquare",
              "aria-pressed": commentsOpen,
              "aria-label": t("kb.comments.title"),
              title: t("kb.comments.title"),
              onClick: () => setCommentsOpen((x) => !x)
            }
          ),
          openThreads > 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-count", "aria-hidden": "true", children: openThreads })
        ] }),
        doc && editingNow !== "propose" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          Button,
          {
            size: "sm",
            variant: "ghost",
            icon: "history",
            "aria-pressed": tab === "history",
            "aria-label": t("kb.history"),
            title: t("kb.history"),
            onClick: () => set({ tab: tab === "history" ? "read" : "history", compare: void 0 })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ActionMenu, { label: t("kb.more"), items: more })
      ] })
    ] }),
    agent.start && doc && latestShown && tab === "read" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Button,
      {
        className: "twui-kb-doc-ask",
        variant: "primary",
        icon: "bot",
        onClick: () => agent.start(`${t("agent.document", { title, citation: `knowledge:${view.id}@${doc.version}` })}

${t("agent.document.askTemplate")}`),
        children: t("agent.askSend")
      }
    ),
    latestShown && !!waiting.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-notice", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "pullRequest", size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: toDecide ? t("kb.pendingToDecide", { n: toDecide }) : t("kb.pendingMine", { n: waiting.length }) }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => ctx.go({ kind: "proposals", id: waiting.length === 1 ? waiting[0].id : void 0 }), children: t(toDecide ? "kb.reviewChanges" : "kb.pendingOpen") })
    ] }),
    latestShown && mention && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-notice", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "atSign", size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { children: t("kb.mentionNotice") }),
      mention.heading && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => scrollToAnchor(headingSlug(mention.heading)), children: t("kb.mentionOpen") })
    ] }),
    " ",
    tab === "history" && doc ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-history", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { className: "twui-kb-title", children: t("kb.history") }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
        History,
        {
          ctx,
          doc,
          path,
          compare: view.compare,
          kui,
          onRestored: reload,
          onView: (n) => set({ version: n === doc.currentVersion ? void 0 : n, tab: "read", compare: void 0 }),
          onCompare: (n) => set({ compare: n })
        }
      )
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-kb-top", children: editingNow ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { ref: setTopSlot }) : kui ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(kui.Top, { locale, text, coverImage, members: ctx.members, children: heading }) : heading }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-doc-body", "data-rail": editingNow !== "propose" && rail ? "" : void 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-main", ref: readRef, children: [
          kui === void 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentSkeleton, {}),
          kui === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("pre", { className: "twui-kb-plain", children: body }),
          kui && editingNow && doc && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            DocumentEditor,
            {
              team: ctx.team,
              kui,
              doc,
              path,
              proposing: editingNow === "propose",
              inPlace: editingNow === "edit",
              statusSlot: slot,
              topSlot,
              heading,
              coverImage,
              onComment: editingNow === "edit" ? comment : void 0,
              onCopyHeading: consoleLink ? copySection : void 0,
              members: ctx.members,
              documents: linkable,
              resolve,
              attachment,
              member,
              onNavigate: navigate,
              notify: ctx.notify,
              onSaved: () => {
                reload();
                ctx.reloadTree();
                ctx.reloadMentions();
              },
              onAttached: (file) => setAdded((list) => [...list, file]),
              onClose: () => setEditing(null)
            },
            view.id
          ),
          kui && !editingNow && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-text", onMouseOver: overHeading, onMouseLeave: () => setHovered(null), children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
              kui.CommentedReader,
              {
                locale,
                body,
                resolve,
                attachment,
                member,
                onNavigate: navigate,
                label: title,
                comments: latestShown ? comments.marks : [],
                activeComment,
                onCommentClick: (id) => {
                  setActiveComment(id);
                  setCommentsOpen(true);
                },
                onQuote: (next) => setPicked(latestShown ? next : null)
              },
              `${view.id}@${shownVersion}:${files ? 1 : 0}:${doc ? 1 : 0}`
            ),
            hovered && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
              "button",
              {
                type: "button",
                className: "twui-kb-anchor",
                style: { top: hovered.top, left: hovered.left },
                "aria-label": t("kb.sectionLink"),
                title: t("kb.sectionLink"),
                onClick: () => {
                  copySection(hovered.id);
                  setHovered(null);
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "link", size: 13 })
              }
            )
          ] }),
          !editingNow && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-below", children: [
            current && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h3", { children: t("kb.lastChange") }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(ByOrigin, { person: ctx.person(current.author), origin: current, children: [
                " · ",
                ago(t, current.createdAt)
              ] }),
              current.note && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-artifact-note", children: current.note })
            ] }),
            !!known.size && files && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h3", { children: t("kb.attachments") }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "twui-kb-links", children: [...known.values()].map((a) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("li", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("a", { href: `${files}${encodeURIComponent(a.name)}`, target: "_blank", rel: "noopener noreferrer", children: a.name }),
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: size(a.size) })
              ] }, a.name)) })
            ] }),
            !!doc?.backlinks.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h3", { children: t("kb.backlinks") }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "twui-kb-links", children: doc.backlinks.map((b) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", onClick: () => ctx.go({ kind: "document", id: b.id }), children: b.title }) }, b.id)) })
            ] })
          ] })
        ] }),
        editingNow !== "propose" && rail && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("aside", { className: "twui-kb-rail", children: commentsOpen && latestShown ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          CommentsRail,
          {
            path,
            version: doc.version,
            threads: comments.threads,
            failed: comments.data === null,
            reload: comments.reload,
            quote,
            onQuoteDone: () => setQuote(null),
            active: activeComment,
            onActive: setActiveComment,
            person: ctx.person,
            notify: ctx.notify
          }
        ) : kui && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-kb-outline", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(kui.Outline, { locale, body, scroller: document.querySelector(".twui-shell-body") }, shownVersion) }) })
      ] })
    ] }),
    picked && !editingNow && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Button,
      {
        size: "sm",
        variant: "secondary",
        icon: "messageSquare",
        className: "twui-kb-quote",
        style: { top: picked.top + 6, left: picked.left },
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => comment(picked),
        children: t("kb.comment")
      }
    ),
    moving && doc && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Confirm, { title: t("kb.manage.moveTitle", { title }), cancelLabel: t("common.close"), onCancel: () => setMoving(false), children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      MoveDocument,
      {
        space,
        folderId: doc.folderId,
        busy: busy === "move",
        onMove: (folderId) => void act("move", () => api.team("PATCH", path, { body: { folderId } }).then(() => {
          setMoving(false);
          reload();
          ctx.reloadTree();
        }), t("kb.manage.moved"))
      }
    ) }),
    deleting && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Confirm,
      {
        tone: "warning",
        title: t("kb.manage.purgeTitle", { title }),
        description: t("kb.manage.purgeNote"),
        confirmLabel: t("kb.manage.purge"),
        cancelLabel: t("common.cancel"),
        busy: busy === "delete",
        onConfirm: () => void act("delete", () => api.team("DELETE", `${path}/permanent`, { query: { revision: deleting.revision ?? "" } }), t("kb.manage.purged", { title })).then((ok) => {
          setDeleting(void 0);
          if (ok) {
            ctx.reloadTree();
            ctx.go(spaceId ? { kind: "space", id: spaceId } : { kind: "home" });
          }
        }),
        onCancel: () => setDeleting(void 0)
      }
    )
  ] });
}
function scrollToAnchor(anchor) {
  if (!anchor) return;
  setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ block: "start" }), 50);
}
function History({ ctx, doc, path, compare, kui, onView, onCompare, onRestored }) {
  const t = useT();
  const { busy, act } = useAct(ctx.notify);
  const versions = [...doc.versions].sort((a, b) => b.number - a.number);
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-stack", children: [
    compare && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Compare, { path, n: compare, title: doc.title, kui }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ol", { className: "twui-artifact-versions", children: versions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("li", { "aria-current": v.number === compare, children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-artifact-dot", "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-artifact-version", onClick: () => onView(v.number), children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("strong", { children: v.number === doc.currentVersion ? t("kb.latest", { n: v.number }) : t("kb.versionN", { n: v.number }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-subtle", children: [
            " · ",
            ago(t, v.createdAt)
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ByOrigin, { person: ctx.person(v.author), origin: v }),
        v.note && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-subtle", children: v.note }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-editbar-actions", children: [
          v.number > 1 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "columns", "aria-pressed": v.number === compare, onClick: () => onCompare(v.number), children: t("kb.whatChanged") }),
          doc.canEdit && v.number !== doc.currentVersion && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Button,
            {
              size: "sm",
              variant: "ghost",
              icon: "restore",
              busy: busy === String(v.number),
              disabled: !!busy,
              onClick: () => void act(String(v.number), () => api.team("POST", `${path}/versions/${v.number}/restore`).then(onRestored), t("kb.manage.restoredVersion", { n: v.number })),
              children: t("kb.manage.restoreVersion", { n: v.number })
            }
          )
        ] })
      ] })
    ] }, v.number)) })
  ] });
}
function Compare({ path, n, title, kui }) {
  const t = useT();
  const [texts] = useRead(() => Promise.all([n - 1, n].map((v) => api.team("GET", path, { query: { version: String(v) } }).then((d) => d.text))), [path, n]);
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-label": t("kb.compareTitle", { n }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h3", { className: "twui-kb-h3", children: t("kb.compareTitle", { n }) }),
    (texts === void 0 || kui === void 0) && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentSkeleton, {}),
    (texts === null || kui === null) && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, {}),
    texts && kui && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      kui.Diff,
      {
        locale: t.locale === "zh-CN" ? "zh-CN" : "en",
        before: readableBody(texts[0], title),
        after: readableBody(texts[1], title),
        beforeLabel: t("kb.versionN", { n: n - 1 }),
        afterLabel: t("kb.versionN", { n })
      }
    )
  ] });
}
function Proposals({ ctx, id }) {
  return id ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ProposalDetailView, { ctx, id }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ProposalList, { ctx });
}
function ProposalList({ ctx }) {
  const t = useT();
  const [list, setList] = (0, import_react18.useState)("pending");
  const [data, reload] = useRead(() => api.team("GET", `${ctx.base}/proposals`, list === "pending" ? { query: { state: "pending" } } : {}), [ctx.base, list]);
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-label": t("kb.proposals"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Head, { title: t("kb.proposals"), note: t("kb.proposalsNote"), link: ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/proposals` }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      SegmentedTabs,
      {
        label: t("kb.proposals"),
        value: list,
        onChange: setList,
        items: [{ id: "pending", label: t("kb.state.pending") }, { id: "all", label: t("kb.allProposals") }]
      }
    ),
    data === void 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 2 }),
    data === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, { retry: reload }),
    data && !data.proposals.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t(list === "pending" ? "kb.noPending" : "kb.noProposals") }),
    data && !!data.proposals.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-resource-list", children: data.proposals.map((p) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Item,
      {
        icon: "pullRequest",
        title: p.documentTitle,
        onActivate: () => ctx.go({ kind: "proposals", id: p.id }),
        subtitle: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(ByOrigin, { person: ctx.person(p.author), origin: p, children: [
          " · ",
          t("kb.onVersion", { n: p.baseVersion }),
          " · ",
          ago(t, p.createdAt)
        ] }),
        description: p.note || void 0,
        tags: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ProposalBadges, { p })
      },
      p.id
    )) })
  ] });
}
function ProposalBadges({ p }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: p.state === "pending" ? "accent" : p.state === "accepted" ? "success" : "neutral", outline: true, children: t(`kb.state.${p.state}`) }),
    p.stale && p.state === "pending" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "warning", outline: true, children: t("kb.stale") }),
    p.canDecide && p.state === "pending" && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "accent", children: t("kb.toDecide") })
  ] });
}
function ProposalDetailView({ ctx, id }) {
  const t = useT();
  const kui = useKnowledge();
  const [p, reload] = useRead(() => api.team("GET", `${ctx.base}/proposals/${encodeURIComponent(id)}`), [ctx.base, id]);
  const { busy, act } = useAct(ctx.notify);
  const [declining, setDeclining] = (0, import_react18.useState)(false);
  const [reason, setReason] = (0, import_react18.useState)("");
  const [showAs, setShowAs] = (0, import_react18.useState)("text");
  const decide = (how, done) => act(how, () => api.team("POST", `${ctx.base}/proposals/${encodeURIComponent(id)}/${how}`, how === "decline" ? { body: { reason: reason.trim() } } : {}).then(() => {
    reload();
    ctx.reloadTree();
    ctx.reloadPending();
  }), t(done));
  const back = /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "arrowLeft", onClick: () => ctx.go({ kind: "proposals" }), children: t("kb.proposals") });
  if (p === void 0) return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", children: [
    back,
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentSkeleton, {})
  ] });
  if (p === null) return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", children: [
    back,
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, { retry: reload })
  ] });
  const consoleLink = ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/proposals/${encodeURIComponent(p.id)}`;
  const pending = p.state === "pending";
  const mine = p.author.id === ctx.me;
  const locale = t.locale === "zh-CN" ? "zh-CN" : "en";
  const before = readableBody(p.baseText, p.documentTitle), after = readableBody(p.text, p.documentTitle);
  const name = personName(ctx.person(p.author)) ?? t("inbox.someone");
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-label": p.documentTitle, children: [
    back,
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-kb-title-link", onClick: () => ctx.go({ kind: "document", id: p.documentId }), children: p.documentTitle }) }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-meta", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ProposalBadges, { p }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: [t("kb.onVersion", { n: p.baseVersion }), ago(t, p.createdAt)].join(" · ") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-editbar-actions", children: [
        pending && mine && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "restore", busy: busy === "withdraw", disabled: !!busy, onClick: () => void decide("withdraw", "kb.decide.withdrawn"), children: t("kb.decide.withdraw") }),
        pending && p.canDecide && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "secondary", icon: "close", disabled: !!busy, onClick: () => setDeclining(true), children: t("kb.decide.decline") }),
        pending && p.canDecide && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "primary", icon: "check", busy: busy === "accept", disabled: !!busy || p.stale, onClick: () => void decide("accept", "kb.decide.accepted"), children: t("kb.decide.accept") }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ActionMenu, { label: t("kb.more"), items: consoleLink ? [{ label: t("knowledge.console"), icon: "external", onSelect: () => open(consoleLink) }] : [] })
      ] })
    ] }),
    p.stale && pending && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-kb-notice", role: "alert", children: t("kb.staleNote") }),
    p.state === "declined" && p.reason && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-kb-notice", children: t("kb.declinedWhy", { reason: p.reason }) }),
    p.state === "accepted" && p.version > 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "twui-muted", children: [
      t("kb.acceptedAs", { n: p.version }),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "twui-link", onClick: () => ctx.go({ kind: "document", id: p.documentId, version: p.version }), children: t("kb.versionN", { n: p.version }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-proposal", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          SegmentedTabs,
          {
            label: t("kb.showAs"),
            value: showAs,
            onChange: setShowAs,
            items: [{ id: "text", label: t("kb.inText") }, { id: "lines", label: t("kb.byLine") }]
          }
        ),
        kui === void 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentSkeleton, {}),
        kui === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, {}),
        kui && (showAs === "text" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(kui.InlineDiff, { locale, before, after }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(kui.Diff, { locale, before, after, beforeLabel: t("kb.versionN", { n: p.baseVersion }), afterLabel: t("kb.proposed") }))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("aside", { className: "twui-kb-proposal-side", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-kb-proposer", children: [
          p.actor === "agent" ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-kb-tile", "data-agent": "", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Icon, { name: "bot", size: 18 }) }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(PersonAvatar, { id: p.author.id, name: p.author.name, image: ctx.person(p.author).image, size: 36 }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("strong", { children: p.actor === "agent" ? t("artifacts.madeBy", { name }) : name }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "twui-subtle", children: [
              p.actor === "agent" && (p.sessionId || p.computer) && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AgentSource, { sessionId: p.sessionId, computer: p.computer }),
                " · "
              ] }),
              ago(t, p.createdAt)
            ] })
          ] })
        ] }),
        p.note && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h3", { children: t("kb.why") }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { children: p.note })
        ] })
      ] })
    ] }),
    declining && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Confirm,
      {
        title: t("kb.decide.declineTitle", { title: p.documentTitle }),
        description: t("kb.decide.declineNote"),
        confirmLabel: t("kb.decide.decline"),
        cancelLabel: t("common.cancel"),
        busy: busy === "decline",
        onConfirm: () => void decide("decline", "kb.decide.declined").then(() => {
          setDeclining(false);
          setReason("");
        }),
        onCancel: () => setDeclining(false),
        children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Input, { "data-autofocus": true, value: reason, maxLength: 500, placeholder: t("kb.decide.reason"), "aria-label": t("kb.decide.reason"), onChange: (e) => setReason(e.target.value) })
      }
    )
  ] });
}
function Mentions({ ctx }) {
  const t = useT();
  const [data, reload] = useRead(() => api.team("GET", `${ctx.base}/mentions`), [ctx.base]);
  const mentions = useSeenSummary(ctx.team, "knowledgeMentions", !!data);
  const unread = mentions.documents && new Map(mentions.documents.map((d) => [d.documentId, d.through]));
  const isUnread = (d) => !d.mentionSeen && (unread ? !!d.mentionedAt && unread.get(d.id) === d.mentionedAt : isNew(d.mentionedAt, mentions.seen));
  const spaceName = new Map(ctx.tree.spaces.map((s) => [s.id, s.name]));
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-label": t("kb.mentions"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Head, { title: t("kb.mentions"), note: t("kb.mentionsNote"), link: ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/mentions` }),
    !!mentions.count && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", ref: mentions.ref, children: t("kb.newMentions", { count: mentions.count }) }),
    data === void 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 2 }),
    data === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, { retry: reload }),
    data && !data.documents.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t("kb.noMentions") }),
    data && !!data.documents.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-resource-list", children: data.documents.map((d) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Item,
      {
        icon: "atSign",
        title: isUnread(d) ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("strong", { children: d.title }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(DocumentDot, { level: "info" })
        ] }) : d.title,
        onActivate: () => ctx.go({ kind: "document", id: d.id, anchor: d.heading ? headingSlug(d.heading) : void 0 }),
        subtitle: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "twui-subtle", children: [spaceName.get(d.spaceId), d.mentionedAt && ago(t, d.mentionedAt)].filter(Boolean).join(" · ") }),
        description: mentionLine(t, ctx, d.snippet)
      },
      d.id
    )) })
  ] });
}
function DeletedList({ ctx, spaceId }) {
  const t = useT();
  const [data, reload] = useRead(() => api.team("GET", `${ctx.base}/deleted`), [ctx.base]);
  useResourceRefresh(reload);
  const spaces = new Map(ctx.tree.spaces.map((s) => [s.id, s]));
  const current = spaces.get(spaceId ?? "");
  const [query, setQuery] = (0, import_react18.useState)("");
  const documents = data?.documents.filter((d) => (!spaceId || d.spaceId === spaceId) && d.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const { busy, act } = useAct(ctx.notify);
  const [destinations, setDestinations] = (0, import_react18.useState)({});
  const [purging, setPurging] = (0, import_react18.useState)(null);
  const restore = (d) => act(d.id, () => api.team("POST", `${ctx.base}/deleted/${encodeURIComponent(d.id)}/restore`, { body: destinations[d.id] === void 0 ? void 0 : { folderId: destinations[d.id] } }).then(() => {
    reload();
    ctx.reloadTree();
  }), t("kb.manage.restored", { title: d.title }));
  const purge = (d) => act(d.id, () => api.team("DELETE", `${ctx.base}/deleted/${encodeURIComponent(d.id)}`, { query: { revision: d.revision ?? "" } }).then(() => {
    reload();
    ctx.reloadTree();
  }), t("kb.manage.purged", { title: d.title }));
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "twui-stack", "aria-label": t("kb.deleted"), children: [
    current && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "arrowLeft", onClick: () => ctx.go({ kind: "space", id: current.id }), children: current.name }) }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Head, { title: t("kb.deleted"), note: t("kb.deletedNote"), link: ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/deleted` }),
    data === void 0 && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(RowsSkeleton, { count: 2 }),
    data === null && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Failed, { retry: reload }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-archive-toolbar", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Input, { icon: "search", type: "search", value: query, onChange: (event) => setQuery(event.target.value), "aria-label": t("resource.search"), placeholder: t("resource.search") }) }),
    documents && !documents.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "twui-muted", children: t(query.trim() ? "empty.noMatch" : "kb.noDeleted") }),
    documents && !!documents.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "twui-archive-list", children: documents.map((d) => {
      const by = ctx.person(d.deletedBy);
      const space = spaces.get(d.spaceId);
      const missing = !!d.folderId && !space?.folders.some((folder) => folder.id === d.folderId);
      return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { id: `twui-deleted-${d.id}`, children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
        Item,
        {
          icon: "fileText",
          title: d.title,
          subtitle: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Byline, { person: by, children: [
            t("kb.deletedBy", { name: personName(by) ?? t("inbox.someone"), when: ago(t, d.deletedAt) }),
            place(spaces.get(d.spaceId), d.folderId).join(" / ")
          ].filter(Boolean).join(" · ") }),
          actions: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "secondary", icon: "restore", busy: busy === d.id && !purging, disabled: !!busy || missing && destinations[d.id] === void 0, onClick: () => void restore(d), children: t("kb.manage.restore") }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button, { size: "sm", variant: "ghost", icon: "trash", disabled: !!busy, onClick: () => setPurging(d), children: t("kb.manage.purge") })
          ] }),
          children: missing && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "twui-archive-destination", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("label", { htmlFor: `twui-restore-folder-${d.id}`, children: t("resource.destination") }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
              "select",
              {
                id: `twui-restore-folder-${d.id}`,
                "aria-describedby": `twui-restore-access-${d.id}`,
                value: destinations[d.id] ?? "-",
                onChange: (e) => setDestinations((old) => ({ ...old, [d.id]: e.target.value })),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { disabled: true, value: "-", children: "—" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: "", children: space?.name }),
                  space?.folders.map((f) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: f.id, children: f.name }, f.id))
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("small", { id: `twui-restore-access-${d.id}`, children: t(space?.reading === "team" ? "resource.teamAccess" : "resource.memberAccess") })
          ] })
        }
      ) }, d.id);
    }) }),
    purging && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
      Confirm,
      {
        tone: "warning",
        title: t("kb.manage.purgeTitle", { title: purging.title }),
        description: t("kb.manage.purgeNote"),
        confirmLabel: t("kb.manage.purge"),
        cancelLabel: t("common.cancel"),
        busy: busy === purging.id,
        onConfirm: () => void purge(purging).then(() => setPurging(null)),
        onCancel: () => setPurging(null)
      }
    )
  ] });
}

// src/web/LoopWorkspace.tsx
var import_react20 = require("react");

// src/web/Loops.tsx
var import_react19 = require("react");
var import_jsx_runtime20 = require("react/jsx-runtime");
function dueLabel(t, iso, now = Date.now()) {
  const hours = (Date.parse(iso) - now) / 36e5;
  if (!Number.isFinite(hours)) return "";
  if (hours < 0) return t("loops.overdue");
  return hours < 24 ? t("loops.dueHours", { count: Math.max(1, Math.round(hours)) }) : t("loops.dueDays", { count: Math.round(hours / 24) });
}
function later(now = /* @__PURE__ */ new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return { hour: new Date(now.getTime() + 36e5), tomorrow };
}
function loopPrompt(t, l, owner) {
  const replies = l.events.filter((e) => e.type === "replied").map((e) => t("loops.prompt.reply", { who: personName(e.by) ?? t("inbox.someone"), body: e.body }));
  const first = l.events[0]?.body ?? "";
  const head = owner ? t("loops.prompt.bring", { title: l.title, body: first }) : t("loops.prompt.handle", { id: l.id, kind: t(`loops.kind.${l.kind}`), owner: personName(l.owner) ?? t("inbox.someone"), title: l.title, body: first });
  return [head, ...replies].join("\n\n");
}
async function prepareLoopHandoff(t, l, at, server2) {
  const url = `${server2.replace(/\/+$/, "")}/${at}`;
  let suggestion = null;
  if (l.assist) {
    try {
      const guidance = await api.team("POST", `${at}/guidance`, { body: {} });
      if (guidance.basedOn === l.events.at(-1)?.id) suggestion = guidance.action;
    } catch {
    }
  }
  const parts = [t("loops.prompt.handle", { id: l.id, kind: t(`loops.kind.${l.kind}`), owner: personName(l.owner) ?? t("inbox.someone"), title: l.title, body: l.events[0]?.body ?? "" }), url];
  if (l.dueAt) parts.push(t("loopPage.handoff.due", { at: l.dueAt }));
  const refs = [...new Set(l.events.flatMap((e) => e.refs ?? []))];
  if (refs.length) parts.push(t("loopPage.handoff.refs", { refs: refs.join(", ") }));
  for (const e of l.events.slice(1)) if (e.body) parts.push(`${personName(e.by)} · ${e.type}
${e.body}
${url}#loop-event-${encodeURIComponent(e.id)}`);
  if (suggestion) parts.push(t("loopPage.handoff.suggested", { action: suggestion.text }) + "\n" + suggestion.evidence.map((e) => `- “${e.quote}” (${url}#loop-event-${encodeURIComponent(e.eventId)})`).join("\n"));
  parts.push(t("loopPage.handoff.plan", { id: l.id }));
  return parts.join("\n\n");
}

// src/web/LoopWorkspace.tsx
var import_jsx_runtime21 = require("react/jsx-runtime");
var LOOP_BOXES = ["waiting", "mine", "done", "archived"];
var kinds = ["ask", "do", "review", "handoff"];
var pathFor = (team2) => `teams/${encodeURIComponent(team2)}`;
var encoded = encodeURIComponent;
var isOpen = (l) => !l.archived && ["pending", "in_progress", "awaiting"].includes(l.state);
var answering = (l, me) => (l.role === "responder" || l.role === null && l.audience === "everyone" && l.owner.id !== me) && (l.myState === null || ["pending", "in_progress"].includes(l.myState));
function loopTiers(loops, now = Date.now()) {
  const soon = [], rest = [], deferred = [];
  for (const l of loops) (l.snoozedUntil ? deferred : l.dueAt && Date.parse(l.dueAt) - now < 864e5 ? soon : rest).push(l);
  return { soon, rest, deferred };
}
var localDate = (iso) => iso ? new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "";
var sent = (f) => ({ kind: f.kind, title: f.title.trim(), body: f.body.trim(), everyone: f.everyone, to: f.everyone ? [] : f.to, dueAt: f.due ? new Date(f.due).toISOString() : null });
var ready = (f) => !!(f.title.trim() && f.body.trim() && (f.everyone || f.to.length));
function useWords() {
  const t = useT();
  return (key, values) => t(`loopPage.${key}`, values);
}
function HomeCollaboration({ team: team2, server: server2, onOpen, assistant, assistantAvatar, assistantUnavailable }) {
  const t = useT();
  const quick = (key) => t(`home.work.quick.${key}`);
  const [launchFailed, setLaunchFailed] = (0, import_react20.useState)(false);
  const launch = (prompt) => {
    if (!assistant) return;
    setLaunchFailed(false);
    try {
      assistant(prompt);
    } catch {
      setLaunchFailed(true);
    }
  };
  const base2 = pathFor(team2);
  const [mine, reloadMine] = useRead(() => api.team("GET", `${base2}/loops`, { query: { box: "mine" } }), [team2]);
  const [waiting, reloadWaiting] = useRead(() => api.team("GET", `${base2}/loops`, { query: { box: "waiting" } }), [team2]);
  const [drafts, reloadDrafts] = useRead(() => api.team("GET", `${base2}/loop-drafts`), [team2]);
  const loaded = !!mine && !!waiting && !!drafts;
  const failed = mine === null || waiting === null || drafts === null;
  const reload = () => {
    reloadMine();
    reloadWaiting();
    reloadDrafts();
  };
  const latest = (0, import_react20.useRef)(reload);
  latest.current = reload;
  (0, import_react20.useEffect)(() => {
    const again = () => {
      if (document.visibilityState === "visible") latest.current();
    };
    const timer2 = setInterval(again, 2e4);
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer2);
      window.removeEventListener("focus", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, []);
  const rows = /* @__PURE__ */ new Map();
  for (const box2 of ["mine", "waiting"]) {
    for (const l of (box2 === "mine" ? mine : waiting)?.loops ?? []) {
      const id = `loop-${l.id}`, old = rows.get(id);
      const active = l.state === "in_progress";
      const status = /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: active ? "accent" : l.state === "done" ? "success" : "neutral", dot: true, children: t(`loopPage.state.${l.state}`) });
      rows.set(id, { id, title: l.title, owner: l.owner, view: { kind: "loop", id: l.id }, status, updatedAt: l.updatedAt, mine: box2 === "mine" || !!old?.mine, waiting: box2 === "waiting" || !!old?.waiting, draft: false });
    }
  }
  for (const d of drafts?.drafts ?? []) {
    const id = d.loop ? `loop-${d.loop.id}` : `draft-${d.id}`, old = rows.get(id);
    const status = /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, children: t(d.actor === "agent" ? "loopPage.draft.byAgent" : "loopPage.draft.byYou") });
    rows.set(id, { id, title: d.loop?.title || d.title, owner: d.loop?.owner, view: { kind: "draft", id: d.id }, status, updatedAt: d.updatedAt, mine: !!old?.mine, waiting: true, draft: true });
  }
  const shown = [...rows.values()].sort((a, b) => Number(b.waiting) - Number(a.waiting) || Number(b.draft) - Number(a.draft) || b.updatedAt.localeCompare(a.updatedAt)).slice(0, 10);
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twui-stack", "aria-labelledby": "teamwork-home-collaboration", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("style", { children: styles }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(SectionTitle, { id: "teamwork-home-collaboration", title: t("home.start"), note: t("home.work.note"), action: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(Button, { size: "sm", variant: "ghost", className: "twlp-home-assistant", disabled: !assistant, title: assistant ? void 0 : assistantUnavailable ?? quick("noAssistant"), onClick: () => launch(), children: [
      assistantAvatar && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twlp-home-assistant-avatar", children: assistantAvatar }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twlp-home-assistant-label", children: t("home.work.askAssistant") })
    ] }) }),
    failed && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "twui-muted", role: "alert", children: [
      t("home.collaborationFailed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
    ] }),
    launchFailed && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", role: "alert", children: quick("failed") }),
    loaded && !failed && !shown.length ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-home-quick", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twlp-home-shortcuts", children: ["progress", "pending", "today"].map((id) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "twlp-home-shortcut", disabled: !assistant, onClick: () => launch(quick(`${id}.prompt`)), children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "bot", size: 16 }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: quick(`${id}.title`) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: quick(`${id}.description`) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "arrowRight", size: 14 })
      ] }, id)) }),
      !assistant && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { children: assistantUnavailable ?? quick("noAssistant") })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twlp-home-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("table", { className: "twlp-home-table", "aria-label": t("home.start"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("th", { scope: "col", children: t("home.work.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("th", { scope: "col", children: t("home.work.category") }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("th", { scope: "col", children: t("home.work.status") }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("th", { scope: "col", children: t("home.work.updated") })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("tbody", { children: [
        shown.map((row) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("tr", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "twlp-home-title", onClick: () => onOpen(row.view), children: [
            row.owner ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(PersonAvatar, { id: row.owner.id, name: row.owner.name, image: accountImage(row.owner.image, server2), size: 16 }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "bot", size: 16 }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twlp-home-label", children: row.title })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { className: "twlp-home-categories", children: [
            row.mine && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: t("home.work.mine") }),
            row.waiting && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: t("home.work.waiting") })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("td", { children: row.status }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("time", { dateTime: row.updatedAt, children: ago(t, row.updatedAt) }) })
        ] }, row.id)),
        !loaded && !failed && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("td", { colSpan: 4, children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { role: "status", children: t("loopPage.workspace.loading") }) }) })
      ] })
    ] }) })
  ] });
}
function LoopWorkspace({ state, team: team2, me, notify, actionsTarget, initialView }) {
  const t = useWords();
  const common = useT();
  const agent = useAgent();
  const base2 = pathFor(team2);
  const [view, setView] = (0, import_react20.useState)(() => initialView ?? { kind: "list" });
  (0, import_react20.useEffect)(() => {
    if (initialView) setView(initialView);
  }, [initialView]);
  const [query, setQuery] = (0, import_react20.useState)("");
  const [box2, setBox] = (0, import_react20.useState)("waiting");
  const [deleting, setDeleting] = (0, import_react20.useState)();
  const [busy, setBusy] = (0, import_react20.useState)(false);
  const lock = (0, import_react20.useRef)(false);
  const [failure2, setFailure] = (0, import_react20.useState)(false);
  const [members, reloadMembers] = useRead(() => api.team("GET", base2).then((x) => x.members.map((m) => ({ ...m, id: m.userId }))), [team2]);
  const [list, reloadList] = useRead(() => api.team("GET", `${base2}/loops`, { query: { box: box2 } }), [team2, box2]);
  const [drafts, reloadDrafts] = useRead(() => api.team("GET", `${base2}/loop-drafts`).then((x) => x.drafts), [team2]);
  const [detail, reloadDetail] = useRead(() => view.kind === "loop" ? api.team("GET", `${base2}/loops/${encoded(view.id)}`) : Promise.resolve(null), [team2, view.kind === "loop" ? view.id : ""]);
  const [counts, setCounts] = (0, import_react20.useState)();
  (0, import_react20.useEffect)(() => {
    if (list) setCounts(list.counts);
  }, [list]);
  const refresh = () => {
    reloadList();
    reloadDrafts();
    reloadDetail();
  };
  const fresh = (0, import_react20.useRef)(refresh);
  fresh.current = refresh;
  (0, import_react20.useEffect)(() => {
    const again = () => {
      if (document.visibilityState === "visible") fresh.current();
    };
    const timer2 = setInterval(again, 2e4);
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer2);
      window.removeEventListener("focus", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, []);
  const run = async (work, success) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailure(false);
    try {
      const got = await work();
      if (success) notify(success);
      refresh();
      void refreshAttention();
      return got;
    } catch {
      setFailure(true);
      notify(common("loops.failed"), "danger");
      return void 0;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const act = (l, action, body = {}) => run(() => api.team("POST", `${base2}/loops/${encoded(l.id)}/${action}`, { body }));
  const handle = async (l) => {
    const at = `${base2}/loops/${encoded(l.id)}`;
    const prompt = await run(async () => {
      const detail2 = await api.team("GET", at);
      const draft2 = await prepareLoopHandoff(common, detail2, at, state.server);
      if (detail2.myState !== "in_progress") await api.team("POST", `${at}/claim`, { body: {} });
      return draft2;
    });
    if (prompt) agent.startDraft?.(prompt);
  };
  const back = () => {
    setView({ kind: "list" });
    setFailure(false);
  };
  const retry = () => {
    refresh();
    reloadMembers();
  };
  const error = /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { role: "alert", className: "twui-muted", children: [
    common("loops.listFailed"),
    " ",
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { size: "sm", onClick: retry, children: common("common.retry") })
  ] });
  const avatar = (p) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(PersonAvatar, { id: "userId" in p ? p.userId : p.id, name: p.name, image: accountImage(p.image, state.server), size: 28 });
  const openLoop = (id) => {
    setFailure(false);
    setView({ kind: "loop", id });
  };
  const others = (members ?? []).filter((m) => m.userId !== me);
  const invite = /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Invite, { state, team: team2, me });
  const steps = /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ol", { className: "twlp-steps", children: ["ask", "work", "close"].map((step, i) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("li", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { className: "twui-muted", children: [
      "0",
      i + 1
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: t(`guide.steps.${step}.title`) }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t(`guide.steps.${step}.body`) })
  ] }, step)) });
  const [memberQuery, setMemberQuery] = (0, import_react20.useState)("");
  const shownMembers = others.filter((m) => `${m.name ?? ""} ${m.handle}`.toLocaleLowerCase().includes(memberQuery.trim().replace(/^@/, "").toLocaleLowerCase()));
  const row = (l) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("li", { className: "twlp-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { className: "twlp-row-main", "aria-label": l.title, onClick: () => openLoop(l.id), children: [
      avatar(l.owner),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { className: "twlp-row-copy", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: t(l.owner.id === me ? "workspace.yours" : "workspace.from", { name: personName(l.owner) ?? "" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: l.title }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: t(l.state === "done" ? "workspace.closed" : l.state === "declined" ? "workspace.declined" : l.owner.id === me ? l.state === "awaiting" ? "workspace.reviewReply" : "workspace.waitingReply" : answering(l, me ?? "") ? "workspace.replyNeeded" : "workspace.following") })
      ] })
    ] }),
    l.audience === "everyone" && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: t("progress", l.progress) }),
    box2 !== "waiting" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, children: t(`state.${l.state}`) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: ago(common, l.updatedAt) })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { size: "sm", disabled: busy, onClick: () => answering(l, me ?? "") && agent.startDraft ? void handle(l) : openLoop(l.id), children: t(answering(l, me ?? "") ? "handle" : "readReplies") }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(ActionMenu, { label: t("more"), items: [
        ...l.snoozedUntil ? [{ label: t("snooze.wake"), onSelect: () => void act(l, "snooze", { until: null }) }] : [],
        { label: t("snooze.hour"), onSelect: () => void act(l, "snooze", { until: later().hour.toISOString() }) },
        { label: t("snooze.tomorrow"), onSelect: () => void act(l, "snooze", { until: later().tomorrow.toISOString() }) }
      ] })
    ] }),
    (l.owner.id === me || state.teams.find((x) => x.id === team2)?.role === "admin") && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(ActionMenu, { label: t("more"), items: [
      { label: common(box2 === "archived" ? "artifacts.deleted.restore" : "resource.archive"), onSelect: () => void run(async () => {
        const path = `${base2}/loops/${encoded(l.id)}`;
        await api.team("POST", `${path}/${box2 === "archived" ? "restore" : "archive"}`);
        if (box2 !== "archived") notify(common("artifacts.deletedTab"), "neutral", async () => {
          await api.team("POST", `${path}/restore`);
          refresh();
          void refreshAttention();
        });
      }) },
      { label: common("artifacts.deleted.purge"), danger: true, onSelect: () => setDeleting(l) }
    ] }),
    l.dueAt && isOpen(l) && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, tone: Date.parse(l.dueAt) < Date.now() ? "warning" : "neutral", children: dueLabel(common, l.dueAt) })
  ] }, l.id);
  const tiers = loopTiers(list?.loops ?? []);
  const tier = (title, rows) => rows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-tier", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: title }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: rows.map(row) })
  ] });
  const solo = !!members && others.length === 0;
  const draft = view.kind === "draft" ? drafts?.find((d) => d.id === view.id) : void 0;
  const archived = box2 === "archived";
  const shownLoops = archived ? list?.loops.filter((item) => item.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) : list?.loops;
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("style", { children: styles }),
    deleting && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Confirm, { confirmDanger: true, title: common("artifacts.deleted.purgeTitle", { title: deleting.title }), confirmLabel: common("artifacts.deleted.purge"), cancelLabel: common("common.cancel"), busy, onCancel: () => setDeleting(void 0), onConfirm: () => void run(async () => {
      await api.team("DELETE", `${base2}/loops/${encoded(deleting.id)}`, { query: { revision: deleting.revision ?? "" } });
      setDeleting(void 0);
    }) }),
    view.kind === "list" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
      !solo && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Portal, { into: actionsTarget, children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "primary", icon: "plus", onClick: () => setView({ kind: "new" }), children: t("new") }) }),
      members === null && error,
      solo && !archived && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-guide twlp-solo", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: t("solo.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("solo.lead") }),
        steps,
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-note", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: t("solo.start") }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { children: t("solo.invite") }),
          invite
        ] })
      ] }),
      (!solo || archived || !!list?.loops.length || !!drafts?.length) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-grid", "data-solo": solo || archived || void 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Tabs, { endAligned: "archived", label: t("title"), value: box2, onChange: setBox, items: LOOP_BOXES.map((id) => ({ id, label: id === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "archive", size: 14 }),
            common("artifacts.deletedTab")
          ] }) : t(`box.${id}`), count: counts?.[id] })) }),
          archived && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twui-archive-toolbar", children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Input, { icon: "search", type: "search", value: query, onChange: (event) => setQuery(event.target.value), "aria-label": common("resource.search"), placeholder: common("resource.search") }) }),
          (list === null || box2 === "waiting" && drafts === null) && error,
          (list === void 0 || box2 === "waiting" && drafts === void 0) && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(RowsSkeleton, { count: 3 }),
          archived && shownLoops?.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: common(query.trim() ? "empty.noMatch" : "resource.archiveEmpty") }),
          !archived && list && drafts && list.loops.length === 0 && (box2 !== "waiting" || drafts.length === 0) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-guide", "aria-label": t("guide.label"), children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: t(`empty.${box2}`) }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("guide.lead") }),
            steps,
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: t("guide.try") }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twlp-examples", children: kinds.map((kind) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { className: "twlp-example", onClick: () => setView({ kind: "new", example: kind }), children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: t(`guide.examples.${kind}.title`) }),
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: t(`guide.examples.${kind}.hint`) })
            ] }, kind)) }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("guide.unsent") })
          ] }),
          list && (list.loops.length > 0 || box2 === "waiting" && !!drafts?.length) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
            box2 === "waiting" && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("header", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: t(tiers.soon.length + tiers.rest.length + (drafts?.length ?? 0) ? "workspace.needsYou" : "workspace.caughtUp") }),
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t(tiers.soon.length + tiers.rest.length ? "workspace.next" : "workspace.laterHint") })
            ] }),
            box2 === "waiting" && !!drafts?.length && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-tier", children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: t("tier.drafts", { count: drafts.length }) }),
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: drafts.map((d) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { className: "twlp-draft", onClick: () => setView({ kind: "draft", id: d.id }), children: [
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, children: t(d.actor === "agent" ? "draft.byAgent" : "draft.byYou") }),
                /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { className: "twlp-row-copy", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: d.loop ? t("draft.replyTo", { title: d.loop.title }) : d.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: d.body })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: ago(common, d.updatedAt) })
              ] }) }, d.id)) })
            ] }),
            box2 !== "waiting" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { className: archived ? "twui-archive-loop-list" : void 0, children: shownLoops?.map(row) }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
              tier(t("tier.soon"), tiers.soon),
              tier(t("tier.rest"), tiers.rest),
              tiers.deferred.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("details", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("summary", { children: t("tier.later", { count: tiers.deferred.length }) }),
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: tiers.deferred.map(row) })
              ] })
            ] })
          ] })
        ] }),
        !solo && !archived && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("aside", { id: "twlp-members", className: "twlp-members", "aria-label": t("members.title"), children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: t("members.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("members.hint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { className: "twlp-members-search", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "search", size: 14 }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("input", { type: "search", value: memberQuery, "aria-label": t("members.search"), placeholder: t("members.search"), onChange: (e) => setMemberQuery(e.target.value) })
          ] }),
          members === void 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(RowsSkeleton, { count: 3 }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: shownMembers.map((m) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { className: "twlp-person", "aria-label": t("members.ask", { name: personName(m) ?? "" }), onClick: () => setView({ kind: "new", to: m.userId }), children: [
            avatar(m),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: personName(m) }),
              /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { className: "twui-muted", children: [
                "@",
                m.handle
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "chevronRight", size: 14 })
          ] }) }, m.userId)) }),
          !!members && shownMembers.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t(others.length ? "members.noMatch" : "members.empty") }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "twlp-members-everyone", onClick: () => setView({ kind: "new", everyone: true }), children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "users", size: 16 }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: t("members.everyone") }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "arrowRight", size: 14 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Invite, { state, team: team2, me, variant: "ghost" })
        ] })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "ghost", icon: "arrowLeft", className: "twlp-back", onClick: back, children: t("back") }),
      failure2 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { role: "alert", className: "twui-muted", children: common("loops.failed") }),
      view.kind === "new" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Composer, { server: state.server, members: others, assist: !!list?.assist, busy, initial: view, run, base: base2, opened: openLoop }, `new:${view.to}:${view.example}:${view.everyone}`) : view.kind === "draft" ? drafts === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(RowsSkeleton, { count: 3 }) : drafts === null ? error : draft ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Composer, { server: state.server, members: others, assist: false, busy, draft, run, base: base2, opened: openLoop, discarded: back }, draft.id) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { children: t("draft.gone") }) : detail === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(RowsSkeleton, { count: 4 }) : !detail ? error : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(LoopThread, { l: detail, me: me ?? "", members: others, base: base2, busy, run, handle: () => void handle(detail), draft: drafts?.find((d) => d.loop?.id === detail.id), draftsLoaded: drafts !== void 0, avatar }, `${detail.id}:${me}`)
    ] })
  ] });
}
function Recipients({ f, change, members, server: server2, disabled }) {
  const t = useWords();
  const [query, setQuery] = (0, import_react20.useState)(""), [shown, setShown] = (0, import_react20.useState)(false);
  const trigger = (0, import_react20.useRef)(null), popup = (0, import_react20.useRef)(null), search = (0, import_react20.useRef)(null);
  const id = (0, import_react20.useId)();
  const [position, setPosition] = (0, import_react20.useState)({ left: 16, top: 16, maxHeight: 400 });
  const selected = members.filter((m) => f.to.includes(m.userId));
  const label = f.everyone ? t("members.everyone") : selected.map((m) => personName(m)).join(", ") || t("compose.choose");
  const filtered = members.filter((m) => `${m.name ?? ""} ${m.handle}`.toLocaleLowerCase().includes(query.trim().replace(/^@/, "").toLocaleLowerCase()));
  const close = (restore = false) => {
    setShown(false);
    if (restore) trigger.current?.focus();
  };
  const picture = (m) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(PersonAvatar, { id: m.userId, name: m.name, image: accountImage(m.image, server2), size: 16 });
  const open2 = shown && !disabled;
  (0, import_react20.useLayoutEffect)(() => {
    if (!open2) return;
    const place2 = () => {
      const anchor = trigger.current?.getBoundingClientRect(), content = popup.current?.getBoundingClientRect();
      if (!anchor || !content) return;
      const below = window.innerHeight - anchor.bottom - 24, above = anchor.top - 24;
      const up = content.height > below && above > below;
      const maxHeight = Math.max(0, up ? above : below);
      setPosition({ left: Math.max(16, Math.min(anchor.left, window.innerWidth - content.width - 16)), top: up ? Math.max(16, anchor.top - Math.min(content.height, maxHeight) - 8) : anchor.bottom + 8, maxHeight });
    };
    place2();
    window.addEventListener("resize", place2);
    window.addEventListener("scroll", place2, true);
    return () => {
      window.removeEventListener("resize", place2);
      window.removeEventListener("scroll", place2, true);
    };
  }, [open2, query, members.length]);
  (0, import_react20.useEffect)(() => {
    if (!open2) return;
    search.current?.focus();
    const outside = (event) => {
      if (!popup.current?.contains(event.target) && !trigger.current?.contains(event.target)) close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open2]);
  (0, import_react20.useEffect)(() => {
    if (disabled) setShown(false);
  }, [disabled]);
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(
      "button",
      {
        type: "button",
        ref: trigger,
        className: "twlp-recipient-chip",
        disabled: disabled || members.length === 0,
        "aria-label": `${t("toLabel")}: ${label}`,
        "aria-haspopup": "dialog",
        "aria-expanded": open2,
        "aria-controls": open2 ? id : void 0,
        onClick: () => setShown((v) => !v),
        children: [
          selected.length === 1 && !f.everyone ? picture(selected[0]) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "users", size: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: label }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "plus", size: 12 })
        ]
      }
    ),
    open2 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Portal, { into: document.body, children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(UIRoot, { className: "twlp-recipient-layer", style: { left: position.left, top: position.top, maxHeight: position.maxHeight }, children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { ref: popup, id, role: "dialog", "aria-label": t("toLabel"), className: "twlp-recipient-popup", onKeyDown: (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      }
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Input, { ref: search, type: "search", value: query, placeholder: t("members.search"), "aria-label": t("members.search"), onChange: (e) => setQuery(e.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("input", { type: "checkbox", checked: f.everyone, onChange: (e) => change({ ...f, everyone: e.target.checked }) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Icon, { name: "users", size: 16 }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: t("members.everyone") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: filtered.map((m) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("input", { type: "checkbox", checked: !f.everyone && f.to.includes(m.userId), onChange: (e) => change({ ...f, everyone: false, to: e.target.checked ? [.../* @__PURE__ */ new Set([...f.to, m.userId])] : f.to.filter((id2) => id2 !== m.userId) }) }),
        picture(m),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: personName(m) })
      ] }) }, m.userId)) }),
      filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("members.noMatch") }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { size: "sm", onClick: () => close(true), children: t("compose.done") })
    ] }) }) })
  ] });
}
function Warnings({ list }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(import_jsx_runtime21.Fragment, { children: list.map((u) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { role: "alert", className: "twlp-note", children: t("loops.draft.cannotRead", { people: u.people.map((p) => personName(p) ?? p.handle).join(", ") }) }, u.ref)) });
}
function Composer({ members, assist, busy, initial, draft, run, base: base2, opened, discarded, server: server2 }) {
  const t = useWords();
  const [f, setF] = (0, import_react20.useState)(() => ({ kind: draft?.kind ?? initial?.example ?? "ask", title: draft?.title ?? (initial?.example ? t(`guide.examples.${initial.example}.title`) : ""), body: draft?.body ?? (initial?.example ? t(`guide.examples.${initial.example}.body`) : ""), everyone: draft?.everyone ?? initial?.everyone ?? false, to: draft?.to.map((p) => p.id) ?? (initial?.to ? [initial.to] : []), due: localDate(draft?.dueAt) }));
  const [review, setReview] = (0, import_react20.useState)(!!draft);
  const [confirming, setConfirming] = (0, import_react20.useState)(false);
  const [discarding, setDiscarding] = (0, import_react20.useState)(false);
  const [warnings, setWarnings] = (0, import_react20.useState)(draft?.unreadable ?? []);
  const at = draft ? `${base2}/loop-drafts/${encoded(draft.id)}` : `${base2}/loops`;
  const preview = () => {
    setF((old) => ({ ...old, title: old.title.trim() || Array.from(old.body.trim().split("\n")[0]).slice(0, 120).join("") }));
    setReview(true);
  };
  const shape = async () => {
    const got = await run(() => api.team("POST", `${base2}/loops/read`, { body: { text: f.body.trim(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } }));
    if (got) {
      setF((old) => ({ ...got, everyone: got.everyone || !got.to.length && old.everyone, to: got.everyone ? [] : got.to.length ? got.to : old.to, due: localDate(got.dueAt) }));
      setReview(true);
    }
  };
  const send = async () => {
    const got = await run(async () => {
      if (draft) {
        const updated = await api.team("PUT", at, { body: draft.loop ? { body: f.body.trim(), refs: draft.refs } : { ...sent(f), refs: draft.refs, ...draft.subject ? { subject: draft.subject } : {} } });
        if (JSON.stringify(updated.unreadable) !== JSON.stringify(warnings) && updated.unreadable.length) {
          setWarnings(updated.unreadable);
          return null;
        }
        return api.team("POST", `${at}/send`, { body: {} });
      }
      return api.team("POST", at, { body: sent(f) });
    });
    if (got) opened(got.id);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-bounded twlp-compose", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: t(draft ? draft.loop ? "lifecycle.draftReply" : "lifecycle.draftOpening" : "compose.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t(draft ? draft.actor === "agent" ? "draft.agentHint" : "draft.hint" : assist ? "compose.lead" : "compose.manualLead") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("fieldset", { disabled: busy || discarding, className: "twlp-editor", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twlp-editor-head", children: draft?.loop ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: t("lifecycle.replyingTo", { name: personName(draft.loop.owner) ?? "" }) }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Recipients, { f, change: setF, members, server: server2, disabled: busy || discarding }) }),
      review && !draft?.loop && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Input, { "aria-label": t("titleLabel"), maxLength: 120, value: f.title, placeholder: t("workspace.titlePlaceholder"), onChange: (e) => setF({ ...f, title: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("textarea", { className: "twui-input", rows: 7, maxLength: 2e4, value: f.body, "aria-label": t(draft?.loop ? "reply" : review ? "bodyLabel" : "compose.input"), placeholder: t("compose.placeholder"), onChange: (e) => setF({ ...f, body: e.target.value }), onKeyDown: (e) => {
        if (!review && !busy && !e.repeat && !e.nativeEvent.isComposing && e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          if (f.body.trim()) assist && Array.from(f.body.trim()).length <= 2e3 && members.length ? void shape() : preview();
        }
      } }),
      review && !draft?.loop && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("details", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("summary", { children: t("compose.settings") }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twui-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
            t("kindLabel"),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("select", { className: "twui-input", value: f.kind, onChange: (e) => setF({ ...f, kind: e.target.value }), children: kinds.map((k) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("option", { value: k, children: t(`kind.${k}`) }, k)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
            t("dueLabel"),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Input, { type: "datetime-local", value: f.due, onChange: (e) => setF({ ...f, due: e.target.value }) })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Warnings, { list: warnings }),
    !members.length && !draft?.loop && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("compose.noPeople") }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twui-row", children: draft ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "ghost", disabled: busy, onClick: () => setDiscarding(true), children: t("draft.discard") }) : review ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "ghost", disabled: busy, onClick: () => setReview(false), children: t("compose.back") }) : assist && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "ghost", disabled: busy || !f.body.trim(), onClick: preview, children: t("compose.manual") }) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "primary", busy, disabled: review ? draft?.loop ? !f.body.trim() : !ready(f) || !members.length : !f.body.trim() || assist && (Array.from(f.body.trim()).length > 2e3 || !members.length), onClick: () => review ? setConfirming(true) : assist ? void shape() : preview(), children: t(review ? "compose.previewSend" : assist ? "compose.organize" : "compose.preview") })
    ] }),
    !review && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted twlp-send-hint", children: t("compose.hint") }),
    confirming && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(
      Confirm,
      {
        title: t("compose.reviewing"),
        description: t("compose.sendHint"),
        confirmLabel: t(warnings.length ? "sendAnyway" : "compose.send"),
        cancelLabel: t("compose.back"),
        busy,
        confirmDisabled: draft?.loop ? !f.body.trim() : !ready(f) || !members.length,
        onCancel: () => setConfirming(false),
        onConfirm: () => void send(),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "twui-muted", children: [
            t("toLabel"),
            ": ",
            draft?.loop ? personName(draft.loop.owner) : f.everyone ? t("members.everyone") : members.filter((m) => f.to.includes(m.userId)).map(personName).join(", ")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-review-text", children: [
            !draft?.loop && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: f.title.trim() }) }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twlp-text", children: f.body.trim() })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Warnings, { list: warnings })
        ]
      }
    ),
    discarding && draft && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Confirm, { title: t("draft.discard"), description: t("lifecycle.discardHint"), confirmLabel: t("lifecycle.confirmDiscard"), cancelLabel: t("cancel"), busy, onCancel: () => setDiscarding(false), onConfirm: () => void run(async () => {
      await api.team("DELETE", at);
      discarded?.();
      return true;
    }) })
  ] });
}
function LoopThread({ l, me, members, base: base2, busy, run, handle, draft, draftsLoaded, avatar }) {
  const t = useWords();
  const common = useT();
  const agent = useAgent();
  const owner = l.owner.id === me, asked2 = answering(l, me);
  const [intent, setIntent] = (0, import_react20.useState)(owner ? "complete" : "reply");
  const [texts, setTexts] = (0, import_react20.useState)({ reply: "", "follow-up": "", complete: "", forward: "", decline: "" });
  const loadedDraft = (0, import_react20.useRef)("");
  (0, import_react20.useEffect)(() => {
    if (draft && loadedDraft.current !== draft.id) {
      loadedDraft.current = draft.id;
      setTexts((old) => ({ ...old, reply: old.reply || draft.body }));
    }
  }, [draft]);
  const [to, setTo] = (0, import_react20.useState)("");
  const [review, setReview] = (0, import_react20.useState)(null);
  const [discarding, setDiscarding] = (0, import_react20.useState)(false);
  const last = l.events[l.events.length - 1]?.id ?? "";
  const reviewing = review === last;
  const text = texts[intent];
  const write = (v) => setTexts((old) => ({ ...old, [intent]: v }));
  const select = (v) => {
    setIntent(v);
    setReview(null);
  };
  const canAct = (intent === "complete" || intent === "forward" || !!text.trim()) && (intent !== "forward" || !!to);
  const at = `${base2}/loops/${encoded(l.id)}`;
  const send = async () => {
    if (busy || !reviewing || !canAct || !draftsLoaded) return;
    const got = await run(async () => {
      if (intent === "reply" && draft) {
        const path = `${base2}/loop-drafts/${encoded(draft.id)}`;
        await api.team("PUT", path, { body: { body: text.trim(), refs: draft.refs } });
        return api.team("POST", `${path}/send`, { body: {} });
      }
      return api.team("POST", `${at}/${intent}`, { body: { ...text.trim() ? { body: text.trim() } : {}, ...intent === "forward" ? { to } : {} } });
    });
    if (got) {
      write("");
      setReview(null);
    }
  };
  const event = (e) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("li", { id: `twlp-event-${e.id}`, className: "twlp-event", "data-first": e.id === l.events[0]?.id, "data-last": e.id === l.events.at(-1)?.id, children: [
    avatar(e.by),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twui-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: personName(e.by) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: t(`event.${e.type}`, { to: e.to ? personName(e.to) ?? "" : "" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: ago(common, e.createdAt) })
      ] }),
      e.actor === "agent" && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "twui-muted", children: [
        t("drafted"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(AgentSource, { sessionId: e.sessionId, computer: e.computer })
      ] }),
      e.body && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twlp-text", children: e.body })
    ] })
  ] }, e.id);
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twui-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { children: l.title }),
        l.archived && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, children: common("artifacts.deletedTab") }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, dot: true, tone: l.state === "in_progress" ? "accent" : "neutral", children: t(`state.${l.state}`) }),
        l.dueAt && isOpen(l) && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { outline: true, children: dueLabel(common, l.dueAt) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("line", { kind: t(`kind.${l.kind}`), owner: personName(l.owner) ?? "" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Warnings, { list: l.unreadable ?? [] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-thread-grid", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-thread-history", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("section", { "aria-label": t("workspace.request"), children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ol", { className: "twlp-events", children: l.events[0] && event(l.events[0]) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-thread-progress", "aria-label": t("workspace.replies"), children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: t("workspace.replies") }),
          l.events.length <= 1 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("workspace.noReplies") }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ol", { className: "twlp-events", children: l.events.slice(1).map(event) })
        ] }),
        l.state === "done" && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-result", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: t("lifecycle.result") }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twlp-text", children: [...l.events].reverse().find((e) => e.type === "completed")?.body || t("lifecycle.closedWithoutNote") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-divider", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("h3", { children: [
            t("people"),
            " · ",
            l.participants.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: l.participants.map((p) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("li", { className: "twlp-person", children: [
            avatar(p.person),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: personName(p.person) }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "twui-muted", children: t(p.role === "responder" ? `state.${p.state}` : `role.${p.role}`) })
          ] }, p.person.id)) })
        ] })
      ] }),
      isOpen(l) && (owner || asked2) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-compose", "aria-label": t("lifecycle.next"), children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: t(owner ? "workspace.ownerAction" : "workspace.responderAction") }),
          owner && l.state === "awaiting" && agent.startDraft && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { disabled: busy, icon: "bot", onClick: () => agent.startDraft?.(loopPrompt(common, l, true)), children: t("bring") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twui-row", role: "group", "aria-label": t("lifecycle.next"), children: (owner ? l.state === "awaiting" ? ["complete", "follow-up"] : ["complete"] : l.audience === "members" ? ["reply", "forward", "decline"] : ["reply", "decline"]).map((mode) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: intent === mode ? "secondary" : "ghost", disabled: busy, "aria-pressed": intent === mode, onClick: () => select(mode), children: t(`lifecycle.mode.${mode}`) }, mode)) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("fieldset", { disabled: busy || !draftsLoaded, className: "twlp-editor", children: [
          intent === "reply" && draft?.actor === "agent" && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("draft.inReply") }),
          intent === "forward" && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
            t("forwardTo"),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("select", { className: "twui-input", value: to, onChange: (e) => {
              setTo(e.target.value);
              setReview(null);
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("option", { value: "", children: t("compose.choose") }),
              members.filter((m) => m.userId !== l.owner.id && !l.participants.some((p) => p.person.id === m.userId && p.role === "responder")).map((m) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("option", { value: m.userId, children: personName(m) }, m.userId))
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("textarea", { className: "twui-input", rows: 5, maxLength: 2e4, value: text, "aria-label": t(`lifecycle.mode.${intent}`), placeholder: t(`lifecycle.placeholder.${intent}`), onChange: (e) => write(e.target.value) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twui-row", children: [
            asked2 && agent.startDraft && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { disabled: busy, icon: "bot", onClick: handle, children: t("handoff.work") }),
            intent === "reply" && draft && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "ghost", disabled: busy, onClick: () => setDiscarding(true), children: t("draft.discard") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "primary", busy, disabled: !canAct || !draftsLoaded, onClick: () => setReview(last), children: t(`lifecycle.preview.${intent}`) })
        ] }),
        asked2 && agent.startDraft && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("details", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("summary", { children: t("handoff.help") }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("handoff.hint") })
        ] }),
        reviewing && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
          Confirm,
          {
            title: t(`lifecycle.preview.${intent}`),
            description: t(`lifecycle.effect.${intent}`, { name: personName(members.find((m) => m.userId === to) ?? { id: "", name: null, handle: "", image: null }) ?? "" }),
            confirmLabel: t(`lifecycle.confirm.${intent}`),
            cancelLabel: t("compose.back"),
            busy,
            confirmDisabled: !canAct || !draftsLoaded,
            onCancel: () => setReview(null),
            onConfirm: () => void send(),
            children: text.trim() && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "twlp-review-text twlp-text", children: text.trim() })
          }
        ),
        discarding && draft && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Confirm, { title: t("draft.discard"), description: t("lifecycle.discardHint"), confirmLabel: t("lifecycle.confirmDiscard"), cancelLabel: t("cancel"), busy, onCancel: () => setDiscarding(false), onConfirm: () => void run(async () => {
          await api.team("DELETE", `${base2}/loop-drafts/${encoded(draft.id)}`);
          setTexts((old) => ({ ...old, reply: "" }));
          setDiscarding(false);
          setReview(null);
          return true;
        }) })
      ] })
    ] })
  ] });
}
function Invite({ state, team: team2, me, variant = "primary" }) {
  const t = useWords();
  const [shown, setShown] = (0, import_react20.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant, icon: "mailPlus", className: variant === "ghost" ? "twlp-members-invite" : void 0, onClick: () => setShown(true), children: t("invitation.action") }),
    shown && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(InvitationDialog, { state, team: team2, me, close: () => setShown(false) })
  ] });
}
function InvitationDialog({ state, team: team2, me, close }) {
  const t = useWords();
  const common = useT();
  const path = `${pathFor(team2)}/invites`;
  const linkId = (0, import_react20.useId)();
  const [invites, reload] = useRead(() => api.team("GET", path), [team2]);
  const [created, setCreated] = (0, import_react20.useState)();
  const [busy, setBusy] = (0, import_react20.useState)(false), [failed, setFailed] = (0, import_react20.useState)(false), [copied, setCopied] = (0, import_react20.useState)(false);
  const link = created ? `${state.server}/teams?${new URLSearchParams({ invite: created.token })}` : "";
  const run = async (work) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await work();
      reload();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const own = (invites ?? []).filter((i) => i.inviterId === me && !i.usedAt && Date.parse(i.expiresAt) > Date.now());
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(Confirm, { title: t("invitation.title", { team: state.teams.find((x) => x.id === team2)?.name ?? "" }), description: t("invitation.approval"), confirmLabel: t("compose.done"), cancelLabel: common("common.cancel"), busy, onConfirm: close, onCancel: close, children: [
    created ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "twlp-invite-link", "aria-label": t("invites.link"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("label", { htmlFor: linkId, children: t("invites.link") }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "twlp-invite-copy", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Input, { id: linkId, readOnly: true, value: link, onFocus: (e) => e.currentTarget.select() }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { disabled: busy, onClick: () => void run(async () => {
          await navigator.clipboard.writeText(link);
          setCopied(true);
        }), children: copied ? common("artifacts.copied") : common("artifacts.copyLink") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("invitation.oneUse") })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { busy, onClick: () => void run(async () => {
      setCreated(await api.team("POST", path, { body: {} }));
    }), children: t("invitation.create") }),
    (failed || invites === null) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { role: "alert", children: [
      common("loops.failed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { onClick: reload, children: common("common.retry") })
    ] }),
    own.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("details", { className: "twlp-invite-history", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("summary", { children: t("invitation.mine", { count: own.length }) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { children: own.map((i) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("li", { className: "twlp-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { children: t("invites.expires", { at: new Date(i.expiresAt).toLocaleString(common.locale) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button, { variant: "ghost", disabled: busy, onClick: () => void run(async () => {
          await api.team("DELETE", `${path}/${encoded(i.id)}`);
          if (created?.id === i.id) setCreated(void 0);
        }), children: t("invites.revoke") })
      ] }, i.id)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "twui-muted", children: t("invitation.private") })
  ] });
}
var styles = `
.twui .twui-group-more:has(.twlp-home-assistant){display:block}
.twui .twui-group-more .twlp-home-assistant{display:inline-block;height:auto;min-height:0;line-height:20px;vertical-align:baseline}
.twlp-home-assistant-avatar{display:inline-block;width:20px;height:20px;margin-inline-end:8px;vertical-align:middle}
.twlp-home-assistant-label{position:relative;top:2px}
.twlp-home-assistant-avatar>svg{display:block;width:100%;height:100%}
.twlp-home-quick{display:flex;flex-direction:column;gap:12px;container-type:inline-size}
.twlp-home-quick p{margin:0;font-size:12px;line-height:1.65;color:var(--twui-fg-muted)}
.twlp-home-shortcuts{display:grid;gap:12px}
.twlp-home-shortcut{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0;padding:16px;border:1px solid var(--twui-border);border-radius:8px;background:var(--twui-surface);color:var(--twui-fg);font:inherit;text-align:left;cursor:pointer}
.twlp-home-shortcut>strong{font-size:14px;font-weight:500}
.twlp-home-shortcut>span{font-size:12px;line-height:1.65;color:var(--twui-fg-muted)}
.twlp-home-shortcut>svg{color:var(--twui-fg-muted)}
.twlp-home-shortcut>svg:last-child{align-self:flex-end;margin-top:auto}
.twlp-home-shortcut:enabled:hover{border-color:var(--twui-border-strong);background:var(--twui-hover)}
.twlp-home-shortcut:disabled{opacity:.5;cursor:default}
.twlp-home-shortcut:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
@container(min-width:520px){.twlp-home-shortcuts{grid-template-columns:repeat(3,minmax(0,1fr))}}

.twlp-home-table-wrap{min-width:0;overflow-x:auto;border:1px solid var(--twui-border);border-radius:8px}
.twlp-home-table{width:100%;min-width:512px;border-collapse:collapse;text-align:left;font-size:12px;line-height:1.5}
.twlp-home-table th,.twlp-home-table td{padding:12px 16px;vertical-align:middle}
.twlp-home-table th{font-weight:500;color:var(--twui-fg-muted);background:var(--twui-surface-muted);border-bottom:1px solid var(--twui-border)}
.twlp-home-table tbody tr+tr{border-top:1px solid var(--twui-border)}
.twlp-home-table tbody tr:hover{background:var(--twui-hover)}
.twlp-home-table td{color:var(--twui-fg-muted)}
.twlp-home-table td:first-child:not([colspan]){width:100%;max-width:0}
.twlp-home-table td:nth-child(n+3),.twlp-home-table th:last-child{white-space:nowrap}
.twlp-home-table td:last-child:not([colspan]),.twlp-home-table th:last-child{text-align:right}
.twlp-home-title{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:0;border:0;background:transparent;color:var(--twui-fg);font:inherit;font-size:14px;text-align:left;cursor:pointer}
.twlp-home-title>.twlp-home-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.twlp-home-title>svg{color:var(--twui-fg-muted)}
.twlp-home-title:hover>.twlp-home-label{text-decoration:underline}
.twlp-home-title:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp-home-categories{display:flex;flex-wrap:wrap;gap:4px 8px}
.twlp-home-categories>span{white-space:nowrap}

.twlp-recipient-chip{display:flex;align-items:center;gap:8px;min-height:36px;max-width:100%;padding:0 12px;border:0;border-radius:999px;background:var(--twui-surface-muted);color:var(--twui-fg);cursor:pointer}
.twlp-recipient-chip>span{max-width:256px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-recipient-chip:hover{background:var(--twui-hover)}
.twlp-recipient-chip:disabled{opacity:.5;cursor:default}
.twlp-recipient-layer{position:fixed;z-index:1000;width:288px;max-width:calc(100vw - 32px);overflow:auto;border:1px solid var(--twui-border);border-radius:12px;background:var(--twui-surface);color:var(--twui-fg);box-shadow:0 10px 24px #00000020}
.twlp-recipient-popup{display:flex;flex-direction:column;gap:8px;padding:12px;min-width:0}
.twlp-recipient-popup>input.twui-input{width:100%;flex:none;height:36px;min-height:36px}
.twlp-recipient-popup ul{list-style:none;margin:0;padding:0;max-height:208px;overflow:auto}
.twlp-recipient-popup label{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 8px;border-radius:6px;font-size:14px;cursor:pointer}
.twlp-recipient-popup>label{min-height:40px}
.twlp-recipient-popup label:hover{background:var(--twui-hover)}
.twlp-recipient-popup label>input{flex:none;margin:0;accent-color:var(--twui-primary);cursor:pointer}
.twlp-recipient-popup label>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-recipient-popup>p{margin:0;font-size:12px}
.twlp-recipient-popup>.twui-btn{width:100%}

.twlp-invite-history>summary{cursor:pointer;user-select:none}
.twlp-invite-link{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:1px solid var(--twui-border);border-radius:12px;background:var(--twui-surface-muted)}
.twlp-invite-link>label{font-size:12px;font-weight:500;color:var(--twui-fg-muted)}
.twlp-invite-link>p{margin:0;font-size:12px;line-height:1.5}
.twlp-invite-copy{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;min-width:0}
.twlp-invite-copy>.twui-input{width:100%;min-width:0;font-family:var(--twui-mono);font-size:12px}
.twlp-invite-copy>.twui-btn{white-space:nowrap}
@media(max-width:480px){.twlp-invite-copy{grid-template-columns:minmax(0,1fr)}.twlp-invite-copy>.twui-btn{justify-self:start}}
.twlp{display:flex;flex-direction:column;gap:28px;min-width:0;container-type:inline-size}
.twlp h2,.twlp h3,.twlp p{margin:0}
.twlp h2{font-size:20px;line-height:1.4;font-weight:600;letter-spacing:-.02em}
.twlp h3{font-size:14px;font-weight:500}
.twlp p{line-height:1.65}
.twlp ul,.twlp ol{list-style:none;padding:0;margin:0}
.twlp button{font:inherit}
.twlp .twui-muted{font-size:12px}
.twlp-heading{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.twlp-grid{display:grid;gap:40px;align-items:start;min-width:0}
.twlp-main,.twlp-guide,.twlp-bounded{display:flex;min-width:0;flex-direction:column;gap:28px}
.twlp-solo{max-width:768px;padding:16px 0}
.twlp-solo>.twlp-note{border:1px solid var(--twui-border)}
.twlp-solo>h2,.twlp-solo>p{max-width:576px}
.twlp-solo>h2{font-size:28px}
.twlp-note>.twui-btn{align-self:flex-start}
.twlp-main>header{display:flex;flex-direction:column;gap:4px}
.twlp-bounded{width:100%;max-width:672px;align-self:flex-start;padding-bottom:32px}
.twlp-members{display:flex;flex-direction:column;gap:16px;border-top:1px solid var(--twui-border);padding-top:24px;scroll-margin-top:24px}
.twlp .twlp-members>header{display:flex;flex-direction:column;gap:4px}
.twlp .twlp-members h2{font-size:14px;font-weight:500;letter-spacing:normal}
.twlp-members-search{display:flex;align-items:center;gap:8px;height:36px;border-bottom:1px solid var(--twui-border);color:var(--twui-fg-muted)}
.twlp-members-search>input{flex:1;min-width:0;width:100%;padding:0;border:0;border-radius:0;background:transparent;color:var(--twui-fg);font:inherit;font-size:14px;outline:none}
.twlp-members-search>input::placeholder{color:var(--twui-fg-muted);opacity:1}
.twlp-members-search:focus-within{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp-members .twlp-person>span{overflow:hidden}
.twlp-members .twlp-person strong,.twlp-members .twlp-person .twui-muted{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-members .twlp-person>svg:last-child{color:var(--twui-fg-muted)}
.twlp-members .twlp-person:hover>svg:last-child{color:var(--twui-fg)}
.twlp-members-everyone{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--twui-fg-muted);text-align:left;cursor:pointer}
.twlp-members-everyone>svg:last-child{margin-left:auto}
.twlp-members-everyone:hover{background:var(--twui-hover);color:var(--twui-fg)}
.twlp-members>.twlp-members-invite{justify-content:flex-start;min-height:36px}
.twlp-members>ul{max-height:320px;overflow-y:auto}
.twlp-person{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px;width:100%;text-align:left;border:0;background:transparent;color:inherit;border-radius:6px}
.twlp-person>span{display:flex;flex:1;min-width:0;flex-direction:column}
.twlp-person strong{font-weight:500}
.twlp button.twlp-person:hover,.twlp-example:hover{background:var(--twui-hover)}
.twlp-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:20px 0;border-bottom:1px solid var(--twui-border)}
.twlp-row-main,.twlp-draft{display:flex;align-items:flex-start;gap:12px;min-width:0;flex:1;text-align:left;background:transparent;border:0;padding:0;color:inherit;cursor:pointer}
.twlp-row-main:hover{opacity:.8}
.twlp-row-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
.twlp-row-copy strong{font-weight:500;overflow-wrap:anywhere}
.twlp-row-copy>.twui-muted{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-draft{width:100%;align-items:center;padding:16px 0;border-bottom:1px solid var(--twui-border)}
.twlp-tier{display:flex;flex-direction:column;gap:8px}
.twlp-tier>h2{font-size:14px;color:var(--twui-fg-muted);font-weight:500}
.twlp-steps{display:grid;gap:20px}
.twlp-steps li{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--twui-border);padding-top:16px}
.twlp-examples{display:grid;gap:12px}
.twlp-example{display:flex;flex-direction:column;gap:6px;border:0;border-radius:8px;text-align:left;color:inherit;background:transparent;padding:16px 8px;cursor:pointer}
.twlp-note{display:flex;flex-direction:column;gap:8px;background:var(--twui-surface-muted);padding:20px;border-radius:12px}
.twlp-back{align-self:flex-start}
.twlp-compose{display:flex;flex-direction:column;gap:16px}
.twlp-compose>header{display:flex;flex-direction:column;gap:8px}
.twlp-editor{display:flex;flex-direction:column;gap:16px;min-width:0;margin:0;border:1px solid var(--twui-border);border-radius:16px;padding:20px;background:var(--twui-bg);box-shadow:0 1px 2px #00000005}
.twlp-editor:focus-within{border-color:var(--twui-border-strong)}
.twlp-editor-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.twlp-editor>textarea,.twlp-editor>input{border:0;background:transparent;border-radius:0;padding:4px 0;box-shadow:none}
.twlp-editor>textarea{resize:vertical;min-height:160px;line-height:1.65;font-size:14px}
.twlp-editor details>div{padding-top:12px}
.twlp-send-hint{text-align:right}
.twlp-text{white-space:pre-wrap;overflow-wrap:anywhere}
.twlp-review-text{max-height:45vh;overflow:auto;padding:12px;border-radius:var(--twui-radius-md);background:var(--twui-surface-muted);overflow-wrap:anywhere}
.twlp-thread-grid{display:grid;align-items:start;gap:16px;grid-template-columns:minmax(0,1fr)}
@media(min-width:900px){.twlp-thread-grid:has(.twlp-compose){grid-template-columns:minmax(0,1fr) minmax(0,.9fr)}}
.twlp-thread-history{min-width:0}
.twlp-thread-history .twlp-divider{padding-left:24px}
.twlp-event{position:relative;display:flex;align-items:flex-start;gap:10px;padding:8px 8px 8px 24px;scroll-margin-top:24px}
.twlp-event::before{content:'';position:absolute;left:5px;top:0;bottom:0;border-left:1px solid var(--twui-border)}
.twlp-event[data-first=true]::before{top:17px}.twlp-event[data-last=true]::before{bottom:auto;height:17px}.twlp-event[data-first=true][data-last=true]::before{display:none}
.twlp-event::after{content:'';position:absolute;left:1px;top:12px;width:9px;height:9px;border:2px solid var(--twui-fg-muted);border-radius:50%;background:var(--twui-surface)}
.twlp-event[data-first=true]::after{background:var(--twui-fg);border-color:var(--twui-fg)}
.twlp-thread-progress>h3{position:relative;padding:6px 0 6px 24px}
.twlp-thread-progress:has(.twlp-event)>h3::before{content:'';position:absolute;left:5px;inset-block:0;border-left:1px solid var(--twui-border)}
.twlp-thread-progress>p{padding-left:24px}
.twlp-thread-grid>.twlp-compose{min-width:0;border:1px solid var(--twui-border);border-radius:var(--twui-radius-lg);padding:14px}
.twlp-event>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.twlp-event:target{background:var(--twui-surface-muted)}
.twlp-events{display:flex;flex-direction:column;gap:0!important}
.twlp-divider{border-top:1px solid var(--twui-border);padding-top:20px;display:flex;flex-direction:column;gap:20px}
.twlp-result{border-left:2px solid var(--twui-border-strong);padding-left:16px;display:flex;flex-direction:column;gap:8px}
.twlp summary{cursor:pointer;color:var(--twui-fg-muted);font-size:12px}
.twlp button:focus-visible,.twlp a:focus-visible,.twlp summary:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp button[aria-pressed=true]{background:var(--twui-active);font-weight:500}

@container(min-width:560px){.twlp-steps{grid-template-columns:repeat(3,minmax(0,1fr))}
.twlp-examples{grid-template-columns:repeat(2,minmax(0,1fr))}
}

@container(min-width:960px){.twlp-grid:not([data-solo]){grid-template-columns:minmax(0,1fr) 256px}
.twlp-members{position:sticky;top:24px;border-top:0;border-left:1px solid var(--twui-border);padding:0 0 0 24px}
}

@container(max-width:559px){.twlp-row-main{flex-basis:100%}
.twlp-draft{flex-wrap:wrap}
.twlp-draft .twlp-row-copy{flex-basis:60%}
.twlp-editor{padding:16px}
}

`;

// src/web/AccessSettings.tsx
var import_react21 = require("react");
var import_jsx_runtime22 = require("react/jsx-runtime");
function accessSurface(href = typeof location !== "undefined" ? location.href : void 0) {
  if (!href) return "hidden";
  const page = new URL(href);
  if (localPanelOrigin(page)) return "local";
  return page.protocol === "dsh-app:" && page.host === "app" && !page.username && !page.password ? "desktop" : "hidden";
}
function useLocalAccess(run) {
  const t = useT(), surface = accessSurface();
  const [data, setData] = (0, import_react21.useState)(), [error, setError] = (0, import_react21.useState)(null), [attempt, retry] = (0, import_react21.useState)(0), [busy, lock] = (0, import_react21.useState)(false);
  (0, import_react21.useEffect)(() => {
    if (surface === "hidden") return;
    let active = true;
    setError(null);
    setData(void 0);
    void (async () => {
      try {
        const result = await api.readAccess();
        if (active) setData(result);
      } catch (reason) {
        if (active) setError({ reason });
      }
    })();
    return () => {
      active = false;
    };
  }, [attempt, surface]);
  async function save(change) {
    if (surface === "hidden" || !data?.remote || busy) return;
    lock(true);
    try {
      await run(async () => setData(await api.setAccess(change)), t("access.saved"));
    } finally {
      lock(false);
    }
  }
  return { surface, data, error, busy, retry: () => retry((n) => n + 1), save };
}
function AccessNotice({ access }) {
  const t = useT();
  if (access.surface === "hidden") return null;
  return access.error ? /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("p", { role: "alert", children: [
    t("access.failed"),
    " ",
    describe(t, access.error.reason),
    " ",
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Button, { size: "sm", onClick: access.retry, children: t("common.retry") })
  ] }) : null;
}
function RemoteAccessSettings({ run, children }) {
  const t = useT(), access = useLocalAccess(run);
  const remote = access.surface !== "hidden" && access.data?.remote;
  if (!children && !remote && !access.error) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(DetailSection, { title: t("phones.security"), children: [
    children,
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(AccessNotice, { access }),
    remote && access.data?.teams.filter((team2) => team2.relocated).map((team2) => /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(SettingRow, { title: team2.name, description: `${t("access.moved")} ${team2.relocated.previous}`, children: team2.relocated.candidates.length ? team2.relocated.candidates.map((w) => /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(Button, { size: "sm", disabled: access.busy, onClick: () => void access.save({ teamId: team2.id, relocatedId: w.id }), children: [
      t("access.relink"),
      " · ",
      w.path
    ] }, w.id)) : /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { children: t("access.registerMoved") }) }, team2.id)),
    remote && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(RemoteSettings, { remote, busy: access.busy, save: access.save }, JSON.stringify(remote))
  ] });
}
function RemoteSettings({ remote, busy, save }) {
  const t = useT();
  const [mode, setMode] = (0, import_react21.useState)(remote.mode), [ids, setIds] = (0, import_react21.useState)(remote.workspaceIds);
  const dirty = mode !== remote.mode || mode === "selected" && (ids.length !== remote.workspaceIds.length || ids.some((id) => !remote.workspaceIds.includes(id)));
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "twui-stack twui-remote-scope", children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("strong", { children: t("access.scope") }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { className: "twui-muted", children: t("access.remoteHint") }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
      Select,
      {
        label: t("access.scope"),
        disabled: busy,
        value: mode,
        onChange: (value) => setMode(value),
        options: ["team", "selected", "all"].map((value) => ({ value, label: t(`access.${value}`) }))
      }
    ),
    mode === "selected" && (!remote.workspaces.length ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { className: "twui-muted", children: t("access.empty") }) : /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("ul", { className: "twui-setting-rows", children: remote.workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(SettingRow, { title: w.title, description: w.path, children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Switch, { label: `${w.title} · ${w.path}`, disabled: busy, checked: ids.includes(w.id), onChange: (checked) => setIds(checked ? [...ids, w.id] : ids.filter((id) => id !== w.id)) }) }, w.id)) })),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Button, { size: "sm", disabled: busy || !dirty, onClick: () => void save({ mode, workspaceIds: mode === "selected" ? ids : [] }), children: t("access.save") }) })
  ] });
}

// src/web/SidebarSettings.tsx
var import_react22 = require("react");
var import_jsx_runtime23 = require("react/jsx-runtime");
function SidebarSettings({ state }) {
  const t = useT();
  const initial = state.sidebar ?? { mode: "single", name: "short", customName: "", logo: "" };
  const [value, setValue] = (0, import_react22.useState)(initial);
  const [baseline, setBaseline] = (0, import_react22.useState)(initial);
  const [busy, setBusy] = (0, import_react22.useState)(false);
  const [reading, setReading] = (0, import_react22.useState)(false);
  const [dragging, setDragging] = (0, import_react22.useState)(false);
  const [error, setError] = (0, import_react22.useState)("");
  const [saved, setSaved] = (0, import_react22.useState)(false);
  const fileInput = (0, import_react22.useRef)(null);
  const locked = busy || reading;
  const dirty = JSON.stringify(value) !== JSON.stringify(baseline);
  const change = (patch) => {
    setValue((v) => ({ ...v, ...patch }));
    setSaved(false);
    setError("");
  };
  const upload = async (file) => {
    if (!file || locked) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5e5) {
      setError(t("sidebar.imageError"));
      return;
    }
    setReading(true);
    setError("");
    try {
      const logo2 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      change({ logo: logo2 });
    } catch {
      setError(t("sidebar.imageError"));
    } finally {
      setReading(false);
    }
  };
  const label = value.name === "custom" ? value.customName.trim() || t("sidebar.custom") : t(`sidebar.${value.name}`);
  const logo = (size2) => value.logo ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("img", { src: value.logo, width: size2, height: size2, alt: "", style: { objectFit: "contain" } }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(SidebarBrandIcon, { size: size2 });
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(DetailSection, { title: t("sidebar.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "twui-muted", children: t("sidebar.description") }),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-settings", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "twui-navigation-modes", role: "group", "aria-label": t("sidebar.mode"), children: ["single", "teams"].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("button", { type: "button", className: "twui-navigation-mode", "aria-pressed": value.mode === mode, "aria-controls": "teamwork-navigation-details", disabled: locked, onClick: () => change({ mode }), children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-navigation-mode-icon", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Icon, { name: mode === "single" ? "panelLeftOpen" : "layers", size: 20 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-navigation-mode-copy", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("strong", { children: t(`sidebar.${mode}`) }) })
      ] }, mode)) }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { id: "teamwork-navigation-details", className: "twui-navigation-details", children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-editor", children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("aside", { className: "twui-navigation-preview", "aria-label": t("sidebar.preview"), children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-navigation-preview-label", children: t("sidebar.preview") }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-preview-shell", children: [
              /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-preview-ghost", "aria-hidden": "true", children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", {}),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", {})
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "twui-navigation-preview-rows", children: value.mode === "teams" && state.teams?.length ? state.teams.map((team2, index) => /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-preview-row", "data-selected": index === 0 || void 0, children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(TeamIcon, { team: team2, size: 20 }),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { children: team2.name })
              ] }, team2.id)) : /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-preview-row", "data-selected": true, children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-navigation-preview-icon", children: value.mode === "single" ? logo(20) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(SidebarBrandIcon, { size: 20 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { children: value.mode === "single" ? label : "Teamwork" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-preview-lines", "aria-hidden": "true", children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", {}),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", {}),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", {})
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "twui-subtle", children: t("sidebar.previewHint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "twui-navigation-fields", children: value.mode === "single" ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-stack", style: { gap: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("label", { htmlFor: "teamwork-navigation-name", className: "twui-label", children: t("sidebar.name") }),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                Select,
                {
                  id: "teamwork-navigation-name",
                  label: t("sidebar.name"),
                  value: value.name,
                  disabled: locked,
                  options: ["short", "full", "custom"].map((name) => ({ value: name, label: t(`sidebar.${name}`) })),
                  onChange: (name) => change({ name })
                }
              ),
              value.name === "custom" && /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-stack", style: { gap: 4 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Input, { "aria-label": t("sidebar.custom"), placeholder: t("sidebar.namePlaceholder"), value: value.customName, maxLength: 60, disabled: locked, onChange: (event) => change({ customName: event.target.value }) }),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("span", { className: "twui-subtle", children: [
                  value.customName.length,
                  "/60"
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-stack", style: { gap: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-label", children: t("sidebar.logo") }),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("input", { ref: fileInput, type: "file", hidden: true, accept: "image/png,image/jpeg,image/webp", disabled: locked, "aria-label": t("sidebar.upload"), onChange: (event) => {
                void upload(event.target.files?.[0]);
                event.target.value = "";
              } }),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
                "button",
                {
                  type: "button",
                  className: "twui-navigation-upload",
                  "data-dragging": dragging || void 0,
                  disabled: locked,
                  "aria-label": t(value.logo ? "sidebar.replaceLogo" : "sidebar.upload"),
                  onClick: () => fileInput.current?.click(),
                  onDragOver: (event) => {
                    event.preventDefault();
                    if (!locked) setDragging(true);
                  },
                  onDragLeave: (event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
                  },
                  onDrop: (event) => {
                    event.preventDefault();
                    setDragging(false);
                    void upload(event.dataTransfer.files[0]);
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-navigation-upload-logo", children: logo(32) }),
                    /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("span", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("strong", { children: t(reading ? "sidebar.reading" : value.logo ? "sidebar.replaceLogo" : "sidebar.upload") }),
                      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("small", { children: t("sidebar.dropHint") })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Icon, { name: "plus", size: 16 })
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-subtle", children: t("sidebar.imageHint") }),
              value.logo && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Button, { size: "sm", variant: "ghost", disabled: locked, onClick: () => change({ logo: "" }), children: t("sidebar.resetLogo") }) })
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-team-note", children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Icon, { name: "layers", size: 22 }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("h3", { children: t("sidebar.automatic") }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "twui-muted", children: t("sidebar.teamsHint") })
          ] }) })
        ] }),
        error && /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { role: "alert", className: "twui-navigation-error", children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Icon, { name: "warning", size: 16 }),
          error
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "twui-navigation-footer", children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Button, { variant: "primary", busy, disabled: locked || !dirty || value.mode === "single" && value.name === "custom" && !value.customName.trim(), onClick: async () => {
            setBusy(true);
            setError("");
            setSaved(false);
            try {
              await api.saveSidebar(value);
              setBaseline(value);
              setSaved(true);
            } catch {
              setError(t("sidebar.saveError"));
            } finally {
              setBusy(false);
            }
          }, children: t("sidebar.save") }),
          saved ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("span", { role: "status", className: "twui-navigation-saved", children: [
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Icon, { name: "check", size: 14 }),
              t("sidebar.saved")
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Button, { size: "sm", onClick: () => window.location.reload(), children: t("sidebar.reload") })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "twui-subtle", children: t("sidebar.applyHint") })
        ] })
      ] })
    ] })
  ] });
}

// src/web/TeamworkPanel.tsx
var import_jsx_runtime24 = require("react/jsx-runtime");
var TABS = [{ id: "presets", icon: "preset" }, { id: "plugins", icon: "plugin" }, { id: "skills", icon: "skill" }, { id: "connectors", icon: "mcp" }];
var isTab = (page) => TABS.some((x) => x.id === page);
var REFRESH_MS = 5e3;
var SUMMARY_MS = 3e4;
var views = /* @__PURE__ */ new Map();
var pluginText = {
  ready: ["plugin.ready", "success"],
  missing: ["plugin.missing", "warning"],
  disabled: ["plugin.disabled", "warning"],
  "version-mismatch": ["plugin.versionMismatch", "warning"],
  failed: ["plugin.failed", "danger"],
  pending: ["plugin.pending", "warning"],
  unknown: ["plugin.unknown", "neutral"]
};
var toolText = {
  available: ["tool.available", "success"],
  conditional: ["tool.conditional", "neutral"],
  missing: ["tool.missing", "warning"],
  unknown: ["tool.unknown", "neutral"]
};
var host = (server2) => server2.replace(/^https?:\/\//, "");
var missingTools = (preset) => preset.tools.filter((t) => t.required && (t.state === "missing" || t.state === "unknown"));
var role = (t, value) => t(value === "admin" ? "common.admin" : "common.member");
function synced(t, iso) {
  if (!iso) return t("sync.never");
  const seconds = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1e3));
  if (seconds < 60) return t("sync.justNow");
  if (seconds < 3600) return t("sync.minutes", { minutes: Math.round(seconds / 60) });
  return t("sync.at", { time: new Date(iso).toLocaleTimeString(t.locale) });
}
function useSummary(team2, revision) {
  const [summary, setSummary] = (0, import_react23.useState)();
  (0, import_react23.useEffect)(() => {
    setSummary(void 0);
    if (!team2) return;
    let active = true;
    let timer2;
    const load = async () => {
      let next = null;
      try {
        next = await api.summary(team2);
      } catch {
      }
      if (active) {
        setSummary(next);
        timer2 = setTimeout(load, SUMMARY_MS);
      }
    };
    void load();
    return () => {
      active = false;
      clearTimeout(timer2);
    };
  }, [team2, revision]);
  return summary;
}
var settingsWindow = /* @__PURE__ */ (() => {
  let present = false;
  let opener = () => false;
  const listeners2 = /* @__PURE__ */ new Set();
  let requestedSection = "account";
  const sectionListeners = /* @__PURE__ */ new Set();
  return {
    section: () => requestedSection,
    onSection(listener) {
      sectionListeners.add(listener);
      return () => {
        sectionListeners.delete(listener);
      };
    },
    declare(open2) {
      if (open2) opener = open2;
      if (!present) {
        present = true;
        listeners2.forEach((listener) => listener());
      }
    },
    open: (section) => {
      if (section) {
        requestedSection = section;
        sectionListeners.forEach((listener) => listener(section));
      }
      try {
        return opener();
      } catch {
        return false;
      }
    },
    subscribe(listener) {
      listeners2.add(listener);
      return () => {
        listeners2.delete(listener);
      };
    },
    getSnapshot: () => present
  };
})();
var browseRequests = /* @__PURE__ */ (() => {
  const listeners2 = /* @__PURE__ */ new Set();
  return {
    request(team2, home) {
      listeners2.forEach((listener) => listener(team2, home));
    },
    subscribe(listener) {
      listeners2.add(listener);
      return () => {
        listeners2.delete(listener);
      };
    }
  };
})();
var teamKey = (server2, profileId) => `teamwork:team:${server2}:${profileId}`;
function useTeamworkHost(dsh) {
  const currentSession = (0, import_react23.useRef)(dsh.currentSession ?? currentSessionTracker(dsh.sessions.list)).current;
  const sessionId = (0, import_react23.useSyncExternalStore)(dsh.sessions.list.subscribe, currentSession);
  const [snapshot, setState] = (0, import_react23.useState)();
  const [loadedSession, setLoadedSession] = (0, import_react23.useState)();
  const state = snapshot && (loadedSession === sessionId ? snapshot : { ...snapshot, session: null });
  const [loadError, setLoadError] = (0, import_react23.useState)();
  const request = (0, import_react23.useRef)();
  const workspaceRevision = (0, import_react23.useRef)(0);
  const saveWorkspace = async (teamId, path) => {
    await api.setWorkspace(teamId, path);
    workspaceRevision.current++;
    setState((previous) => previous && previous.server === state?.server && previous.authRevision === state.authRevision ? { ...previous, teams: previous.teams.map((team2) => team2.id === teamId ? { ...team2, workspace: path } : team2) } : previous);
  };
  const context = (0, import_react23.useRef)(sessionId);
  context.current = sessionId;
  const [toast, setToast] = (0, import_react23.useState)();
  const toastTimer = (0, import_react23.useRef)();
  const subscribeDshLocale = (0, import_react23.useCallback)((listener) => dsh.locale?.subscribe(listener) ?? (() => {
  }), [dsh.locale]);
  const dshLanguage = (0, import_react23.useSyncExternalStore)(subscribeDshLocale, () => dsh.locale?.getSnapshot().active);
  const locale = (dshLanguage ? pickLocale(dshLanguage) : void 0) ?? state?.locale ?? (navigator.language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en");
  const t = (0, import_react23.useMemo)(() => words(locale), [locale]);
  (0, import_react23.useEffect)(() => {
    setRequestLocale(locale);
  }, [locale]);
  const refresh = (0, import_react23.useCallback)(() => {
    if (request.current) return request.current;
    const session = context.current, revision = workspaceRevision.current;
    request.current = (async () => {
      try {
        const next = await api.state(session);
        if (context.current === session && revision === workspaceRevision.current) {
          setAttentionIdentity(next.server, next.authRevision, next.authenticated);
          setLoadedSession(session);
          setState(next);
          setLoadError(void 0);
        }
      } catch (error) {
        setLoadError(error);
      } finally {
        request.current = void 0;
      }
    })();
    return request.current;
  }, []);
  (0, import_react23.useEffect)(() => {
    let disposed = false;
    let timer2;
    const poll = async () => {
      await request.current;
      if (disposed) return;
      await refresh();
      if (!disposed) timer2 = setTimeout(poll, REFRESH_MS);
    };
    void poll();
    return () => {
      disposed = true;
      clearTimeout(timer2);
    };
  }, [refresh, sessionId]);
  const notify = (0, import_react23.useCallback)((message, tone = "neutral", undo) => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone, undo });
    toastTimer.current = setTimeout(() => setToast(void 0), undo ? 8e3 : tone === "danger" ? 6e3 : 3e3);
  }, []);
  (0, import_react23.useEffect)(() => () => clearTimeout(toastTimer.current), []);
  const run = (0, import_react23.useCallback)(async (action, done) => {
    try {
      const result = await action();
      const message = typeof done === "function" ? done(result) : done;
      if (message) notify(message);
      return true;
    } catch (error) {
      notify(describe(t, error), "danger");
      return false;
    } finally {
      await request.current;
      await refresh();
    }
  }, [notify, refresh, t]);
  const toastNode = toast && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Toast, { tone: toast.tone, children: [
    toast.message,
    toast.undo && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: () => {
      setToast(void 0);
      void toast.undo?.().catch((error) => notify(describe(t, error), "danger"));
    }, children: t("resource.undo") })
  ] });
  const retry = /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: () => void refresh(), children: t("common.retry") });
  const retryPage = /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { onClick: () => void refresh(), children: t("common.retry") });
  return { state, loadError, refresh, locale, t, notify, saveWorkspace, run, toastNode, retry, retryPage };
}
function useProfile(authenticated, server2) {
  const [profile, setProfile] = (0, import_react23.useState)();
  const [error, setError] = (0, import_react23.useState)();
  const [attempt, setAttempt] = (0, import_react23.useState)(0);
  (0, import_react23.useEffect)(() => {
    setError(void 0);
    if (!authenticated) {
      setProfile(void 0);
      return;
    }
    let cancelled = false;
    void api.profile().then((next) => {
      if (!cancelled) setProfile(next);
    }).catch((next) => {
      if (!cancelled) setError(next);
    });
    return () => {
      cancelled = true;
    };
  }, [authenticated, server2, attempt]);
  return { profile, error, retry: () => setAttempt((n) => n + 1) };
}
function TeamworkPanel({ host: dsh, initialTeamId }) {
  const { state, loadError, refresh, locale, t, notify, saveWorkspace, run, toastNode, retry, retryPage } = useTeamworkHost(dsh);
  const inWindow = (0, import_react23.useSyncExternalStore)(settingsWindow.subscribe, settingsWindow.getSnapshot);
  const [navCollapsed, setNavCollapsed] = (0, import_react23.useState)(() => {
    try {
      const saved = localStorage.getItem("teamwork:sidebar-collapsed");
      return saved === null ? void 0 : saved === "true";
    } catch {
      return void 0;
    }
  });
  const changeNav = (collapsed) => {
    setNavCollapsed(collapsed);
    try {
      localStorage.setItem("teamwork:sidebar-collapsed", String(collapsed));
    } catch {
    }
  };
  const [creatingSpace, setCreatingSpace] = (0, import_react23.useState)();
  const [knowledgeRevision, setKnowledgeRevision] = (0, import_react23.useState)(0);
  const [page, setPage] = (0, import_react23.useState)("home");
  const [loopActions, setLoopActions] = (0, import_react23.useState)(null);
  const [loopEntry, setLoopEntry] = (0, import_react23.useState)();
  const [section, setSection] = (0, import_react23.useState)("account");
  const [knowledgeView, setKnowledgeView] = (0, import_react23.useState)({ kind: "home" });
  const [artifactView, setArtifactView] = (0, import_react23.useState)({ kind: "list", list: "mine" });
  const [artifactQuery, setArtifactQuery] = (0, import_react23.useState)("");
  const [artifactLayoutTarget, setArtifactLayoutTarget] = (0, import_react23.useState)(null);
  const [usageRevision, setUsageRevision] = (0, import_react23.useState)(0);
  const [selectedTeam, setTeam] = (0, import_react23.useState)(initialTeamId ?? "");
  const browsed = state?.authenticated ? state.teams.find((x) => x.id === selectedTeam) ?? state.teams[0] : void 0;
  const team2 = browsed?.id ?? "";
  (0, import_react23.useEffect)(() => {
    setArtifactQuery("");
    setCreatingSpace(void 0);
  }, [team2, state?.server, state?.authenticated]);
  const [knowledgeAccess] = useRead(() => team2 ? api.team("GET", `teams/${encodeURIComponent(team2)}/knowledge`).then((x) => ({ team: team2, canCreateSpace: x.canCreateSpace })) : Promise.resolve({ team: team2, canCreateSpace: false }), [team2, state?.server, state?.authRevision]);
  const [query, setQuery] = (0, import_react23.useState)("");
  const [profile, setProfile] = (0, import_react23.useState)();
  const [profileError, setProfileError] = (0, import_react23.useState)();
  const [profileAttempt, setProfileAttempt] = (0, import_react23.useState)(0);
  const identity2 = (0, import_react23.useRef)();
  const restoringKnowledge = (0, import_react23.useRef)();
  const touched = (0, import_react23.useRef)(false);
  const browsing = (0, import_react23.useRef)({ team: team2, query });
  browsing.current = { team: team2, query };
  const latest = (0, import_react23.useRef)(state);
  latest.current = state;
  const authenticated = state?.authenticated, server2 = state?.server;
  (0, import_react23.useEffect)(() => {
    identity2.current = void 0;
    restoringKnowledge.current = void 0;
    touched.current = false;
    setProfile(void 0);
    setPage("home");
    setTeam(initialTeamId ?? "");
    setQuery("");
    setArtifactView({ kind: "list", list: "mine" });
  }, [authenticated, server2]);
  (0, import_react23.useEffect)(() => {
    setProfileError(void 0);
    if (!authenticated) return;
    let cancelled = false;
    void api.profile().then((next) => {
      if (cancelled) return;
      setProfile(next);
      const key = teamKey(server2, next.id);
      if (identity2.current === key) return;
      identity2.current = key;
      if (touched.current) {
        try {
          localStorage.setItem(key, browsing.current.team);
        } catch {
        }
        return;
      }
      const view = views.get(key);
      setQuery(view?.query ?? "");
      let saved = null;
      try {
        saved = localStorage.getItem(key);
      } catch {
      }
      saved ?? (saved = view?.team ?? null);
      const teams2 = latest.current?.teams ?? [];
      const chosen = teams2.find((t2) => t2.id === initialTeamId)?.id ?? teams2.find((t2) => t2.id === saved)?.id ?? teams2[0]?.id ?? "";
      const restore = !initialTeamId && view?.team === chosen ? view : void 0;
      restoringKnowledge.current = restore ? { team: chosen, view: restore.knowledgeView } : void 0;
      setPage(restore?.page ?? "home");
      setSection(restore?.section ?? "account");
      setKnowledgeView(restore?.knowledgeView ?? { kind: "home" });
      setArtifactView(restore?.artifactView ?? { kind: "list", list: "mine" });
      setTeam(chosen);
      if (!initialTeamId && saved === null && teams2.length > 1) setPage("choose");
    }).catch((error) => {
      if (!cancelled) setProfileError(error);
    });
    return () => {
      cancelled = true;
    };
  }, [authenticated, server2, profileAttempt]);
  (0, import_react23.useEffect)(() => {
    if (profile && identity2.current) views.set(identity2.current, { team: team2, query, page, section, knowledgeView, artifactView });
  }, [profile, team2, query, page, section, knowledgeView, artifactView]);
  const navigate = (next) => {
    touched.current = true;
    setPage(next);
  };
  const [knowledgePlace, setPlace] = (0, import_react23.useState)();
  const [spaceActions, setSpaceActions] = (0, import_react23.useState)(null);
  (0, import_react23.useEffect)(() => {
    const restore = restoringKnowledge.current;
    if (restore?.team === team2) {
      setKnowledgeView(restore.view);
      restoringKnowledge.current = void 0;
    } else setKnowledgeView({ kind: "home" });
  }, [team2]);
  const openSettings = (next) => {
    touched.current = true;
    if (next === "account" && profile) setProfileAttempt((n) => n + 1);
    setSection(next);
    setPage("settings");
  };
  const selectTeam = (id) => {
    touched.current = true;
    setArtifactView({ kind: "list", list: "mine" });
    setTeam(id);
    setPage((current) => current === "choose" ? "home" : current);
    setQuery("");
    if (profile) try {
      localStorage.setItem(teamKey(server2, profile.id), id);
    } catch {
    }
  };
  const follow = (0, import_react23.useRef)((_id, _home) => {
  });
  follow.current = (id, home) => {
    selectTeam(id);
    if (home) setPage("home");
  };
  (0, import_react23.useEffect)(() => browseRequests.subscribe((id, home) => follow.current(id, home)), []);
  (0, import_react23.useEffect)(() => {
    if (authenticated && selectedTeam && selectedTeam !== team2) {
      setTeam(team2);
      setQuery("");
      if (profile) try {
        localStorage.setItem(teamKey(server2, profile.id), team2);
      } catch {
      }
      notify(t("team.gone"));
    }
  }, [authenticated, selectedTeam, team2]);
  const summary = useSummary(browsed?.id, `${state?.server}:${state?.authRevision}`);
  const attention = useAttention();
  const agent = useAgentEntry(dsh, state, team2, t);
  const assistantPreset = state?.presets.find((p) => p.teamId === team2 && p.assistant);
  const assistantUnavailable = assistantPreset && state ? presetState(t, assistantPreset, state).blocked : t("home.work.quick.noAssistant");
  const askTeamAssistant = assistantPreset && state && !assistantUnavailable ? (prompt) => {
    const workspace = workspaceAt(dsh, state.teams.find((item) => item.id === team2)?.workspace);
    dsh.uiWorkspace.startSession(workspace?.workspaceId, { agentPreset: `team:${team2}:${assistantPreset.id}`, ...prompt === void 0 ? {} : { prompt, whenDraftExists: "append" } });
  } : void 0;
  const [mcp] = useRead(() => api.localMcp(), [team2, state?.server, state?.sync.lastSuccess]);
  const connectorsWait = mcp?.servers.filter((item) => item.team === team2 && waitingConnector(item)).length ?? 0;
  if (!state) {
    return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Words.Provider, { value: t, children: loadError ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Panel, { label: "Teamwork", centered: true, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ErrorState, { title: t("load.failed"), action: retryPage, children: describe(t, loadError) }) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Shell,
      {
        label: "Teamwork",
        navLabel: t("nav.label"),
        navCollapsed,
        title: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 100, height: 18 }),
        navHead: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamIdentitySkeleton, {}),
        nav: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavItemsSkeleton, {}),
        navFoot: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavAccountSkeleton, {}),
        children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-columns", "aria-busy": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DocumentSkeleton, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 3 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 2 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 2 }) })
          ] })
        ] })
      }
    ) });
  }
  if (!state.authenticated) {
    return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Words.Provider, { value: t, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Panel, { label: "Teamwork", centered: true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SignIn, { state, run }),
      toastNode
    ] }) });
  }
  const presets = state.presets.filter((item) => item.teamId === team2);
  const choosing = page === "choose" && state.teams.length > 1;
  const shown = choosing ? "choose" : page === "choose" ? "home" : page;
  const pending = state.phones.filter((p) => p.status === "pending").length;
  const noTeam = /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Onboarding, { title: t("noTeam.title"), subtitle: t("noTeam.body"), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-onboarding-start", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", size: "lg", block: true, trailingIcon: "external", onClick: () => open(`${state.server}/teams`), children: t("noTeam.open") }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "lg", block: true, icon: "refresh", onClick: () => run(() => api.sync(), t("noTeam.refreshed")), children: t("noTeam.refresh") })
  ] }) });
  const spaces = state.knowledge.spaces.filter((space) => space.teamId === team2);
  const openKnowledge = (view) => {
    setKnowledgeView(view);
    navigate("knowledge");
  };
  const knowledgeHere = shown === "knowledge";
  const place2 = knowledgePlace?.team === team2 && knowledgePlace.server === state.server ? knowledgePlace : void 0;
  const spaceLanding = knowledgeHere && (knowledgeView.kind === "home" || knowledgeView.kind === "space");
  const spacePage = spaceLanding && (knowledgeView.kind !== "space" || knowledgeView.id === place2?.spacePage?.id) ? place2?.spacePage : void 0;
  const loadingSpace = spaceLanding && !!team2 && (place2?.loading ?? true);
  const openLoops = (view = { kind: "list" }) => {
    setLoopEntry({ team: team2, view });
    navigate("loops");
  };
  const here = attention.get(team2);
  const updatedSpaces = new Set(knowledgeUpdates(here?.fresh).map((d) => d.spaceId));
  const title = {
    loops: t("loopPage.title"),
    home: browsed ? t("home.title", { team: browsed.name }) : t("page.home"),
    artifacts: t("artifacts.title"),
    knowledge: t("knowledge.title"),
    presets: t("tabs.presets"),
    plugins: t("tabs.plugins"),
    skills: t("tabs.skills"),
    connectors: t("tabs.connectors"),
    usage: t("page.usage"),
    settings: t("settings.title"),
    choose: t("choose.title")
  };
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Words.Provider, { value: t, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    Shell,
    {
      label: "Teamwork",
      navLabel: t("nav.label"),
      navCollapsed,
      title: loadingSpace ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-sr-only", children: title[shown] }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 112, height: 18 })
      ] }) : spacePage?.name ?? title[shown],
      bare: shown === "artifacts" && (artifactView.kind === "artifact" || artifactView.kind === "sample") && !!state.teams.length || knowledgeHere && !!state.teams.length && !spaceLanding,
      meta: shown === "loops" ? t("loopPage.solo.description") : shown === "usage" ? t("team.usageScope") : shown === "artifacts" ? t("artifacts.lead") : knowledgeHere ? loadingSpace ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-kb-space-meta", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 68, height: 12 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 104, height: 12 })
      ] }) : spacePage ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SpaceHeaderMeta, { space: spacePage }) : t("knowledge.lead") : isTab(shown) ? t(`resources.lead.${shown}`) : shown === "home" ? t("home.description") : shown === "settings" || shown === "choose" ? void 0 : browsed?.name,
      actions: spaceLanding ? loadingSpace ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row twui-kb-space-actions", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 84, height: 32 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 96, height: 32 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 56, height: 32 })
      ] }) : spacePage?.canEdit ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-row twui-kb-space-actions", ref: setSpaceActions }) : void 0 : shown === "loops" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { ref: setLoopActions }) : shown === "usage" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", icon: "refresh", onClick: () => setUsageRevision((n) => n + 1), children: t("sync.refresh") }) : shown === "home" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", icon: "smartphone", onClick: () => {
          if (!settingsWindow.open("devices")) openSettings("devices");
        }, children: t("home.remoteAccess") }),
        browsed && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", trailingIcon: "external", onClick: () => open(`${browsed.consoleUrl}/overview`), children: t(browsed.role === "admin" ? "teams.manage" : "teams.view") })
      ] }) : shown === "artifacts" && artifactView.kind === "list" && !!state.teams.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Input, { className: "twui-header-search", icon: "search", type: "search", value: artifactQuery, onChange: (e) => setArtifactQuery(e.target.value), placeholder: t("artifacts.filter"), "aria-label": t("artifacts.filter") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { ref: setArtifactLayoutTarget })
      ] }) : isTab(shown) && !!state.teams.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Input, { className: "twui-header-search", icon: "search", type: "search", value: query, onChange: (e) => setQuery(e.target.value), placeholder: t("search.placeholder"), "aria-label": t("search.label") }) : void 0,
      navHead: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamSwitcher, { state, team: team2, elsewhere: state.teams.filter((x) => x.id !== team2 && waitsOn(attention.get(x.id))).map((x) => x.id), selectTeam, collapse: () => changeNav(true), expand: () => changeNav(false) }),
      nav: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavItem, { icon: "home", label: t("page.home"), current: shown === "home", onClick: () => navigate("home") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavItem, { icon: "loops", label: t("loopPage.title"), current: shown === "loops", signal: navSignal(here, "loops", t), onClick: () => openLoops() }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavItem, { icon: "shapes", label: t("artifacts.title"), current: shown === "artifacts", signal: navSignal(here, "artifacts", t), onClick: () => navigate("artifacts") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          NavItem,
          {
            icon: "library",
            label: t("knowledge.title"),
            current: knowledgeHere && !place2?.spaceId,
            signal: navSignal(here, "knowledge", t),
            warning: state.knowledge.lastError ? t("sync.failed") : void 0,
            onClick: () => openKnowledge({ kind: "home" }),
            action: knowledgeAccess?.team === team2 && knowledgeAccess.canCreateSpace ? { label: t("kb.manage.newSpace"), text: t("kb.manage.space"), onClick: () => setCreatingSpace({ team: team2, server: state.server }) } : void 0
          }
        ),
        !!spaces.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-nav-children", children: spaces.map((space) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          NavSubItem,
          {
            label: space.name,
            current: knowledgeHere && place2?.spaceId === space.id,
            update: updatedSpaces.has(space.id) ? t("kb.newUpdate") : void 0,
            onClick: () => openKnowledge({ kind: "space", id: space.id })
          },
          space.id
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavItem, { icon: "chartColumn", label: t("page.usage"), current: shown === "usage", onClick: () => navigate("usage") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("hr", { className: "twui-nav-divider" }),
        TABS.map((x) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NavItem, { icon: x.icon, label: t(`tabs.${x.id}`), current: shown === x.id, warning: x.id === "connectors" && connectorsWait ? t("connectors.waiting", { count: connectorsWait }) : void 0, onClick: () => navigate(x.id) }, x.id))
      ] }),
      navFoot: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        NavFoot,
        {
          profile,
          detail: browsed ? role(t, browsed.role) : host(state.server),
          onProfile: () => {
            if (!(inWindow && settingsWindow.open())) openSettings("account");
          },
          settings: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-nav-settings", children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
              Button,
              {
                variant: "ghost",
                icon: "settings",
                "aria-label": t("settings.title"),
                title: t("settings.title"),
                "aria-current": shown === "settings" ? "page" : void 0,
                onClick: () => {
                  if (!(inWindow && settingsWindow.open())) openSettings(section);
                }
              }
            ),
            !!pending && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-nav-settings-count", "aria-hidden": "true", children: pending })
          ] })
        }
      ),
      footer: shown === "home" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        HomeFooter,
        {
          state,
          budget: browsed ? summary === void 0 ? void 0 : summary?.budget ?? null : false,
          spent: summary?.points,
          run,
          openConnection: () => {
            if (!(inWindow && settingsWindow.open())) openSettings("account");
          }
        }
      ) : void 0,
      children: [
        loadError !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(StatusNotice, { action: retry, children: t("load.staleLine", { reason: describe(t, loadError) }) }),
        state.sync.lastError && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Banner, { tone: "warning", title: t("sync.failedTitle"), action: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "refresh", onClick: () => run(() => api.sync(), t("sync.done")), children: t("common.retry") }), children: t("sync.failedBody") }),
        shown === "choose" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamChooser, { state, select: selectTeam }) : shown === "settings" ? inWindow ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SettingsElsewhere, { pending }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Tabs, { label: t("settings.sections"), value: section, onChange: openSettings, items: [
            { id: "account", label: t("settings.account") },
            { id: "devices", label: t("settings.devices"), ...pending ? { count: pending } : {} },
            { id: "sidebar", label: t("sidebar.title") }
          ] }),
          section === "account" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccountSettings, { state, profile, error: profileError, retry: () => setProfileAttempt((n) => n + 1), run, browse: (id) => follow.current(id, true) }),
          section === "devices" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Phones, { state, run }),
          section === "sidebar" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SidebarSettings, { state })
        ] }) : !state.teams.length ? noTeam : isTab(shown) ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Resources, { state, team: team2, dsh, run, tab: shown, query }) : shown === "knowledge" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Agent.Provider, { value: agent, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          TeamKnowledgeBrowser,
          {
            state,
            team: team2,
            notify,
            sync: () => run(() => api.sync(), t("sync.done")),
            view: knowledgeView,
            onView: setKnowledgeView,
            onPlace: setPlace,
            headerActionsTarget: spaceActions,
            revision: knowledgeRevision,
            onNewSpace: () => setCreatingSpace({ team: team2, server: state.server }),
            local: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamKnowledge, { state, team: team2, dsh, run, choose: () => navigate("home") })
          },
          `knowledge:${state.server}:${team2}:${state.authRevision}`
        ) }) : shown === "artifacts" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Agent.Provider, { value: agent, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamArtifacts, { state, team: team2, notify, view: artifactView, onView: setArtifactView, query: artifactQuery, layoutTarget: artifactLayoutTarget }, `artifacts:${state.server}:${team2}:${state.authRevision}`) }) : shown === "loops" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Agent.Provider, { value: agent, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LoopWorkspace, { initialView: loopEntry?.team === team2 ? loopEntry.view : void 0, actionsTarget: loopActions, state, team: team2, me: profile?.id, notify }, `loops:${state.server}:${team2}:${state.authRevision}`) }) : shown === "usage" && browsed ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamUsage, { team: browsed, locale, revision: usageRevision }, `usage:${team2}`) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-columns", children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Agent.Provider, { value: agent, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(HomeCollaboration, { server: state.server, assistant: askTeamAssistant, assistantAvatar: assistantPreset && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PresetAvatar, { avatar: assistantPreset.avatar, name: assistantPreset.name }), assistantUnavailable, team: team2, onOpen: openLoops }, `home-collaboration:${team2}`) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(HomeModels, { state, team: team2, dsh, run }, `home-models:${team2}`),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(HomeKnowledge, { state, team: team2, open: openKnowledge }, `home-knowledge:${team2}`),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(HomeArtifacts, { state, team: team2, onView: (view) => {
              setArtifactView(view);
              navigate("artifacts");
            } }, `home-artifacts:${team2}`)
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
            browsed && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamHomeSettings, { saveWorkspace, dsh, state, team: browsed, run }, team2),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-stack", "aria-labelledby": "teamwork-home-mobile", children: [
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-home-mobile", title: t("home.mobileTitle") }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", children: [
                /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: t("home.mobileBody") }),
                /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Button, { size: "sm", trailingIcon: "external", onClick: () => open("https://apps.apple.com/us/app/dsh-teamwork/id6836742245"), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true", focusable: "false", style: { flexShrink: 0 }, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("path", { d: "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" }) }),
                    "App Store"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Button, { size: "sm", trailingIcon: "external", onClick: () => open("https://play.google.com/store/apps/details?id=com.dshteamwork.app"), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true", focusable: "false", style: { flexShrink: 0 }, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("path", { d: "M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z" }) }),
                    "Google Play"
                  ] })
                ] })
              ] }) })
            ] })
          ] })
        ] }),
        creatingSpace?.team === team2 && creatingSpace.server === state.server && knowledgeAccess?.team === team2 && knowledgeAccess.canCreateSpace && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          NewSpace,
          {
            base: `teams/${encodeURIComponent(team2)}/knowledge`,
            notify,
            onClose: () => setCreatingSpace(void 0),
            onMade: (id) => {
              setCreatingSpace(void 0);
              setKnowledgeRevision((n) => n + 1);
              openKnowledge({ kind: "space", id });
              void run(() => api.sync());
            }
          },
          `${state.server}:${team2}`
        ),
        toastNode
      ]
    }
  ) });
}
function TeamworkSettings({ host: dsh, close }) {
  const { state, loadError, t, run, toastNode, retry, retryPage } = useTeamworkHost(dsh);
  const [section, setSection] = (0, import_react23.useState)(settingsWindow.section);
  (0, import_react23.useEffect)(() => settingsWindow.onSection(setSection), []);
  const { profile, error, retry: retryProfile } = useProfile(state?.authenticated, state?.server);
  const body = !state ? loadError ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ErrorState, { title: t("load.failed"), action: retryPage, children: describe(t, loadError) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SettingsSkeleton, { section, onSection: setSection }) : !state.authenticated ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SignIn, { state, run }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    loadError !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(StatusNotice, { action: retry, children: t("load.staleLine", { reason: describe(t, loadError) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Tabs, { label: t("settings.sections"), value: section, onChange: setSection, items: [
      { id: "account", label: t("settings.account") },
      { id: "devices", label: t("settings.devices"), ...state.phones.some((p) => p.status === "pending") ? { count: state.phones.filter((p) => p.status === "pending").length } : {} },
      { id: "sidebar", label: t("sidebar.title") }
    ] }),
    section === "account" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccountSettings, { state, profile, error, retry: retryProfile, run, browse: (id) => {
      if (profile) try {
        localStorage.setItem(teamKey(state.server, profile.id), id);
      } catch {
      }
      browseRequests.request(id, true);
      close();
      dsh.layout?.selectPanel(PANEL_ID);
    } }),
    section === "devices" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Phones, { state, run }),
    section === "sidebar" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SidebarSettings, { state })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Words.Provider, { value: t, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(UIRoot, { className: "twui-settings", role: "region", "aria-label": t("settings.title"), children: [
    body,
    toastNode
  ] }) });
}
function SettingsElsewhere({ pending }) {
  const t = useT();
  const mac = /Mac|iPhone|iPad/.test(navigator.platform ?? "");
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-shell-hint", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { children: t("settings.inWindow") }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("ol", { className: "twui-muted", style: { margin: 0, paddingLeft: 20, display: "grid", gap: 6 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("li", { children: [
        t("settings.inWindowOpen"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("kbd", { className: "twui-kbd", children: mac ? "⌘ ," : "Ctrl ," })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("li", { children: t("settings.inWindowPick") })
    ] }),
    !!pending && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: t("settings.devicesWaiting", { count: pending }) })
  ] });
}
function TeamSwitcher({ state, team: team2, elsewhere, selectTeam, collapse, expand }) {
  const t = useT();
  const shown = state.teams.find((x) => x.id === team2);
  const [detail] = useRead(() => shown ? api.team("GET", `teams/${encodeURIComponent(shown.id)}`) : Promise.resolve(void 0), [shown?.id]);
  const mark = shown ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamIcon, { team: shown, size: 30 }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(BrandMark, { size: 30, title: "DSH Teamwork" });
  const identity2 = /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-nav-team-mark", children: mark }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-nav-team-text", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("strong", { className: "twui-team-name", children: [
        shown?.name ?? "Teamwork",
        !!elsewhere.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-signal-dot twui-nav-team-signal", role: "img", "aria-label": t("nav.waitingElsewhere") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("small", { children: detail ? t(detail.members.length === 1 ? "nav.memberCountOne" : "nav.memberCount", { count: detail.members.length }) : "…" })
    ] })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-nav-team-header", "data-switchable": state.teams.length > 1 || void 0, children: [
    state.teams.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-nav-team twui-nav-team-switch", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Select,
      {
        label: t("nav.chooseTeam"),
        value: team2,
        onChange: selectTeam,
        triggerContent: identity2,
        options: state.teams.map((x) => ({ value: x.id, label: x.name, description: elsewhere.includes(x.id) ? `${role(t, x.role)} · ${t("nav.waiting")}` : role(t, x.role) }))
      }
    ) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-nav-team twui-nav-team-single", children: identity2 }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("button", { type: "button", className: "twui-nav-collapse", "aria-label": t("nav.collapse"), title: t("nav.collapse"), "aria-expanded": true, onClick: collapse, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "panelLeftClose" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("button", { type: "button", className: "twui-nav-expand", "aria-label": t("nav.expand"), title: t("nav.expand"), "aria-expanded": false, onClick: expand, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-nav-expand-mark", children: mark }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-nav-expand-icon", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "panelLeftOpen" }) })
    ] })
  ] });
}
function NavFoot({ profile, detail, onProfile, settings }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-nav-account", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("button", { type: "button", className: "twui-nav-profile", title: t("account.title"), onClick: onProfile, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PersonAvatar, { id: profile?.id, name: profile?.name, email: profile?.email, image: profile?.image, size: 30 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-nav-profile-text", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: profile?.name || t("account.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("small", { children: detail })
      ] })
    ] }),
    settings
  ] });
}
function TeamworkVersion() {
  const t = useT();
  const [info, setInfo] = (0, import_react23.useState)();
  const [pending, setPending] = (0, import_react23.useState)();
  const [open2, setOpen] = (0, import_react23.useState)(false);
  const check = (0, import_react23.useCallback)(async (target, refresh = false) => {
    setPending(target ? "installing" : "checking");
    try {
      setInfo(await api.selfUpdate(target, refresh));
    } catch {
      setInfo((prev) => ({ current: prev?.current ?? "", status: target ? "unknown" : "failed" }));
    } finally {
      setPending(void 0);
    }
  }, []);
  (0, import_react23.useEffect)(() => {
    void check();
  }, [check]);
  (0, import_react23.useEffect)(() => {
    if (open2 || pending || info?.status === "restart") return;
    const timer2 = window.setInterval(() => {
      if (!document.hidden) void check();
    }, 36e5);
    return () => window.clearInterval(timer2);
  }, [open2, pending, info, check]);
  const status = pending ?? info?.status ?? "checking";
  const available = status === "available";
  const failed = status === "failed" || status === "upgradeFailed" || status === "unknown";
  const quiet = status === "current" || status === "unsupported";
  const label = t(`update.${status}`, { version: info?.target ?? "" });
  const current = info?.current ? `v${info.current}` : "";
  const action = available ? t("update.action") : failed || status === "current" ? t("update.retry") : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { "aria-live": "polite", "aria-atomic": "true", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
      Button,
      {
        size: "sm",
        variant: "ghost",
        className: "twui-update",
        "data-state": status,
        "aria-haspopup": "dialog",
        title: `Teamwork ${current} · ${label}`,
        busy: !!pending,
        onClick: () => {
          setOpen(true);
          if (status === "current" || status === "failed") void check(void 0, true);
        },
        children: [
          (failed || status === "incompatible") && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "warning", size: 14 }),
          status === "applied" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "check", size: 14 }),
          quiet ? current : failed ? t("update.attention") : status === "incompatible" ? t("update.blocked") : label,
          available && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "chevronRight", size: 14 })
        ]
      }
    ) }),
    open2 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Confirm,
      {
        title: `Teamwork · ${label}`,
        confirmLabel: action,
        cancelLabel: available ? t("update.later") : t("common.close"),
        onCancel: () => setOpen(false),
        onConfirm: action ? () => void check(available ? info?.target : void 0, true) : void 0,
        children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-update-body", role: "status", children: [
          current && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-update-versions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
              t("update.installed"),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: current })
            ] }),
            info?.target && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "arrowRight", size: 18 }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
                t("update.target"),
                /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("strong", { children: [
                  "v",
                  info.target
                ] })
              ] })
            ] })
          ] }),
          pending && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-update-track", role: "progressbar", "aria-label": label }),
          available && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("update.confirm") }),
          status === "installing" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("update.wait") }),
          pending && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => setOpen(false), children: t("update.background") }),
          status === "restart" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("update.restartHelp") }),
          failed && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("update.recover") }),
          !pending && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("a", { className: "twui-link", href: "https://github.com/dsh-teamwork/dsh-teamwork/blob/main/docs/en/release-notes.md", target: "_blank", rel: "noopener noreferrer", children: [
            t("update.notes"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "external", size: 13 })
          ] })
        ] })
      }
    )
  ] });
}
function HomeFooter({ state, budget, spent, run, openConnection }) {
  const t = useT();
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const source = host(state.server);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-footer-identity", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-footer-name", children: "Teamwork" }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        Button,
        {
          variant: "ghost",
          size: "sm",
          icon: "server",
          className: "twui-footer-connection",
          "aria-label": `${t("account.connection")} · ${source}`,
          title: state.server,
          onClick: openConnection,
          children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-footer-service", children: source })
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row twui-footer-actions", children: [
      budget && budget.state === "known" && budget.remaining !== null && spent !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Budget, { budget, spent }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { role: "status", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: state.sync.lastError ? "warning" : "success", dot: true, children: state.sync.running ? t("sync.running") : state.sync.lastError ? t("sync.failed") : synced(t, state.sync.lastSuccess) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        Button,
        {
          variant: "ghost",
          size: "sm",
          icon: "refresh",
          "aria-label": t("sync.refresh"),
          busy: busy || state.sync.running,
          onClick: async () => {
            setBusy(true);
            await run(() => api.sync(), t("sync.done"));
            setBusy(false);
          },
          children: t("sync.refresh")
        }
      ),
      accessSurface() !== "hidden" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamworkVersion, {})
    ] })
  ] });
}
function Resources({ state, team: team2, dsh, run, tab, query }) {
  const teamName = state.teams.find((x) => x.id === team2)?.name ?? team2;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    tab === "presets" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PresetsPage, { state, team: team2, teamName, dsh, query, run }, `presets:${team2}`),
    tab === "plugins" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PluginsPage, { team: team2, teamName, server: state.server, plugins: state.plugins.filter((p) => p.teamId === team2), query, run }, `plugins:${team2}`),
    tab === "skills" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SkillsPage, { state, team: team2, teamName, query, run }, `skills:${team2}`),
    tab === "connectors" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ConnectorsPage, { team: team2, server: state.server, query }, `connectors:${team2}`)
  ] });
}
function TeamKnowledge({ state, team: team2, dsh, run, choose }) {
  const t = useT();
  const k = state.knowledge;
  const spaces = k.spaces.filter((space) => space.teamId === team2), held = spaces.filter((space) => space.synced);
  const documents = held.reduce((count, space) => count + space.documents, 0);
  const consoleUrl = state.teams.find((x) => x.id === team2)?.consoleUrl;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-stack", "aria-labelledby": "teamwork-knowledge-local", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-knowledge-local", title: t("knowledge.local"), action: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      consoleUrl && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", trailingIcon: "external", onClick: () => open(`${consoleUrl}/knowledge`), children: t("knowledge.console") }),
      !!spaces.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", onClick: choose, children: t("knowledge.choose") })
    ] }) }),
    k.lastError && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Banner, { tone: "warning", title: t("knowledge.failedTitle"), action: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "refresh", onClick: () => run(() => api.sync(), t("sync.done")), children: t("common.retry") }), children: k.lastSuccess ? t("knowledge.failedBody", { time: new Date(k.lastSuccess).toLocaleString(t.locale) }) : t("knowledge.failedNever") }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-knowledge-summary", children: !spaces.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { children: k.lastSuccess ? t("knowledge.none") : t("knowledge.spacesUnknown") }) : !held.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { children: t("knowledge.noneSynced") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: t("knowledge.summary", { spaces: held.length, documents }) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { children: [
        held.map((space) => space.name).join(t("list.separator")),
        " · ",
        synced(t, k.lastSuccess)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("knowledge.scope") })
    ] }) }) }),
    !!spaces.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(KnowledgeSearch, { state, team: team2, dsh, run }, team2)
  ] });
}
function KnowledgeSearch({ state, team: team2, dsh, run }) {
  const t = useT();
  const [query, setQuery] = (0, import_react23.useState)("");
  const [hits, setHits] = (0, import_react23.useState)();
  (0, import_react23.useEffect)(() => {
    setHits(void 0);
    if (!query.trim()) return;
    let alive = true;
    const timer2 = setTimeout(() => {
      api.searchKnowledge(team2, query.trim()).then((next) => {
        if (alive) setHits(next);
      }, () => {
        if (alive) setHits(null);
      });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer2);
    };
  }, [team2, query]);
  const presets = state.presets.filter((p) => p.teamId === team2);
  const preset = presets.find((p) => p.assistant) ?? presets[0];
  const consoleUrl = state.teams.find((x) => x.id === team2)?.consoleUrl;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 12 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Input, { type: "search", icon: "search", size: "lg", "aria-label": t("knowledge.search"), placeholder: t("knowledge.search"), value: query, onChange: (e) => setQuery(e.target.value) }),
    hits === null && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", role: "status", children: t("knowledge.searchFailed") }),
    hits && !hits.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", role: "status", children: t("knowledge.noHits") }),
    hits && !!hits.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-resource-list", "aria-label": t("knowledge.hits", { count: hits.length }), children: hits.map((hit) => {
      const citation = `knowledge:${hit.documentId}@${hit.version}`;
      return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        Item,
        {
          icon: "fileText",
          title: hit.title,
          description: hit.snippet || void 0,
          tags: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
            hit.online && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { outline: true, title: t("knowledge.onlineHint"), children: t("knowledge.online") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", children: [...hit.place, `v${hit.version}`].join(" · ") })
          ] }),
          actions: hit.online ? consoleUrl && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", trailingIcon: "external", onClick: () => open(`${consoleUrl}/knowledge/${encodeURIComponent(hit.documentId)}`), children: t("knowledge.open") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
            preset && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: () => startSession(dsh, preset, state, t("knowledge.askPrompt", { title: hit.title, citation })), children: t("knowledge.use") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => run(async () => {
              if (!navigator.clipboard?.writeText) throw new Error(t("knowledge.copyUnavailable", { citation }));
              await navigator.clipboard.writeText(citation);
            }, t("knowledge.copied")), children: t("knowledge.copy") }),
            consoleUrl && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", trailingIcon: "external", onClick: () => open(`${consoleUrl}/knowledge/${encodeURIComponent(hit.documentId)}`), children: t("knowledge.open") })
          ] })
        },
        hit.documentId
      );
    }) })
  ] });
}
function AccountTeams({ state, browse, run }) {
  const t = useT(), access = useLocalAccess(run);
  const teams2 = access.data?.teams ?? state.teams;
  const membership = new Map(state.teams.map((team2) => [team2.id, team2]));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(DetailSection, { title: t("nav.teams"), count: teams2.length || void 0, children: [
    access.data?.remote && teams2.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: t("access.hint") }),
    teams2.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-account-team-list", children: teams2.map((x) => {
      const detail = membership.get(x.id), local = access.data?.teams.find((team2) => team2.id === x.id);
      const path = detail?.workspace ?? local?.workspace;
      return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-item twui-account-team-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamIcon, { team: detail ?? x, size: 32 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-team-details", children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-team-identity", children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { className: "twui-item-title", children: x.name }),
            detail && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: detail.role === "admin" ? "brand" : "neutral", children: role(t, detail.role) })
          ] }),
          path ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-team-path", children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalDirectoryPath, { path }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalPathCopy, { path, label: t("teams.workspaceCopy"), run, workspace: true })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-muted", children: t("teams.workspaceUnset") })
        ] }),
        detail && local?.enabled !== false && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => browse(x.id), children: t("teams.browse") }),
        local && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Switch,
          {
            checked: local.enabled,
            disabled: access.busy || !access.data?.remote,
            label: t("access.enabled", { team: x.name }),
            onChange: (enabled) => void access.save({ teamId: x.id, enabled })
          }
        )
      ] }, x.id);
    }) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: t("account.noTeams") }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccessNotice, { access })
  ] });
}
function AccountSync({ state, run }) {
  const t = useT();
  const [busy, setBusy] = (0, import_react23.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(DetailSection, { title: t("syncCard.title"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("ul", { className: "twui-setting-rows", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      SettingRow,
      {
        title: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
          state.sync.auto ? t("syncCard.auto") : t("syncCard.manual"),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-account-sync-server", title: state.server, children: [
            "· ",
            host(state.server)
          ] })
        ] }),
        description: t("syncCard.last", { when: state.sync.running ? t("sync.running") : synced(t, state.sync.lastSuccess), teams: state.teams.length, documents: state.knowledge.documents }),
        children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "refresh", busy: busy || state.sync.running, onClick: async () => {
          setBusy(true);
          try {
            await run(() => api.sync(), t("sync.done"));
          } finally {
            setBusy(false);
          }
        }, children: t("sync.refresh") })
      }
    ) }),
    state.knowledge.recovery && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SettingRow, { title: t("knowledge.recovered"), description: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalDirectoryPath, { path: state.knowledge.recovery.directory }), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: () => void run(() => api.acknowledgeKnowledgeRecovery(state.knowledge.recovery.id)), children: t("knowledge.ackRecovery") }) }),
    state.sync.lastError && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: state.sync.lastError })
  ] });
}
function TeamHomeSettings({ state, team: team2, dsh, saveWorkspace, run }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-stack twui-home-team-settings", "aria-label": t("home.teamSettings"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-home-settings", title: t("home.teamSettings") }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-home-settings-sections", children: [
      team2.workspace && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamWorkspace, { saveWorkspace, team: team2, path: team2.workspace, dsh, run }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("knowledge.spacesTitle"), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(KnowledgeSpaces, { state, team: team2.id, run }) })
    ] }) })
  ] });
}
function LocalPathCopy({ path, label, run, workspace = false }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", icon: "copy", "aria-label": label, title: label, disabled: !path, onClick: () => {
    if (!path) return;
    void run(async () => {
      try {
        await navigator.clipboard.writeText(path);
      } catch {
        throw new Error(t(workspace ? "teams.workspaceCopyUnavailable" : "knowledge.pathCopyUnavailable", { path }));
      }
    }, t(workspace ? "teams.workspaceCopied" : "knowledge.pathCopied"));
  } });
}
function KnowledgeSpaces({ state, team: team2, run }) {
  const t = useT();
  const spaces = state.knowledge.spaces.filter((space) => space.teamId === team2);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-section-desc", children: t("knowledge.spacesBody") }),
    !spaces.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: state.knowledge.lastSuccess ? t("knowledge.none") : t("knowledge.spacesUnknown") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("ul", { className: "twui-home-space-rows", "aria-label": t("knowledge.spacesTitle"), children: spaces.map((space) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("li", { className: "twui-home-space-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-home-space-details", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-home-space-name", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { title: space.name, children: space.name }) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-home-space-path-line", children: [
          space.path ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalDirectoryPath, { path: space.path }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-home-local-path", children: t("knowledge.pathPending") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalPathCopy, { path: space.path, label: t("knowledge.copyPath", { space: space.name }), run })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        Switch,
        {
          checked: space.synced,
          label: t("knowledge.syncSpace", { space: space.name }),
          onChange: (on) => void run(() => api.chooseKnowledgeSpace(space.id, on), t(on ? "knowledge.spaceOn" : "knowledge.spaceOffDone", { space: space.name }))
        }
      )
    ] }, space.id)) })
  ] });
}
function TeamWorkspace({ team: team2, path, dsh, saveWorkspace, run }) {
  const t = useT();
  const [open2, setOpen] = (0, import_react23.useState)(false);
  const pick = (selected) => run(async () => {
    const workspace = workspaceAt(dsh, selected) ?? await dsh.workspaces.create({ path: selected });
    await saveWorkspace(team2.id, workspace.path);
  }, t("teams.workspaceSaved"));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-workspace-section", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(DetailSection, { title: t("team.workspaceTitle"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 8 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-home-workspace-line", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-home-space-name", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { title: team2.name, children: team2.name }) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalDirectoryPath, { path }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalPathCopy, { path, label: t("teams.workspaceCopy"), run, workspace: true }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "secondary", className: "twui-workspace-change", "aria-haspopup": "dialog", "aria-expanded": open2, onClick: () => setOpen(!open2), children: t("teams.workspaceChange") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: t("teams.workspaceHint") })
    ] }),
    open2 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamDirectoryPicker, { host: dsh, start: path, close: () => setOpen(false), select: pick })
  ] }) });
}
function TeamUsage({ team: team2, locale, revision }) {
  const t = useT();
  const [period, setPeriod] = (0, import_react23.useState)(30);
  const [attempt, setAttempt] = (0, import_react23.useState)(0);
  const [usage, setUsage] = (0, import_react23.useState)();
  const [failure2, setFailure] = (0, import_react23.useState)();
  (0, import_react23.useEffect)(() => {
    let alive = true;
    setUsage(void 0);
    setFailure(void 0);
    api.teamUsage(team2.id, period).then((next) => {
      if (alive) setUsage(next);
    }, (error) => {
      if (alive) {
        setUsage(null);
        setFailure(describe(t, error));
      }
    });
    return () => {
      alive = false;
    };
  }, [team2.id, period, attempt, revision]);
  const date = (at) => new Intl.DateTimeFormat(t.locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(at));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage", children: [
    usage === null ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { role: "alert", className: "twui-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { children: t("team.usageUnavailable") }),
      failure2 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-subtle", children: failure2 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { onClick: () => setAttempt((n) => n + 1), children: t("common.retry") })
    ] }) : usage === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UsageSkeleton, {}) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_jsx_runtime24.Fragment, { children: (usage.budget.state !== "unlimited" || usage.budget.tokenLimited || usage.nearLimit.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-toolbar", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 4 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h3", { children: t("team.budgetTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-subtle", children: t("team.currentQuota") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: budgetLabel(t, usage.budget) })
      ] }),
      usage.budget.resetAt && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: t("team.budgetReset", { time: date(usage.budget.resetAt) }) }),
      usage.nearLimit.map((limit) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: limit.threshold >= 100 ? "danger" : "warning", children: t("team.nearLimit", { who: t(`team.scope.${limit.scope}`), period: t(`team.period.${limit.period}`), threshold: String(limit.threshold) }) }, `${limit.scope}:${limit.period}`))
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-toolbar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-usage-periods", role: "group", "aria-label": t("team.periodLabel"), children: [7, 30, 90].map((n) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("button", { type: "button", className: "twui-usage-period", "aria-pressed": period === n, onClick: () => setPeriod(n), children: t("team.periodDays", { count: n }) }, n)) }),
      usage && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("p", { className: "twui-subtle", children: [
        date(usage.since),
        " – ",
        usage.until ? date(usage.until) : t("team.now"),
        " · ",
        usage.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
      ] })
    ] }),
    usage && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UsageTotals, { usage }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UsageDaily, { usage }, period),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UsageTable, { title: t("team.byComputer"), description: t("team.computerHint"), emptyText: usage.computers === void 0 ? t("team.computersUnavailable") : void 0, rows: (usage.computers ?? []).map((r, i) => ({ ...r, key: `${r.id}:${i}`, name: r.name || t(r.id ? "team.unnamedComputer" : "team.unknownComputer") })) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UsageTable, { title: t("team.byModel"), rows: usage.sources.map((r, i) => ({ ...r, key: String(i), name: r.labels[locale] ?? r.name, model: r.kind === "model" })) })
    ] })
  ] });
}
function UsageTable({ title, description, rows, emptyText }) {
  const t = useT();
  const number = new Intl.NumberFormat(t.locale);
  const points = rows.reduce((n, row) => n + Number(row.points), 0), calls = rows.reduce((n, row) => n + row.calls, 0);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { padding: 0, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-table", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-table-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h2", { children: title }),
      description && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-subtle", children: description })
    ] }),
    rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-usage-empty", children: emptyText ?? t("team.noUsage") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-table-wrap", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("table", { "aria-label": title, children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("tr", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("th", { scope: "col", children: title }),
          [t("team.points"), t("team.calls"), t("team.input"), t("team.output")].map((label) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("th", { scope: "col", className: "twui-usage-number", children: label }, label))
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("tbody", { children: rows.map((row) => {
          const share = points > 0 ? Number(row.points) / points : calls > 0 ? row.calls / calls : 0;
          return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("td", { className: "twui-usage-name", children: [
              /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-usage-model", children: [
                row.model && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ProviderMark, { name: row.name }),
                /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: row.name })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-usage-track", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { style: { width: `${share * 100}%` } }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("td", { className: "twui-usage-number twui-usage-points", children: usagePoints(row.points, t.locale) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("td", { className: "twui-usage-number", children: number.format(row.calls) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("td", { className: "twui-usage-number", children: number.format(row.input ?? 0) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("td", { className: "twui-usage-number", children: number.format(row.output ?? 0) })
          ] }, row.key);
        }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-usage-note", children: t(points > 0 ? "team.sharePoints" : "team.shareCalls") })
    ] })
  ] }) });
}
function usagePoints(value, locale) {
  return Number(value) > 0 && Number(value) < 1 ? "<1" : formatPoints(value, locale);
}
function formatPoints(value, locale) {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(value).trim());
  if (!match) return String(value);
  const [, sign, whole, fraction = ""] = match;
  const rounded = Number(whole) + (fraction !== "" && fraction[0] >= "5" ? 1 : 0);
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(sign && rounded !== 0 ? -rounded : rounded);
}
function UsageTotals({ usage }) {
  const t = useT();
  const number = new Intl.NumberFormat(t.locale);
  const { totals } = usage;
  const cells = [
    { label: t("team.points"), value: usagePoints(totals.points, t.locale), note: t("team.pointsNote") },
    { label: t("team.calls"), value: number.format(totals.calls), note: t("team.callsNote") },
    { label: t("team.input"), value: number.format(totals.input), note: t("team.inputNote", { cached: number.format(totals.cacheRead) }) },
    { label: t("team.output"), value: number.format(totals.output), note: t("team.outputNote", { reasoning: number.format(totals.reasoning) }) }
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("dl", { className: "twui-card", style: { margin: 0, padding: 0, overflow: "hidden", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 1, background: "var(--twui-border)" }, children: cells.map((cell) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 2, padding: 16, background: "var(--twui-surface)" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("dt", { className: "twui-muted", children: cell.label }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("dd", { style: { margin: 0, fontSize: 22, fontWeight: 650, fontVariantNumeric: "tabular-nums" }, children: cell.value }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("dd", { className: "twui-subtle", style: { margin: 0 }, children: cell.note })
  ] }, cell.label)) });
}
function UsageDaily({ usage }) {
  const t = useT();
  const [active, setActive] = (0, import_react23.useState)(null);
  const { days } = usage;
  const [metric, setMetric] = (0, import_react23.useState)(null);
  const selected = metric ?? (Number(usage.totals.points) > 0 ? "points" : "calls");
  const values = days.map((day) => Number(day[selected]));
  const max = Math.max(0, ...values);
  const date = new Intl.DateTimeFormat(t.locale, { month: "short", day: "numeric" });
  const label = (day) => date.format(/* @__PURE__ */ new Date(`${day}T00:00:00`));
  const shown = active === null ? void 0 : days[active];
  const ticks = [.../* @__PURE__ */ new Set([0, Math.floor((days.length - 1) / 2), days.length - 1])].filter((i) => i >= 0);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { padding: 0, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-daily", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-usage-daily-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h2", { children: t("team.daily") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { role: "group", "aria-label": t("team.trendMetric"), className: "twui-usage-metrics", children: ["points", "calls"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("button", { type: "button", className: "twui-usage-metric", "aria-pressed": selected === m, onClick: () => {
        setMetric(m);
        setActive(null);
      }, children: t(m === "points" ? "team.points" : "team.calls") }, m)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-usage-readout", "aria-live": "polite", children: shown ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: t("team.pointsCount", { points: usagePoints(shown.points, t.locale) }) }),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("team.dayDetail", { day: label(shown.day), count: shown.calls }) })
    ] }) : t("team.trendHint") }),
    max === 0 ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-usage-empty", children: t(usage.sources.length === 0 ? "team.noUsage" : selected === "points" ? "team.zeroPoints" : "team.zeroCalls") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-usage-chart", onPointerLeave: () => setActive(null), children: days.map((day, i) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("button", { type: "button", className: "twui-usage-day", "aria-label": `${label(day.day)}: ${t("team.pointsCount", { points: usagePoints(day.points, t.locale) })}, ${t("team.callsCount", { count: day.calls })}`, onPointerEnter: () => setActive(i), onFocus: () => setActive(i), onBlur: () => setActive(null), onClick: () => setActive(i), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-usage-bar", style: { height: `${values[i] / max * 100}%`, opacity: active === i ? 1 : 0.75 } }) }, day.day)) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-usage-ticks", children: ticks.map((i) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: label(days[i].day) }, i)) })
    ] })
  ] }) });
}
function TeamChooser({ state, select }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Onboarding, { title: t("choose.title"), subtitle: t("choose.body"), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-onboarding-card twui-list", children: state.teams.map((x) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Item, { media: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamIcon, { team: x, size: 40 }), title: x.name, tags: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: x.role === "admin" ? "brand" : "neutral", children: role(t, x.role) }), actions: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { onClick: () => select(x.id), children: t("choose.pick") }) }, x.id)) }) });
}
function AccountSettings({ state, profile, error, retry, run, browse }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-page", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-account", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PageHeader, { title: t("account.title") }),
      error !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ErrorState, { title: t("account.readFailed"), action: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { onClick: retry, children: t("common.retry") }), children: describe(t, error) }) : !profile ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccountIdentitySkeleton, {}) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-identity twui-account-profile", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PersonAvatar, { id: profile.id, name: profile.name, email: profile.email, image: profile.image, size: 40 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-profile-copy", children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: profile.name || t("account.unnamed") }),
          profile.handle && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("p", { className: "twui-account-handle", children: [
            "@",
            profile.handle
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { children: profile.email || t("account.noEmail") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("a", { className: "twui-btn twui-account-profile-action", "data-variant": "ghost", href: `${state.server}/account`, target: "_blank", rel: "noopener noreferrer", children: [
          t("account.editOnWeb"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "external", size: 14 })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccountTeams, { state, browse, run }, `${state.server}:${state.authRevision}`),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccountSync, { state, run }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SignOutAction, { run })
  ] });
}
function SignOutAction({ run }) {
  const t = useT();
  const [confirm, setConfirm] = (0, import_react23.useState)(false);
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const [preview, setPreview] = (0, import_react23.useState)();
  (0, import_react23.useEffect)(() => {
    if (!confirm) return;
    let live = true;
    setPreview(void 0);
    api.signOutPreview().then((next) => {
      if (live) setPreview(next);
    }, () => {
      if (live) setPreview(null);
    });
    return () => {
      live = false;
    };
  }, [confirm]);
  const signOut = async () => {
    setBusy(true);
    await run(() => api.logout(), t("account.signedOut"));
    setBusy(false);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack twui-sign-out", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-sign-out-actions", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "danger", icon: "logout", disabled: busy, "aria-expanded": confirm, onClick: () => setConfirm((open2) => !open2), children: t("account.signOut") }) }),
    confirm && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Confirm,
      {
        tone: "warning",
        title: t("account.signOutTitle"),
        description: t("account.signOutBody"),
        confirmLabel: t("account.signOutConfirm"),
        cancelLabel: t("common.cancel"),
        busy,
        onCancel: () => setConfirm(false),
        onConfirm: signOut,
        children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SignOutLists, { preview })
      }
    )
  ] });
}
function SignOutLists({ preview }) {
  const t = useT();
  const archives = preview?.archives;
  const row = (label, detail) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("li", { children: [
    label,
    detail && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: detail })
  ] }, label);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-sign-out-lists", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-sign-out-list", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h4", { children: t("signOut.removes") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("ul", { children: [
        row(t("signOut.token"), t("signOut.tokenDetail")),
        row(t("signOut.teams"), preview?.teams.length ? preview.teams.join(t("signOut.separator")) : void 0),
        row(t("signOut.knowledge"), preview ? t("signOut.documents", { count: preview.knowledgeDocuments }) : void 0),
        row(t("signOut.archives"), archives ? t("signOut.archivesDetail", { count: archives.removed, size: megabytes(archives.removedBytes) }) : preview !== void 0 ? t("signOut.archivesUnknown") : void 0),
        row(t("signOut.remote"), t("signOut.remoteDetail"))
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-sign-out-list", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h4", { children: t("signOut.keeps") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("ul", { children: [
        row(t("signOut.installed"), archives ? t("signOut.installedDetail", { count: archives.kept }) : t("signOut.installedWhy")),
        row(t("signOut.sessions"), t("signOut.sessionsDetail")),
        row(t("signOut.devices"), t("signOut.devicesDetail")),
        row(t("signOut.server"), t("signOut.serverDetail"))
      ] })
    ] })
  ] });
}
var megabytes = (bytes) => (bytes / 1048576).toFixed(1);
function SignIn({ state, run }) {
  const t = useT();
  const [opened, setOpened] = (0, import_react23.useState)(null);
  const [code2, setCode] = (0, import_react23.useState)("");
  const [busy, setBusy] = (0, import_react23.useState)(null);
  const [error, setError] = (0, import_react23.useState)();
  const [expired, setExpired] = (0, import_react23.useState)(false);
  const locked = (0, import_react23.useRef)(false);
  (0, import_react23.useEffect)(() => {
    if (!opened) return;
    const timer2 = setTimeout(() => setExpired(true), Math.max(0, opened.expiresAt - Date.now()));
    return () => clearTimeout(timer2);
  }, [opened]);
  const begin = async (manual = false) => {
    if (locked.current) return;
    locked.current = true;
    setBusy("begin");
    setError(void 0);
    try {
      await run(async () => {
        try {
          const { url, automatic } = await api.login(manual);
          setOpened({ automatic, url, expiresAt: Date.now() + 10 * 60 * 1e3 });
          setExpired(false);
          setCode("");
          open(url);
        } catch (failure2) {
          setError(failure2);
          throw failure2;
        }
      });
    } finally {
      locked.current = false;
      setBusy(null);
    }
  };
  const authorize = async () => {
    if (locked.current) return;
    locked.current = true;
    setError(void 0);
    setBusy("authorize");
    try {
      await run(async () => {
        try {
          await api.authorize(code2.trim());
        } catch (failure2) {
          setError(failure2);
          throw failure2;
        }
      }, t("signIn.done"));
    } finally {
      locked.current = false;
      setBusy(null);
    }
  };
  const restart = /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { busy: busy === "begin", onClick: () => void begin(), children: t("signIn.restart") });
  const pasteForm = (extra) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("form", { className: "twui-stack", style: { gap: 12 }, onSubmit: (e) => {
    e.preventDefault();
    if (code2.trim()) void authorize();
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Field, { label: t("signIn.paste"), htmlFor: "teamwork-code", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Input,
      {
        id: "teamwork-code",
        className: "twui-mono",
        value: code2,
        onChange: (e) => setCode(e.target.value),
        placeholder: "eyJhbGci…",
        autoComplete: "off",
        spellCheck: false,
        autoFocus: true
      }
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-onboarding-actions", children: [
      extra,
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { type: "submit", variant: "primary", busy: busy === "authorize", disabled: !code2.trim() || expired, children: t("signIn.finish") })
    ] })
  ] });
  const [heading, body] = expired ? [t("signIn.expiredTitle"), t("signIn.expiredBody")] : !opened ? [t("signIn.cardTitle"), t("signIn.cardBody")] : opened.automatic ? [t("signIn.waitingTitle"), t("signIn.waiting")] : [t("signIn.pasteTitle"), t("signIn.step2Paste")];
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Onboarding, { title: state.teams.length ? t("signIn.reconnect") : t("signIn.title"), brand: true, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("ul", { className: "twui-onboarding-points", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Point, { icon: "slidersHorizontal", title: t("signIn.resourcesTitle"), children: t("signIn.resourcesBody") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Point, { icon: "shapes", title: t("signIn.practicesTitle"), children: t("signIn.practicesBody") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Point, { icon: "library", title: t("signIn.assetsTitle"), children: t("signIn.assetsBody") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-onboarding-access", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-onboarding-card", "aria-labelledby": "teamwork-sign-in-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h2", { id: "teamwork-sign-in-title", className: "twui-onboarding-card-title", children: heading }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("p", { className: "twui-onboarding-card-body", role: opened && !expired ? "status" : void 0, children: [
          body,
          opened && !expired && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("a", { className: "twui-link", href: opened.url, target: "_blank", rel: "noopener noreferrer", children: t("signIn.openPage") })
          ] })
        ] }),
        error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "danger", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { role: "alert", children: describe(t, error) }) }),
        expired ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-onboarding-actions", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", busy: busy === "begin", onClick: () => void begin(), children: t("signIn.restart") }) }) : !opened ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-onboarding-actions", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", trailingIcon: "external", busy: busy === "begin", onClick: () => void begin(), children: t("signIn.start") }) }) : opened.automatic ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("button", { type: "button", className: "twui-link", style: { alignSelf: "flex-start" }, disabled: busy === "begin", onClick: () => void begin(true), children: t("signIn.otherComputer") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-onboarding-actions", children: [
            restart,
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", busy: true, disabled: true, children: t("signIn.waitingTitle") })
          ] })
        ] }) : pasteForm(restart)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ServerSetting, { state, run })
    ] })
  ] });
}
function Onboarding({ title, subtitle, brand = false, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-onboarding", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("header", { className: "twui-onboarding-hero", children: [
      brand && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(BrandMark, { size: 48 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h1", { className: "twui-onboarding-title", children: title }),
      subtitle && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-onboarding-subtitle", children: subtitle })
    ] }),
    children
  ] });
}
function Step({ state, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    "li",
    {
      style: { display: "flex", alignItems: "center", gap: 8, color: state === "todo" ? "var(--twui-fg-subtle)" : "var(--twui-fg)", fontWeight: state === "active" ? 500 : 400 },
      "aria-current": state === "active" ? "step" : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(StepMark, { state }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children })
      ]
    }
  );
}
function Point({ icon, title, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("li", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-onboarding-point-icon", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: icon, size: 16 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { children })
    ] })
  ] });
}
function ServerSetting({ state, run }) {
  const t = useT();
  const [editing, setEditing] = (0, import_react23.useState)(false);
  const [value, setValue] = (0, import_react23.useState)(state.server);
  const [error, setError] = (0, import_react23.useState)();
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const isDefault = state.server === state.defaultServer;
  const save = async (server2) => {
    setBusy(true);
    setError(void 0);
    try {
      await api.setServer(server2);
      setEditing(false);
      await run(async () => void 0, server2 === null ? t("server.wasReset") : t("server.changed"));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  if (!editing) {
    return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-card", style: { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { style: { color: "var(--twui-fg-subtle)" }, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "server", size: 16 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { style: { flex: 1, minWidth: 0, display: "grid" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", children: t("server.label") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-row", style: { gap: 6 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-mono", style: { overflowWrap: "anywhere" }, children: host(state.server) }),
          isDefault && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "accent", children: t("common.officialService") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: () => {
        setValue(state.server);
        setEditing(true);
      }, children: t("server.change") })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    "form",
    {
      className: "twui-card",
      style: { display: "grid", gap: 12, padding: "12px 14px" },
      onSubmit: (e) => {
        e.preventDefault();
        void save(value);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Field, { label: t("server.field"), htmlFor: "teamwork-server", error: error === void 0 ? void 0 : describe(t, error), hint: t("server.hint"), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Input,
          {
            id: "teamwork-server",
            className: "twui-mono",
            value,
            onChange: (e) => setValue(e.target.value),
            "aria-invalid": error !== void 0 ? true : void 0,
            autoComplete: "off",
            spellCheck: false,
            autoFocus: true
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { type: "submit", variant: "primary", size: "sm", busy, disabled: !value.trim() || value.trim() === state.server, children: state.authenticated ? t("server.saveSignOut") : t("server.save") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "ghost", size: "sm", disabled: busy, onClick: () => {
            setEditing(false);
            setError(void 0);
          }, children: t("common.cancel") }),
          !isDefault && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("button", { type: "button", className: "twui-link", style: { marginLeft: "auto", fontSize: 12 }, disabled: busy, onClick: () => void save(null), children: t("server.reset", { host: host(state.defaultServer) }) })
        ] })
      ]
    }
  );
}
var budgetLabel = (t, budget) => budget.exhausted ? t("budget.exhausted") : budget.state === "unconfirmed" ? t("budget.unconfirmed") : budget.state === "known" && budget.remaining !== null ? t("budget.remaining", { points: formatPoints(budget.remaining, t.locale) }) : budget.tokenLimited ? t("budget.tokenLimited") : t("budget.unlimited");
function Budget({ budget, spent }) {
  const t = useT();
  const used = Number(spent), remaining = Number(budget.remaining);
  const total = used + remaining;
  const percent = budget.exhausted ? 100 : total > 0 && Number.isFinite(total) ? Math.min(100, Math.max(0, used / total * 100)) : 0;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-budget-body", title: t("budget.hint"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-footer-service", role: "status", children: [
      budget.exhausted && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "alert", size: 14 }),
      budgetLabel(t, budget)
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      "span",
      {
        className: "twui-budget-track",
        role: "progressbar",
        "aria-label": t("team.budgetTitle"),
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": Math.round(percent),
        children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { style: { width: `${percent}%` } })
      }
    )
  ] });
}
function presetState(t, preset, state) {
  const missing = missingTools(preset);
  const list = (names) => names.join(t("list.separator"));
  const blocked = missing.length && state.session ? t("preset.toolsMissing", { tools: list(missing.map((x) => x.name)) }) : void 0;
  return { missing, blocked };
}
function startSession(dsh, preset, state, prompt) {
  const workspace = workspaceAt(dsh, state.teams.find((team2) => team2.id === preset.teamId)?.workspace);
  const agentPreset = `team:${preset.teamId}:${preset.id}`;
  dsh.uiWorkspace.startSession(workspace?.workspaceId, prompt === void 0 ? { agentPreset } : { agentPreset, prompt, whenDraftExists: "replace" });
}
function useAgentEntry(dsh, state, team2, t) {
  const listed = (0, import_react23.useSyncExternalStore)(dsh.sessions.list.subscribe, () => JSON.stringify(Object.values(dsh.sessions.list.getSnapshot().byId).map((x) => [x.id, x.title || x.displayTitle || x.id])));
  const sessions = (0, import_react23.useMemo)(() => new Map(JSON.parse(listed)), [listed]);
  const presets = state?.presets.filter((p) => p.teamId === team2) ?? [];
  const preset = presets.find((p) => p.assistant) ?? presets[0];
  const ready2 = !!state && !!preset && !presetState(t, preset, state).blocked;
  return (0, import_react23.useMemo)(() => ({
    start: ready2 ? (prompt) => startSession(dsh, preset, state, prompt) : void 0,
    startDraft: state && team2 ? (prompt) => {
      const entry = state.teams.find((entry2) => entry2.id === team2);
      const workspace = workspaceAt(dsh, entry?.workspace);
      dsh.uiWorkspace.startSession(workspace?.workspaceId, {
        ...ready2 ? { agentPreset: `team:${team2}:${preset.id}` } : {},
        prompt: `${t("loopPage.handoff.team", { name: entry?.name ?? team2, id: team2 })}

${prompt}`,
        whenDraftExists: "replace"
      });
    } : void 0,
    session(id) {
      const title = id ? sessions.get(id) : void 0;
      return title === void 0 ? void 0 : { title, open: () => dsh.uiWorkspace.openSession(id) };
    }
  }), [dsh, preset, state, team2, ready2, sessions, t]);
}
function HomeModels({ state, team: team2, dsh, run }) {
  const t = useT();
  const models = state.models.filter((model) => model.teamId === team2);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-stack", "aria-labelledby": "teamwork-home-models", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-home-models", title: t("home.models") }),
    !models.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-muted", children: t("home.modelsEmpty") }),
    !!models.length && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("ul", { className: "twui-home-table", children: models.map((model) => {
      const problem = model.modelOffline ? t("model.offline", { name: model.name }) : model.contextWindowMissing ? t("model.noContextWindow", { name: model.name }) : void 0;
      const capabilities = [t("home.modelText"), model.vision && t("home.modelVision"), model.reasoningEfforts?.length && t("home.modelReasoning")].filter(Boolean).join(" · ");
      return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        EntityRow,
        {
          media: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ProviderMark, { name: model.name, hints: [model.model, model.name, model.teamName] }),
          title: model.name,
          meta: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("code", { children: model.model }),
            " · ",
            t("home.modelContext", { count: homeModelTokens(model.contextWindow) }),
            " · ",
            capabilities
          ] }),
          trailing: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-home-model-start", children: [
            t("preset.newSession"),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: "arrowRight", size: 14 })
          ] }),
          tooltip: problem,
          disabled: !!problem,
          onActivate: () => {
            if (!problem) void run(() => startModelSession(t, dsh, model, state));
          }
        }
      ) }, model.id);
    }) })
  ] });
}
function homeModelTokens(value) {
  if (!value) return "—";
  if (value >= 999500) return `${Number((value / 1e6).toFixed(1))}M`;
  return value >= 1e3 ? `${Math.round(value / 1e3)}K` : String(value);
}
async function startModelSession(t, dsh, model, state) {
  const workspaces = dsh.workspaces.list.getSnapshot().items, current = dsh.currentSession?.();
  const workspace = workspaceAt(dsh, state.teams.find((team2) => team2.id === model.teamId)?.workspace) ?? workspaces.find((item) => current !== void 0 && item.sessionIds?.includes(current)) ?? workspaces[0];
  if (!workspace) throw new Error(t("model.noWorkspace"));
  const sessionId = await dsh.uiWorkspace.connectWorkspace(workspace.workspaceId);
  await api.use(sessionId, model.id);
  dsh.uiWorkspace.openSession(sessionId);
}
function LocalTable({ label, children }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Table, { label, columns: [t("local.column.name"), t("local.column.detail"), t("local.column.status")], children });
}
var ownIcon = (icon, mark) => icon ? { media: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("img", { src: icon, alt: "" }) } : { icon: mark };
function useCatalog(team2, synced2, run) {
  const [items, setItems] = (0, import_react23.useState)();
  const [epoch, setEpoch] = (0, import_react23.useState)(0);
  const order = (0, import_react23.useRef)({ team: team2, ids: [] });
  const rereads = (0, import_react23.useRef)(0);
  (0, import_react23.useEffect)(() => {
    let active = true;
    let later2;
    api.catalog(team2).then((next) => {
      if (!active) return;
      if (order.current.team !== team2) order.current = { team: team2, ids: [] };
      const ids = order.current.ids;
      for (const item of next) if (!ids.includes(item.id)) ids.push(item.id);
      setItems([...next].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));
      if (next.some((item) => item.running !== void 0) && rereads.current++ < 3) later2 = setTimeout(() => setEpoch((e) => e + 1), 3e3);
    }, () => {
      if (active) setItems(null);
    });
    return () => {
      active = false;
      clearTimeout(later2);
    };
  }, [team2, synced2, epoch]);
  const act = (action, done) => run(action, done).finally(() => setEpoch((e) => e + 1));
  return [items, act, epoch];
}
var versionOf = (t, item) => item.running === void 0 ? `v${item.version}` : t("more.updating", { from: item.running, to: item.installed?.mode === "pinned" ? item.installed.version : item.version });
var found = (query, ...texts) => texts.join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase());
function teamEntries(catalog, kind, synced2) {
  const listed = (catalog ?? []).filter((item) => item.kind === kind);
  return [...listed, ...synced2.filter((s) => !listed.some((item) => item.id === s.id)).map((s) => ({ author: "", users: 0, recommended: 0, withdrawn: false, mine: false, installed: { mode: "latest" }, ...s, kind }))];
}
var cardTile = (icon, mark) => icon ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-tile twui-tile-media", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("img", { src: icon, alt: "" }) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-tile", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: mark, size: 18 }) });
function TeamCard({ item, server: server2, media, subtitle, status, primary, menu, children }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("article", { className: "twui-team-card", children: [
    media,
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-team-card-body", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-team-card-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h4", { className: "twui-item-title", title: item.name, children: item.name }),
        item.recommended > 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "brand", children: t("more.recommended", { version: item.recommended }) }),
        item.mine && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "brand", children: t("catalog.byMe") }),
        item.withdrawn && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", children: t("catalog.withdrawn") })
      ] }),
      item.description && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-team-card-desc", title: item.description, children: item.description }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-team-card-meta", children: [
        status,
        subtitle !== item.description && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { title: subtitle, children: subtitle }),
        !item.mine && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-byline", children: [
          item.authorPerson && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PersonAvatar, { id: item.authorPerson.id, name: item.authorPerson.name, image: accountImage(item.authorPerson.image, server2), size: 14 }),
          item.author || t("more.team")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("more.users", { count: item.users }) }),
        item.installed?.mode === "pinned" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("more.pinned", { version: item.installed.version }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-team-card-actions", children: [
      primary,
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(ActionMenu, { label: t("catalog.more", { name: item.name }), items: menu })
    ] }),
    children
  ] });
}
function useSharedActions(item, team2, teamName, run) {
  const t = useT();
  const [withdrawing, setWithdrawing] = (0, import_react23.useState)(false);
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const behind = item.installed?.mode === "pinned" && item.installed.version < item.version && !item.withdrawn;
  const menu = [];
  if (item.installed?.mode === "latest" && !item.withdrawn) menu.push({
    label: t("more.pin", { version: item.version }),
    onSelect: () => void run(() => api.here(team2, item.id, { mode: "pinned", version: item.version }), t("more.pinnedHere", { version: item.version }))
  });
  if (item.mine && !item.withdrawn) menu.push({ label: t("catalog.withdraw"), danger: true, onSelect: () => setWithdrawing(true) });
  return {
    ...behind ? { follow: { label: t("more.follow"), onSelect: () => void run(() => api.here(team2, item.id, { mode: "latest" }), t("more.following")) } } : {},
    menu,
    dialog: withdrawing && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Confirm,
      {
        title: t("catalog.withdrawTitle", { name: item.name, team: teamName }),
        description: t("catalog.withdrawBody"),
        confirmLabel: t("catalog.withdraw"),
        cancelLabel: t("common.cancel"),
        confirmDanger: true,
        busy,
        onCancel: () => setWithdrawing(false),
        onConfirm: async () => {
          setBusy(true);
          await run(() => api.withdraw(team2, item.id), (result) => result.message);
          setBusy(false);
          setWithdrawing(false);
        }
      }
    )
  };
}
var actionButton = (action) => action && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: action.onSelect, children: action.label });
function hereActions(t, item, team2, run) {
  if (item.installed) return { menu: [{ label: t("catalog.uninstall"), danger: true, onSelect: () => void run(() => api.here(team2, item.id, null), t("here.removed")) }] };
  return { menu: [], primary: !item.withdrawn && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "plus", onClick: () => run(() => api.here(team2, item.id, { mode: "latest" }), t("more.installed")), children: t("more.install") }) };
}
function TeamGrid({ id, kind, catalog, cards, query, children }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-resource-list twui-resource-group", "aria-labelledby": id, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id, title: t(`catalog.${kind}.title`), children: t(`catalog.${kind}.hint`) }),
    catalog === null && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: t("more.failed") }),
    cards ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-team-grid", children }) : catalog !== null && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", children: t(query ? "empty.noMatch" : `catalog.${kind}.empty`) })
  ] });
}
function PresetsPage({ state, team: team2, teamName, dsh, query, run }) {
  const synced2 = state.presets.filter((p) => p.teamId === team2);
  const [catalog, act] = useCatalog(team2, synced2.map((p) => `${p.id}:${p.version}`).sort().join(","), run);
  if (catalog === void 0) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 3 });
  const assistant = (item) => Number(!!synced2.find((p) => p.id === item.id)?.assistant);
  const cards = teamEntries(catalog, "preset", synced2).filter((item) => found(query, item.name, item.description, item.author)).sort((a, b) => assistant(b) - assistant(a));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamGrid, { id: "teamwork-team-presets", kind: "presets", catalog, cards: cards.length, query, children: cards.map((item) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PresetCard, { item, preset: synced2.find((p) => p.id === item.id), state, dsh, team: team2, teamName, run: act }, item.id)) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalPresets, { team: team2, teamName, query, run: act, entries: (catalog ?? []).filter((item) => item.kind === "preset" && item.mine) })
  ] });
}
function PresetCard({ item, preset, state, dsh, team: team2, teamName, run }) {
  const t = useT();
  const [details, setDetails] = (0, import_react23.useState)(false);
  const blocked = preset && presetState(t, preset, state).blocked;
  const assistant = !!preset?.assistant;
  const shared = useSharedActions(item, team2, teamName, run);
  const here = hereActions(t, item, team2, run);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    TeamCard,
    {
      item: assistant ? { ...item, description: t("assistant.body") } : item,
      server: state.server,
      subtitle: versionOf(t, item),
      media: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-tile twui-tile-media", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PresetAvatar, { avatar: item.avatar ?? preset?.avatar, name: item.name }) }),
      status: item.installed && (blocked ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", dot: true, title: blocked, children: t("preset.notReady") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "success", dot: true, children: t("catalog.installed") })),
      primary: preset ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: assistant ? "primary" : void 0, size: "sm", icon: "plus", disabled: !!blocked, onClick: () => startSession(dsh, preset, state), children: t(assistant ? "assistant.ask" : "preset.newSession") }) : actionButton(shared.follow) || here.primary,
      menu: [
        ...preset ? [{ label: t("preset.details"), onSelect: () => setDetails(true) }] : [],
        ...assistant ? [] : [...preset && shared.follow ? [shared.follow] : [], ...shared.menu, ...here.menu]
      ],
      children: [
        !assistant && shared.dialog,
        details && preset && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Confirm, { title: preset.name, cancelLabel: t("common.close"), onCancel: () => setDetails(false), wide: true, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", children: [
          blocked && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: blocked }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DefinitionList, { items: [
            [t("preset.tools"), preset.tools.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-row", style: { gap: 6 }, children: preset.tools.map((x) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Badge, { tone: toolText[x.state][1], title: x.required ? t("preset.required") : t("preset.optional"), children: [
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-mono", children: x.name }),
              x.required ? "" : ` · ${t("preset.optional")}`,
              " · ",
              t(toolText[x.state][0])
            ] }, x.name)) }) : t("preset.noTools")],
            [t("preset.version"), t("preset.versionValue", { version: preset.version })]
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-subtle", children: t("preset.toolsNote") })
        ] }) })
      ]
    }
  );
}
function SkillsPage({ state, team: team2, teamName, query, run }) {
  const t = useT();
  const synced2 = state.skills.filter((s) => s.teamId === team2);
  const syncedKey = synced2.map((s) => `${s.id}:${s.version}`).sort().join(",");
  const [catalog, act, epoch] = useCatalog(team2, syncedKey, run);
  if (catalog === void 0) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 3 });
  const cards = teamEntries(catalog, "skill", synced2.map((s) => ({ id: s.id, name: s.name, description: s.description, version: s.version, skillName: s.skill, ...s.icon ? { icon: s.icon } : {} }))).filter((item) => found(query, item.name, item.description, item.author, item.skillName));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamGrid, { id: "teamwork-team-skills", kind: "skills", catalog, cards: cards.length, query, children: cards.map((item) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SkillCard, { item, server: state.server, team: team2, teamName, run: act }, item.id)) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalSkills, { team: team2, teamName, query, run: act, refresh: `${epoch}|${syncedKey}`, entries: (catalog ?? []).filter((item) => item.kind === "skill" && item.mine) })
  ] });
}
function SkillCard({ item, server: server2, team: team2, teamName, run }) {
  const t = useT();
  const shared = useSharedActions(item, team2, teamName, run);
  const here = hereActions(t, item, team2, run);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
    TeamCard,
    {
      item,
      server: server2,
      media: cardTile(item.icon, "skill"),
      subtitle: item.skillName ? `${item.skillName} · ${versionOf(t, item)}` : versionOf(t, item),
      status: item.installed && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "success", dot: true, children: t("catalog.installed") }),
      primary: actionButton(shared.follow) || here.primary,
      menu: [...shared.menu, ...here.menu],
      children: shared.dialog
    }
  );
}
var waitingConnector = (item) => item.access === "reconnect" || item.access === "held_out";
function ConnectorsPage({ team: team2, server: server2, query }) {
  const t = useT();
  const [list, reload] = useRead(() => api.localMcp(), [team2, server2]);
  if (list === void 0) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 3 });
  const shown = (list?.servers ?? []).filter((item) => found(query, item.title ?? item.name, item.name, item.url, item.command));
  const connectors = shown.filter((item) => item.team === team2), own = shown.filter((item) => !item.team);
  const page = `${server2}/teams/${encodeURIComponent(team2)}/connectors`;
  const manage = list?.connectors ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("a", { className: "twui-btn", "data-variant": "ghost", "data-size": "sm", href: page, target: "_blank", rel: "noopener noreferrer", children: t("connectors.manage") }) : void 0;
  const waiting = connectors.filter(waitingConnector).length;
  const status = (item) => item.access === "connected" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: mcpLocalTone[item.state], dot: true, children: t(item.state === "connected" || item.state === "closed" ? "connectors.state.ready" : `mcpLocal.state.${item.state}`) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: waitingConnector(item) ? "warning" : "neutral", children: t(`connectors.state.${item.access ?? "connect"}`) });
  const action = (item) => item.access && item.access !== "connected" && item.id ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("a", { className: "twui-btn", "data-variant": item.access === "connect" ? "secondary" : "primary", "data-size": "sm", style: { textDecoration: "none" }, href: `${page}?connector=${encodeURIComponent(item.id)}`, target: "_blank", rel: "noopener noreferrer", children: t(item.access === "held_out" ? "connectors.rename" : item.access === "reconnect" ? "connectors.reconnect" : "connectors.connect") }) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    list === null && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Notice, { tone: "warning", children: [
      t("mcpLocal.failed"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", onClick: reload, children: t("common.retry") })
    ] }),
    waiting > 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: t("connectors.waiting", { count: waiting }) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-resource-list twui-resource-group", "aria-labelledby": "teamwork-team-connectors", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-team-connectors", title: t("connectors.title"), action: manage, children: t(list?.connectors ? "connectors.hint" : "connectors.unserved") }),
      list?.connectors && (!connectors.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", children: t(query ? "empty.noMatch" : "connectors.empty") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Table, { label: t("connectors.title"), columns: [t("local.column.name"), t("connectors.column.owner"), t("local.column.status")], children: connectors.map((item) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        TableRow,
        {
          icon: "mcp",
          title: item.title ?? item.name,
          media: item.icon && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("img", { className: "twui-plated", src: item.icon, alt: "" }),
          detail: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t(item.owner === "me" ? "connectors.mine" : "connectors.team") }),
          status: status(item),
          actions: action(item)
        },
        item.id ?? item.name
      )) }))
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-resource-list twui-resource-group", "aria-labelledby": "teamwork-local-mcp", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-local-mcp", title: t("mcpLocal.title"), children: t("mcpLocal.hint") }),
      !own.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", children: t(query ? "empty.noMatch" : "mcpLocal.empty") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalTable, { label: t("mcpLocal.title"), children: own.map((local) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        TableRow,
        {
          icon: "mcp",
          title: local.name,
          detail: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { title: local.transport === "stdio" ? local.command : local.url, children: local.transport === "stdio" ? local.command : local.url }),
          status: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: mcpLocalTone[local.state], dot: true, children: t(`mcpLocal.state.${local.state}`) })
        },
        local.name
      )) })
    ] })
  ] });
}
var mcpLocalTone = {
  connected: "success",
  connecting: "neutral",
  disabled: "neutral",
  failed: "danger",
  closed: "neutral"
};
function localStanding(t, entry) {
  return {
    badge: entry ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: entry.withdrawn ? "warning" : "success", children: t(entry.withdrawn ? "catalog.withdrawn" : "catalog.shared", { version: entry.version }) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { children: t("catalog.unshared") }),
    action: t(!entry ? "catalog.upload" : entry.withdrawn ? "catalog.reshare" : "catalog.update")
  };
}
function PluginsPage({ team: team2, teamName, server: server2, plugins, query, run }) {
  const t = useT();
  const [locals, setLocals] = (0, import_react23.useState)();
  const synced2 = plugins.map((p) => `${p.id}:${p.state}:${p.localVersion ?? ""}`).sort().join(",");
  const [catalog, act, epoch] = useCatalog(team2, synced2, run);
  (0, import_react23.useEffect)(() => {
    let active = true;
    api.localPlugins().then((next) => {
      if (active) setLocals(next);
    }, () => {
      if (active) setLocals(null);
    });
    return () => {
      active = false;
    };
  }, [synced2, epoch]);
  if (catalog === void 0 || locals === void 0) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 3 });
  const cards = teamEntries(catalog, "plugin", []).filter((item) => found(query, item.name, item.description, item.author, item.package));
  const rows = (locals ?? []).filter((local) => found(query, local.title, local.description, local.name));
  const entryOf = (name) => {
    const entries = (catalog ?? []).filter((item) => item.package === name);
    return entries.find((item) => item.mine) ?? entries[0];
  };
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TeamGrid, { id: "teamwork-team-plugins", kind: "plugins", catalog, cards: cards.length, query, children: cards.map((item) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PluginCard, { item, local: locals?.find((l) => l.name === item.package), team: team2, teamName, server: server2, run: act }, item.id)) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-resource-list twui-resource-group", "aria-labelledby": "teamwork-local-plugins", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-local-plugins", title: t("plugins.local.title"), children: t("plugins.local.hint") }),
      locals === null ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: t("local.failed") }) : !rows.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", children: t(query ? "empty.noMatch" : "plugins.local.empty") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalTable, { label: t("plugins.local.title"), children: rows.map((local) => {
        const item = entryOf(local.name);
        return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          LocalPluginRow,
          {
            local,
            item,
            state: item && plugins.find((p) => p.id === item.id),
            team: team2,
            teamName,
            run: act
          },
          local.name
        );
      }) })
    ] })
  ] });
}
function UninstallPlugin({ name, version, item, team: team2, run, onDone }) {
  const t = useT();
  const [busy, setBusy] = (0, import_react23.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
    Confirm,
    {
      title: t("plugins.uninstallTitle", { spec: `${name}@${version}` }),
      description: t("plugins.uninstallBody"),
      confirmLabel: t("catalog.uninstall"),
      cancelLabel: t("common.cancel"),
      confirmDanger: true,
      busy,
      onCancel: onDone,
      onConfirm: async () => {
        setBusy(true);
        await run(() => api.uninstallPlugin(item ? team2 : null, item?.id ?? null, name), (result) => result.message);
        setBusy(false);
        onDone();
      }
    }
  );
}
function PluginCard({ item, local, team: team2, teamName, server: server2, run }) {
  const t = useT();
  const [step, setStep] = (0, import_react23.useState)(null);
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const name = item.package ?? "";
  const replaceable = !!local && !!item.packageVersion && local.version !== item.packageVersion && !item.withdrawn && !item.mine;
  const spec = `${name}@${item.packageVersion ?? ""}`;
  const shared = useSharedActions(item, team2, teamName, run);
  const confirm = async (action) => {
    setBusy(true);
    await run(action, (result) => result.message.split("\n")[0]);
    setBusy(false);
    setStep(null);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    TeamCard,
    {
      item,
      server: server2,
      media: cardTile(item.icon, "plugin"),
      subtitle: spec,
      status: local ? item.packageVersion && local.version !== item.packageVersion ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", dot: true, children: t("plugins.localVersion", { version: local.version }) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "success", dot: true, children: t("catalog.installed") }) : item.installed && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", dot: true, children: t("plugins.added") }),
      primary: !local && !item.withdrawn ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "plus", onClick: () => setStep("install"), children: t("more.install") }) : replaceable ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", onClick: () => setStep("replace"), children: t("plugins.replace") }) : actionButton(shared.follow),
      menu: [
        ...(!local || replaceable) && shared.follow ? [shared.follow] : [],
        ...shared.menu,
        ...local || item.installed ? [{ label: t("catalog.uninstall"), danger: true, onSelect: () => setStep("uninstall") }] : []
      ],
      children: [
        shared.dialog,
        step === "install" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Confirm,
          {
            title: t("plugin.confirmTitle", { spec }),
            description: t("plugin.confirmBody"),
            confirmLabel: t("plugin.confirm"),
            cancelLabel: t("common.cancel"),
            busy,
            onCancel: () => setStep(null),
            onConfirm: () => confirm(async () => {
              if (!item.installed) await api.here(team2, item.id, { mode: "latest" });
              return api.install(item.id, item.packageVersion ?? "");
            })
          }
        ),
        step === "replace" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Confirm,
          {
            title: t("plugins.replaceTitle", { team: item.packageVersion ?? "", local: local?.version ?? "" }),
            description: t("plugins.replaceBody", { spec: `${name}@${local?.version ?? ""}` }),
            confirmLabel: t("plugins.replace"),
            cancelLabel: t("common.cancel"),
            confirmDanger: true,
            busy,
            onCancel: () => setStep(null),
            onConfirm: () => confirm(async () => {
              if (!item.installed) await api.here(team2, item.id, { mode: "latest" });
              return api.replacePlugin(item.id, item.packageVersion ?? "");
            })
          }
        ),
        step === "uninstall" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UninstallPlugin, { name, version: local?.version ?? item.packageVersion ?? "", item, team: team2, run, onDone: () => setStep(null) })
      ]
    }
  );
}
function LocalPluginRow({ local, item, state, team: team2, teamName, run }) {
  const t = useT();
  const [step, setStep] = (0, import_react23.useState)(null);
  const [toggling, setToggling] = (0, import_react23.useState)(false);
  const shareable = !local.fromTeamwork && (!item || item.mine);
  const newer = !!item && local.version.localeCompare(item.packageVersion ?? "", void 0, { numeric: true }) > 0;
  const offer = !shareable ? null : !item ? "catalog.upload" : item.withdrawn ? "catalog.reshare" : newer ? "catalog.update" : null;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    TableRow,
    {
      ...ownIcon(local.icon, "plugin"),
      title: local.title,
      description: local.description || void 0,
      detail: `${local.name}@${local.version}`,
      status: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        item?.mine ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: item.withdrawn ? "warning" : "success", children: t(item.withdrawn ? "catalog.withdrawn" : "catalog.shared", { version: item.version }) }) : item ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { children: t("plugins.inTeam") }) : local.fromTeamwork ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { children: t("local.fromTeamwork") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { children: t("catalog.unshared") }),
        state?.state === "failed" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: pluginText.failed[1], children: t(pluginText.failed[0]) }),
        offer && !local.shareable && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", children: t("local.unavailable") })
      ] }),
      actions: !step && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        offer && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "plus", disabled: !local.shareable, onClick: () => setStep("share"), children: t(offer) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => setStep("uninstall"), children: t("catalog.uninstall") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Switch,
          {
            checked: local.enabled,
            label: t("plugins.enabled", { name: local.title }),
            disabled: toggling,
            onChange: (enabled) => {
              setToggling(true);
              void run(() => api.setPluginEnabled(local.name, enabled), (result) => result.message).finally(() => setToggling(false));
            }
          }
        )
      ] }),
      children: [
        step === "uninstall" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(UninstallPlugin, { name: local.name, version: local.version, item, team: team2, run, onDone: () => setStep(null) }),
        step === "share" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SharePlugin, { local, target: item?.id, team: team2, teamName, run, onDone: () => setStep(null) })
      ]
    }
  );
}
function LocalPresets({ team: team2, teamName, query, run, entries }) {
  const t = useT();
  const [items, setItems] = (0, import_react23.useState)();
  (0, import_react23.useEffect)(() => {
    let active = true;
    api.localPresets().then((next) => {
      if (active) setItems(next);
    }, () => {
      if (active) setItems(null);
    });
    return () => {
      active = false;
    };
  }, []);
  if (items === void 0) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 2 });
  if (items === null) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: t("localPreset.failed") });
  const shown = items.filter((item) => `${item.name} ${item.id} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-resource-list twui-resource-group", "aria-labelledby": "teamwork-local-presets", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-local-presets", title: t("localPreset.title"), children: t("localPreset.hint") }),
    !shown.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", children: t(query ? "empty.noMatch" : "localPreset.empty") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalTable, { label: t("localPreset.title"), children: shown.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalPresetItem, { preset, entry: entries.find((item) => item.name === preset.name), team: team2, teamName, run }, preset.id)) })
  ] });
}
function LocalPresetItem({ preset, entry, team: team2, teamName, run }) {
  const t = useT();
  const standing = localStanding(t, entry);
  const [preview, setPreview] = (0, import_react23.useState)();
  const [target, setTarget] = (0, import_react23.useState)("");
  const [name, setName] = (0, import_react23.useState)("");
  const [description, setDescription] = (0, import_react23.useState)("");
  const [busy, setBusy] = (0, import_react23.useState)(false);
  (0, import_react23.useEffect)(() => {
    if (!preview) return;
    const id = preview.previewId;
    return () => {
      void api.discardPresetShare(id).catch(() => {
      });
    };
  }, [preview?.previewId]);
  const chooseTarget = (id) => {
    const next = preview?.targets.find((item) => item.id === id);
    setTarget(id);
    setName(next?.name ?? preview?.config.name ?? preset.name);
    setDescription(next?.description ?? String(preview?.config.data.description ?? preset.description));
  };
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    TableRow,
    {
      media: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PresetAvatar, { name: preset.name }),
      title: preset.name,
      description: preset.description || void 0,
      detail: preset.id,
      status: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        standing.badge,
        !preset.shareable && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", children: t("localPreset.unavailable") })
      ] }),
      actions: !preview && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_jsx_runtime24.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "plus", busy, disabled: !preset.shareable, onClick: () => {
        setBusy(true);
        void run(async () => {
          const next = await api.preparePresetShare(team2, preset.id);
          setPreview(next);
          setTarget(next.targetId);
          setName(next.config.name);
          setDescription(String(next.config.data.description ?? ""));
        }).finally(() => setBusy(false));
      }, children: standing.action }) }),
      children: [
        preset.problem && !preview && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: preset.problem }),
        preview && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_jsx_runtime24.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Confirm,
          {
            title: t("presetShare.previewTitle", { name: preview.config.name, team: teamName }),
            description: t("presetShare.previewBody"),
            confirmLabel: t("share.confirm"),
            cancelLabel: t("common.cancel"),
            busy,
            onCancel: () => setPreview(void 0),
            onConfirm: () => {
              setBusy(true);
              void run(async () => {
                const selected = preview.targets.find((item) => item.id === target);
                const result = await api.sharePreset({
                  previewId: preview.previewId,
                  teamId: team2,
                  name: name.trim(),
                  description,
                  ...selected ? { configId: selected.id, baseVersion: selected.version } : { baseVersion: 0 }
                });
                setPreview(void 0);
                return result;
              }, (result) => t(!result.synced ? "share.publishedNotSynced" : target ? "share.updatedSynced" : "share.publishedSynced", { version: result.configVersion })).finally(() => setBusy(false));
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", children: [
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DefinitionList, { items: [
                [t("share.target"), /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Select, { label: t("share.target"), value: target, onChange: chooseTarget, options: [
                  { value: "", label: t("share.new") },
                  ...preview.targets.map((item) => ({ value: item.id, label: `${item.name} · v${item.version}` }))
                ] }, "target")],
                [t("share.name"), /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Input, { "aria-label": t("share.name"), value: name, maxLength: 120, disabled: !!target, onChange: (event) => setName(event.target.value) }, "name")],
                [t("share.description"), /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Input, { "aria-label": t("share.description"), value: description, maxLength: 1e3, onChange: (event) => setDescription(event.target.value) }, "description")]
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Disclosure, { title: t("presetShare.prompt"), defaultOpen: true, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("pre", { className: "twui-mono twui-subtle", style: { margin: 0, maxHeight: 180, overflow: "auto", whiteSpace: "pre-wrap" }, children: String(preview.config.data.systemPrompt ?? "") }) })
            ] })
          }
        ) })
      ]
    }
  );
}
function LocalSkills({ team: team2, teamName, query, run, entries, refresh }) {
  const t = useT();
  const [items, setItems] = (0, import_react23.useState)();
  (0, import_react23.useEffect)(() => {
    let active = true;
    api.localSkills().then((next) => {
      if (active) setItems(next);
    }, () => {
      if (active) setItems(null);
    });
    return () => {
      active = false;
    };
  }, [refresh]);
  if (items === void 0) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 2 });
  if (items === null) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: t("skillShare.failed") });
  const shown = items.filter((item) => `${item.name} ${item.id} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-resource-list twui-resource-group", "aria-labelledby": "teamwork-local-skills", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(SectionTitle, { id: "teamwork-local-skills", title: t("skillShare.title"), children: t("skillShare.hint") }),
    !shown.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-status-line", children: t(query ? "empty.noMatch" : "skillShare.empty") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalTable, { label: t("skillShare.title"), children: shown.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(LocalSkillItem, { skill, entry: skill.team ? void 0 : entries.find((item) => item.skillName === skill.name), team: team2, teamName, run }, skill.id)) })
  ] });
}
function LocalSkillItem({ skill, entry, team: team2, teamName, run }) {
  const t = useT();
  const standing = localStanding(t, entry);
  const [preview, setPreview] = (0, import_react23.useState)();
  const [busy, setBusy] = (0, import_react23.useState)(false);
  (0, import_react23.useEffect)(() => {
    if (!preview) return;
    const id = preview.previewId;
    return () => {
      void api.discardSkillShare(id).catch(() => {
      });
    };
  }, [preview?.previewId]);
  const target = preview?.targets.find((item) => item.id === preview.targetId);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    TableRow,
    {
      icon: "skill",
      title: skill.name,
      description: skill.description || void 0,
      detail: skill.team ? void 0 : skill.id,
      status: skill.team ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "brand", children: t("catalog.fromTeam") }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        standing.badge,
        !skill.shareable && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", children: t("skillShare.unavailable") })
      ] }),
      actions: !preview && !skill.team && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", icon: "plus", busy, disabled: !skill.shareable, onClick: () => {
        setBusy(true);
        void run(async () => {
          const next = await api.prepareSkillShare(team2, skill.id);
          setPreview(next);
        }).finally(() => setBusy(false));
      }, children: standing.action }),
      children: [
        skill.problem && !preview && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Notice, { tone: "warning", children: skill.problem }),
        preview && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Confirm,
          {
            title: target ? t("share.updateTitle", { name: target.name, version: target.version + 1, team: teamName }) : t("skillShare.previewTitle", { name: preview.skillName, team: teamName }),
            description: t("skillShare.previewBody"),
            confirmLabel: t(target ? "catalog.update" : "share.confirm"),
            cancelLabel: t("common.cancel"),
            busy,
            onCancel: () => setPreview(void 0),
            onConfirm: () => {
              setBusy(true);
              void run(async () => {
                const result = await api.shareSkill({
                  previewId: preview.previewId,
                  teamId: team2,
                  name: target?.name ?? preview.skillName,
                  ...target ? { configId: target.id, baseVersion: target.version } : { baseVersion: 0 }
                });
                setPreview(void 0);
                return result;
              }, (result) => t(!result.synced ? "share.publishedNotSynced" : target ? "share.updatedSynced" : "share.publishedSynced", { version: result.configVersion })).finally(() => setBusy(false));
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", children: [
              preview.description && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-share-summary", title: preview.description, children: preview.description }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Disclosure, { title: t("skillShare.files", { count: preview.files.length }), children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("pre", { className: "twui-mono twui-subtle", style: { margin: 0, maxHeight: 180, overflow: "auto" }, children: preview.files.join("\n") }) })
            ] })
          }
        )
      ]
    }
  );
}
function SharePlugin({ local: plugin, target: chosen, team: team2, teamName, run, onDone }) {
  const t = useT();
  const [preview, setPreview] = (0, import_react23.useState)();
  const [target, setTarget] = (0, import_react23.useState)("");
  const [busy, setBusy] = (0, import_react23.useState)(false);
  (0, import_react23.useEffect)(() => {
    if (!preview) return;
    const id = preview.previewId;
    return () => {
      void api.discardShare(id).catch(() => {
      });
    };
  }, [preview?.previewId]);
  (0, import_react23.useEffect)(() => {
    let active = true;
    setBusy(true);
    void run(async () => {
      const next = await api.prepareShare(team2, plugin.name, plugin.version);
      if (!active) {
        void api.discardShare(next.previewId).catch(() => {
        });
        return;
      }
      const id = chosen && next.targets.some((item) => item.id === chosen) ? chosen : next.targetId;
      setPreview(next);
      setTarget(id);
    }).then((ok) => {
      if (active) {
        setBusy(false);
        if (!ok) onDone();
      }
    });
    return () => {
      active = false;
    };
  }, []);
  if (!preview) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RowsSkeleton, { count: 1 });
  const selected = preview.targets.find((item) => item.id === target);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
    Confirm,
    {
      title: selected ? t("share.updateTitle", { name: selected.name, version: selected.version + 1, team: teamName }) : t("share.previewTitle", { spec: `${preview.package}@${preview.version}`, team: teamName }),
      description: t("share.previewBody"),
      confirmLabel: t(selected ? "catalog.update" : "share.confirm"),
      cancelLabel: t("common.cancel"),
      busy,
      onCancel: () => {
        setPreview(void 0);
        onDone();
      },
      onConfirm: () => {
        setBusy(true);
        void run(async () => {
          const result = await api.sharePlugin({
            previewId: preview.previewId,
            teamId: team2,
            name: selected?.name ?? preview.name,
            description: selected?.description || preview.description,
            ...selected ? { configId: selected.id, baseVersion: selected.version } : { baseVersion: 0 }
          });
          setPreview(void 0);
          onDone();
          return result;
        }, (result) => t(!result.synced ? "share.publishedNotSynced" : target ? "share.updatedSynced" : "share.publishedSynced", { version: result.configVersion })).finally(() => setBusy(false));
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", children: [
        (selected?.description || preview.description) && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-share-summary", title: selected?.description || preview.description, children: selected?.description || preview.description }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Disclosure, { title: t("share.files", { count: preview.files.length, size: (preview.size / 1048576).toFixed(2) }), children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("p", { className: "twui-mono twui-subtle", style: { margin: "0 0 6px", overflowWrap: "anywhere" }, children: [
            "SHA-256 ",
            preview.sha256
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("pre", { className: "twui-mono twui-subtle", style: { margin: 0, maxHeight: 180, overflow: "auto", whiteSpace: "pre-wrap" }, children: preview.files.join("\n") })
        ] })
      ] })
    }
  );
}
function UsageSkeleton() {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", "aria-busy": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-loading-totals", children: [0, 1, 2, 3].map((i) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "55%", height: 12 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { style: { paddingTop: 12 }, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "70%", height: 28 }) })
    ] }, i)) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "25%", height: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-loading-chart", "aria-hidden": "true", children: [35, 60, 45, 80, 55, 95, 65, 80].map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "9%", height: h }, i)) })
    ] })
  ] });
}
function AccountIdentitySkeleton() {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-identity twui-account-profile", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 40, height: 40 }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-account-profile-copy", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 100, height: 18 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "65%", height: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "35%", height: 12 })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 120, height: 24 })
  ] });
}
function SettingsSkeleton({ section, onSection }) {
  const t = useT();
  const rows = (count) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-stack", style: { gap: 20 }, children: Array.from({ length: count }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-setting-skeleton-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 32, height: 32 }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 6 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "55%", height: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: "80%", height: 12 })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 60, height: 28 })
  ] }, index)) }) });
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-settings-loading", role: "status", "aria-label": t("settings.loading"), "aria-busy": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Tabs, { label: t("settings.sections"), value: section, onChange: onSection, items: [
      { id: "account", label: t("settings.account") },
      { id: "devices", label: t("settings.devices") },
      { id: "sidebar", label: t("sidebar.title") }
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-account-page", "aria-hidden": "true", children: section === "account" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("section", { className: "twui-account", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PageHeader, { title: t("account.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(AccountIdentitySkeleton, {})
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("nav.teams"), children: rows(2) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("syncCard.title"), children: rows(1) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-sign-out", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-sign-out-actions", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Skeleton, { width: 100, height: 34 }) }) })
    ] }) : section === "sidebar" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("sidebar.title"), children: rows(3) }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PageHeader, { title: t("phones.title"), description: t("phones.body") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("phones.paired"), children: rows(2) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("phones.security"), children: rows(1) })
    ] }) })
  ] });
}
var relayText = {
  off: ["relay.offTitle", "relay.offBody"],
  connecting: ["relay.connectingTitle", "relay.connectingBody"],
  refused: ["relay.refusedTitle", "relay.refusedBody"]
};
var deviceIcon = (device) => device.deviceKind === "web" ? "laptop" : "smartphone";
var deviceLine = (t, device, rest) => {
  const kind = device.deviceKind ? t(`devices.kind.${device.deviceKind}`) : void 0;
  return kind && kind !== device.deviceName ? `${kind} · ${rest}` : rest;
};
var shortTime = (t, iso) => new Date(iso).toLocaleString(t.locale, { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
function NativeWeb({ state, busy, perform }) {
  const t = useT();
  const [confirming, setConfirming] = (0, import_react23.useState)(false);
  const { enabled, blocked, active } = state;
  const set = (on) => void perform("native-web", async () => {
    await api.setNativeWeb(on);
    setConfirming(false);
  }, t(on ? "phones.webTurnedOn" : "phones.webTurnedOff"));
  const disconnect = () => void perform("native-web-disconnect", () => api.disconnectNativeWeb(), t("phones.webDisconnected"));
  const use = active.tunnels > 0 ? t("phones.webInUse", { count: active.tunnels }) : active.lastActivity ? t("phones.webLastUsed", { time: shortTime(t, active.lastActivity) }) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
    SettingRow,
    {
      title: t("phones.webTitle"),
      description: blocked ? t(blocked === "workspace" ? "phones.webBlockedWorkspace" : blocked === "pin" ? "phones.webBlockedPin" : "phones.webBlockedWeb") : enabled && use ? `${t("phones.webHint")} ${use}` : t("phones.webHint"),
      below: confirming && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        Confirm,
        {
          title: t("phones.webEnableTitle"),
          description: t("phones.webEnableBody"),
          confirmLabel: t("phones.webEnable"),
          cancelLabel: t("common.cancel"),
          busy: busy === "native-web",
          onConfirm: () => set(true),
          onCancel: () => setConfirming(false)
        }
      ),
      children: [
        enabled && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", disabled: !!busy, busy: busy === "native-web-disconnect", onClick: disconnect, children: t("phones.webDisconnect") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Switch,
          {
            checked: enabled,
            label: t("phones.webTitle"),
            disabled: !!busy || confirming || !enabled && !!blocked,
            onChange: (on) => {
              if (on) setConfirming(true);
              else set(false);
            }
          }
        )
      ]
    }
  );
}
function OwnerPin({ enabled, busy, perform }) {
  const t = useT();
  const [editing, setEditing] = (0, import_react23.useState)(false);
  const [turningOff, setTurningOff] = (0, import_react23.useState)(false);
  const [pin, setPin] = (0, import_react23.useState)("");
  const [again, setAgain] = (0, import_react23.useState)("");
  const digits = (value) => value.replace(/[^0-9]/g, "").slice(0, 4);
  const mismatch = again.length === 4 && pin !== again;
  const close = () => {
    setEditing(false);
    setPin("");
    setAgain("");
  };
  const save = () => void perform("pin", async () => {
    await api.setOwnerPin(pin);
    close();
  }, t(enabled ? "phones.pinChanged" : "phones.pinTurnedOn"));
  const off = () => void perform("pin", async () => {
    await api.setOwnerPin(null);
    setTurningOff(false);
  }, t("phones.pinTurnedOff"));
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
    SettingRow,
    {
      title: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        t("phones.pinTitle"),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: enabled ? "success" : "neutral", dot: true, children: t(enabled ? "phones.pinOn" : "phones.pinOff") })
      ] }),
      description: t("phones.pinHint"),
      below: (editing || turningOff) && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        editing && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("form", { className: "twui-row", style: { alignItems: "flex-end", flexWrap: "wrap" }, onSubmit: (event) => {
            event.preventDefault();
            if (pin.length === 4 && pin === again) save();
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Field, { label: t("phones.pin"), htmlFor: "teamwork-owner-pin", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
              Input,
              {
                id: "teamwork-owner-pin",
                className: "twui-mono",
                type: "password",
                inputMode: "numeric",
                maxLength: 4,
                autoComplete: "new-password",
                autoFocus: true,
                value: pin,
                disabled: !!busy,
                onChange: (event) => setPin(digits(event.target.value))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Field, { label: t("phones.pinConfirm"), htmlFor: "teamwork-owner-pin-again", error: mismatch ? t("phones.pinMismatch") : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
              Input,
              {
                id: "teamwork-owner-pin-again",
                className: "twui-mono",
                type: "password",
                inputMode: "numeric",
                maxLength: 4,
                autoComplete: "new-password",
                value: again,
                disabled: !!busy,
                onChange: (event) => setAgain(digits(event.target.value))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { type: "submit", variant: "primary", busy: busy === "pin", disabled: !!busy || pin.length !== 4 || pin !== again, children: t("phones.pinSave") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "ghost", disabled: !!busy, onClick: close, children: t("phones.pinCancel") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "twui-setting-desc", style: { marginTop: 8 }, children: t("phones.pinChangeNote") })
        ] }),
        turningOff && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
          Confirm,
          {
            tone: "warning",
            title: t("phones.pinDisableTitle"),
            description: t("phones.pinDisableBody"),
            confirmLabel: t("phones.pinDisable"),
            cancelLabel: t("phones.pinCancel"),
            busy: busy === "pin",
            onConfirm: off,
            onCancel: () => setTurningOff(false)
          }
        )
      ] }),
      children: !editing && !turningOff && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: enabled ? "secondary" : "primary", disabled: !!busy, onClick: () => setEditing(true), children: t(enabled ? "phones.pinChange" : "phones.pinEnable") }),
        enabled && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", disabled: !!busy, onClick: () => setTurningOff(true), children: t("phones.pinDisable") })
      ] })
    }
  );
}
function Phones({ state, run }) {
  const t = useT();
  const [offer, setOffer] = (0, import_react23.useState)();
  const [revoking, setRevoking] = (0, import_react23.useState)();
  const [busy, setBusy] = (0, import_react23.useState)();
  const [error, setError] = (0, import_react23.useState)();
  const [expired, setExpired] = (0, import_react23.useState)(false);
  const [justPaired, setJustPaired] = (0, import_react23.useState)();
  const locked = (0, import_react23.useRef)(false);
  const connected = state.relay === "connected";
  const pending = state.phones.filter((p) => p.status === "pending");
  const paired = state.phones.filter((p) => p.status === "confirmed");
  const seen = (0, import_react23.useRef)(new Set(pending.map((p) => p.id)));
  (0, import_react23.useEffect)(() => {
    if (pending.some((p) => !seen.current.has(p.id))) {
      setOffer(void 0);
      setExpired(false);
    }
    seen.current = new Set(pending.map((p) => p.id));
  }, [state.phones]);
  (0, import_react23.useEffect)(() => {
    if (!connected) {
      setOffer(void 0);
      setExpired(false);
    }
  }, [connected]);
  (0, import_react23.useEffect)(() => {
    if (!justPaired) return;
    const timer2 = setTimeout(() => setJustPaired(void 0), 3e3);
    return () => clearTimeout(timer2);
  }, [justPaired]);
  const perform = async (key, action, done2) => {
    if (locked.current) return false;
    locked.current = true;
    setBusy(key);
    setError(void 0);
    try {
      return await run(async () => {
        try {
          return await action();
        } catch (failure2) {
          setError(failure2);
          throw failure2;
        }
      }, done2);
    } finally {
      locked.current = false;
      setBusy(void 0);
    }
  };
  const pair = () => perform("pair", async () => {
    setOffer(await api.pairPhone());
    setExpired(false);
  });
  const accept = (phone) => perform(`accept:${phone.id}`, async () => {
    await api.decidePhone(phone.id, true);
    setJustPaired({ id: phone.id, name: phone.deviceName });
  }, t("phones.accepted", { device: phone.deviceName }));
  const done = justPaired && paired.some((p) => p.id === justPaired.id) ? justPaired.name : void 0;
  const pairing = !!offer || expired || pending.length > 0;
  const pairButton = /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", icon: "plus", busy: busy === "pair", disabled: !!busy || !connected, onClick: () => void pair(), children: t("phones.pair") });
  const relayBanner = state.relay !== "connected" && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Banner, { tone: state.relay === "connecting" ? "neutral" : "warning", title: t(relayText[state.relay][0]), children: t(relayText[state.relay][1]) });
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-detail-sections twui-settings-sections", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 16 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        PageHeader,
        {
          title: t("phones.title"),
          description: t("phones.body"),
          actions: (paired.length > 0 || pending.length > 0) && !offer && !expired ? pairButton : void 0
        }
      ),
      relayBanner,
      error !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Banner, { tone: "warning", title: t("phones.failed"), children: describe(t, error) }),
      offer && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 16 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PairSteps, { at: 1 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PairingCode, { offer, onCancel: () => setOffer(void 0), onExpire: () => {
          setOffer(void 0);
          setExpired(true);
        } })
      ] }) }),
      expired && !offer && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 16 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PairSteps, { at: 1 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row", style: { justifyContent: "space-between", flexWrap: "wrap", gap: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("phones.expiredTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row", style: { gap: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "ghost", disabled: !!busy, onClick: () => setExpired(false), children: t("phones.hide") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", busy: busy === "pair", disabled: !!busy || !connected, onClick: () => void pair(), children: t("phones.newCode") })
          ] })
        ] })
      ] }) }),
      pending.map((phone) => {
        const ready2 = !!phone.safetyCode && !!phone.phoneConfirmed;
        return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 14 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PairSteps, { at: 2 }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row", style: { alignItems: "center", flexWrap: "wrap", gap: "4px 10px" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-tile", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: deviceIcon(phone), size: 18 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { style: { fontWeight: 500 }, children: t("phones.requestTitle", { device: phone.deviceName }) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", children: deviceLine(t, phone, t("phones.requested", { time: shortTime(t, phone.createdAt) })) }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", dot: true, children: t("phones.waiting") })
          ] }),
          phone.safetyCode ? /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 4 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", children: t("phones.safetyLabel") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-mono", style: { fontSize: 26, fontWeight: 600, letterSpacing: "0.14em" }, children: phone.safetyCode }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-muted", children: t("phones.confirmOrder") })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-muted", children: t("phones.handshake") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-row", style: { justifyContent: "flex-end", alignItems: "center", flexWrap: "wrap", gap: 8 }, children: [
            phone.safetyCode && !phone.phoneConfirmed && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", style: { flex: "1 1 auto" }, children: t("phones.waitDevice") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "ghost", busy: busy === `reject:${phone.id}`, disabled: !!busy, onClick: () => void perform(`reject:${phone.id}`, () => api.decidePhone(phone.id, false), t("phones.rejected")), children: t("phones.reject") }),
            /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { variant: "primary", busy: busy === `accept:${phone.id}`, disabled: !!busy || !ready2 || !connected, onClick: () => void accept(phone), children: t("phones.accept") })
          ] })
        ] }) }, phone.id);
      }),
      done && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 12 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PairSteps, { at: 3 }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: t("phones.accepted", { device: done }) })
      ] }) }),
      paired.length === 0 && !pairing && connected && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-stack", style: { gap: 16 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h3", { className: "twui-section-title", children: t("phones.emptyTitle") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("ol", { style: { margin: 0, paddingLeft: 20, display: "grid", gap: 8 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("li", { children: t("phones.how1") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("li", { children: t("phones.how2") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("li", { children: t("phones.how3") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { children: pairButton })
      ] }) })
    ] }),
    paired.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DetailSection, { title: t("phones.paired"), count: paired.length, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-device-table-wrap", style: { opacity: connected ? 1 : 0.55 }, children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("table", { className: "twui-device-table", "aria-label": t("phones.paired"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("th", { scope: "col", children: t("phones.columnDevice") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("th", { scope: "col", children: t("phones.columnActivity") }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("th", { scope: "col", children: t("phones.columnActions") })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("tbody", { children: paired.map((phone) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("th", { scope: "row", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "twui-device-name", children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-muted", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Icon, { name: deviceIcon(phone), size: 16 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { children: phone.deviceName }),
          !phone.verified && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Badge, { tone: "warning", dot: true, children: t("phones.repair") })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("td", { className: "twui-device-activity", children: deviceLine(t, phone, phone.lastUsedAt ? t("phones.lastUsed", { time: shortTime(t, phone.lastUsedAt) }) : t("phones.pairedAt", { time: shortTime(t, phone.createdAt) })) }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "twui-device-actions", children: connected && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
          !phone.verified && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", disabled: !!busy || pairing, onClick: () => void pair(), children: t("phones.repairAction") }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", disabled: !!busy, onClick: () => setRevoking(phone), children: t("phones.unpair") })
        ] }) }) })
      ] }, phone.id)) })
    ] }) }) }),
    revoking && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
      Confirm,
      {
        tone: "warning",
        title: t("phones.unpairTitle", { device: revoking.deviceName }),
        description: t("phones.unpairBody"),
        confirmLabel: t("phones.unpair"),
        cancelLabel: t("common.cancel"),
        busy: !!busy,
        onCancel: () => setRevoking(void 0),
        onConfirm: async () => {
          if (await perform(`revoke:${revoking.id}`, () => api.revokePhone(revoking.id), t("phones.unpaired"))) setRevoking(void 0);
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(RemoteAccessSettings, { run, children: state.ownerPinEnabled !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("ul", { className: "twui-setting-rows", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(OwnerPin, { enabled: state.ownerPinEnabled, busy, perform }),
      state.nativeWeb && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(NativeWeb, { state: state.nativeWeb, busy, perform })
    ] }) }, `${state.server}:${state.authRevision}`)
  ] });
}
function PairSteps({ at }) {
  const t = useT();
  const labels = [t("phones.step1"), t("phones.step2"), t("phones.step3")];
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("ol", { "aria-label": t("phones.stepsLabel"), style: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: "8px 16px" }, children: labels.map((label, i) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Step, { state: i + 1 < at || at === 3 ? "done" : i + 1 === at ? "active" : "todo", children: label }, label)) });
}
function PairingCode({ offer, onCancel, onExpire }) {
  const t = useT();
  const [now, setNow] = (0, import_react23.useState)(Date.now());
  (0, import_react23.useEffect)(() => {
    const timer2 = setInterval(() => setNow(Date.now()), 1e3);
    return () => clearInterval(timer2);
  }, []);
  const left = Math.max(0, Math.round((Date.parse(offer.expiresAt) - now) / 1e3));
  (0, import_react23.useEffect)(() => {
    if (left === 0) onExpire();
  }, [left, onExpire]);
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { style: { display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(QrCode, { value: offer.link, size: 168, label: t("phones.qr") }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { style: { display: "grid", gap: 6, minWidth: 200, flex: "1 1 200px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h2", { className: "twui-onboarding-card-title", children: t("phones.scan") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", children: t("phones.manual") }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "twui-mono", style: { fontSize: 24, fontWeight: 600, letterSpacing: "0.16em" }, children: [
        offer.code.slice(0, 3),
        " ",
        offer.code.slice(3)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "twui-subtle", children: t("phones.expires", { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` }) }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { size: "sm", variant: "ghost", onClick: onCancel, children: t("phones.hide") }) })
    ] })
  ] });
}
function QrCode({ value, size: size2, label }) {
  const qr = qrcode_default(0, "M");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  let d = "";
  for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
  const extent = count + 8;
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("svg", { role: "img", "aria-label": label, width: size2, height: size2, viewBox: `0 0 ${extent} ${extent}`, shapeRendering: "crispEdges", style: { borderRadius: 8, flex: "none" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("rect", { width: extent, height: extent, fill: "#ffffff" }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("path", { d, fill: "#000000" })
  ] });
}

// src/web/PanelBoundary.tsx
var import_react24 = require("react");
var import_jsx_runtime25 = require("react/jsx-runtime");
var PanelBoundary = class extends import_react24.Component {
  constructor() {
    super(...arguments);
    __publicField(this, "state", { failure: null });
  }
  static getDerivedStateFromError(error) {
    return { failure: error instanceof TypeError ? "TypeError" : error instanceof ReferenceError ? "ReferenceError" : error instanceof RangeError ? "RangeError" : "Error" };
  }
  componentDidCatch(error) {
    console.error(`[Teamwork:${this.props.area}]`, error);
  }
  render() {
    if (!this.state.failure) return this.props.children;
    if (this.props.area === "sidebar") return /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("strong", { "aria-hidden": "true", children: "T" });
    const { area, zh } = this.props;
    const title = area === "workspace" ? zh ? "团队工作台" : "Teamwork workspace" : zh ? "Teamwork 设置" : "Teamwork settings";
    return /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("section", { role: "alert", style: { margin: "auto", padding: 24, maxWidth: 480, lineHeight: 1.6, overflow: "auto" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("strong", { style: { fontSize: 16 }, children: zh ? `${title}暂时无法显示` : `Could not display ${title}` }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("p", { children: zh ? "请重试。如果问题持续出现，请将下方错误信息和复现步骤反馈给管理员。" : "Try again. If this continues, send the error below and steps to reproduce it to your administrator." }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("code", { children: [
        "Teamwork / ",
        area,
        " / ",
        this.state.failure
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("button", { type: "button", style: { cursor: "pointer", padding: "6px 14px", borderRadius: 6, border: "1px solid currentColor", color: "inherit", background: "transparent" }, onClick: () => this.setState({ failure: null }), children: zh ? "重试" : "Try again" })
    ] });
  }
};

// src/web/index.tsx
var import_jsx_runtime26 = require("react/jsx-runtime");
var inject = ["slots", "sessions", "uiWorkspace", "workspaces", "locale", "layout"];
function apply(ctx) {
  ctx.on("command/executed", (sessionId, name, result) => {
    if (name !== "teamwork" && name !== "teamwork-cli" || !result.text || ctx.sessions.list.getSnapshot().byId[sessionId]?.blank === false) return;
    const scope = ctx.sessions.scope?.(sessionId);
    scope?.get("conversation")?.input.for(scope).notify(result.kind === "error" ? "error" : "info", result.text);
  });
  const trackSession = currentSessionTracker(ctx.sessions.list);
  trackSession();
  ctx.effect(() => ctx.sessions.list.subscribe(() => {
    trackSession();
  }));
  const host2 = {
    locale: ctx.locale,
    layout: ctx.layout,
    currentSession: trackSession,
    get sessions() {
      return ctx.sessions;
    },
    get uiWorkspace() {
      return ctx.uiWorkspace;
    },
    get workspaces() {
      return ctx.workspaces;
    }
  };
  const chinese = () => pickLocale(host2.locale?.getSnapshot().active) === "zh-CN";
  ctx.effect(() => {
    let active = true;
    const register = (state) => {
      if (!active) return;
      const preferences = state?.sidebar;
      const teams2 = state?.authenticated && preferences?.mode === "teams" ? state.teams : [];
      if (teams2.length) {
        teams2.forEach((team2, index) => {
          const id = `${PANEL_ID}:team:${encodeURIComponent(team2.id)}`;
          ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: id }, () => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PanelBoundary, { area: "workspace", zh: chinese(), children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(TeamworkPanel, { host: host2, initialTeamId: team2.id }) })));
          ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id, order: 60 + index / 1e3, label: team2.name }, (owner) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Dotted, { teamId: team2.id, children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(TeamIcon, { team: team2, size: owner?.size || 16 }) })));
        });
      } else {
        const t = words(pickLocale(ctx.locale?.getSnapshot().active));
        const label = preferences?.mode === "teams" ? "Teamwork" : preferences?.name === "custom" ? preferences.customName : preferences?.name === "full" ? t("sidebar.full") : "Teamwork";
        ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 60, label }, (owner) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Dotted, { children: preferences?.mode !== "teams" && preferences?.logo ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("img", { src: preferences.logo, alt: "", "aria-hidden": "true", width: owner?.size || 16, height: owner?.size || 16, style: { objectFit: "contain", display: "block" } }) : /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(SidebarBrandIcon, { size: owner?.size || 16 }) })));
      }
    };
    void api.state(void 0).then(register, () => register());
    return () => {
      active = false;
    };
  });
  ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: PANEL_ID }, () => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PanelBoundary, { area: "workspace", zh: chinese(), children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(TeamworkPanel, { host: host2 }) })));
  const openSettings = () => {
    const shell = ctx.slots.entries?.("sidebar.settings")?.[0];
    const openSection = shell?.store?.create?.()?.actions?.openSection;
    if (typeof openSection !== "function") return false;
    openSection(SETTINGS_ID);
    return true;
  };
  ctx.slots.inject("settings.section", () => {
    settingsWindow.declare(openSettings);
    return ctx.slots.register({ name: "settings.section", id: SETTINGS_ID, order: 80, label: "Teamwork" }, (owner) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PanelBoundary, { area: "settings", zh: chinese(), children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(TeamworkSettings, { host: host2, close: owner.close }) }));
  });
  ctx.slots.inject(
    "settings.section.icon",
    () => ctx.slots.register({ name: "settings.section.icon", id: SETTINGS_ID }, (owner) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(SidebarBrandIcon, { size: owner?.size || 16 }))
  );
}
var SETTINGS_ID = "teamwork";
function Dotted(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PanelBoundary, { area: "sidebar", children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(AttentionIcon, { ...props }) });
}
function AttentionIcon({ teamId, children }) {
  const attention = useAttention();
  const on = teamId ? waitsOn(attention.get(teamId)) : [...attention.values()].some(waitsOn);
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("span", { style: { position: "relative", display: "inline-flex", flex: "none" }, children: [
    children,
    on && /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { "aria-hidden": "true", style: { position: "absolute", top: -2, right: -2, width: 6, height: 6, borderRadius: "50%", background: "#e8a33d" } })
  ] });
}
return module.exports; } });
