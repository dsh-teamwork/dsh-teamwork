/**
 * The icons the components and screens use, in two families so the panel reads
 * as part of DSH and of Teamwork at once:
 *
 * - Controls (check, close, chevrons, arrows, alerts, the avatar's user) are
 *   drawn as DSH draws its own: 16-unit outline artwork with a 1-unit stroke,
 *   copied from `@deepseek-ai/dsh-client-ui-primitives` (ICON_ARTWORK), MIT
 *   licence, Copyright (c) 2026 DeepSeek; `arrowRight` and `arrowLeft` are drawn here on that grid.
 * - Modules and features (home, artifacts, knowledge, devices, sync and
 *   the rest) use the glyph the Teamwork web platform shows
 *   for the same thing, so a member sees one icon for one idea in both places.
 *   They are lucide's artwork (https://lucide.dev), ISC licence, Copyright (c)
 *   Lucide Contributors 2025 and, for portions, Cole Bemis 2013-2023 (Feather,
 *   MIT), on lucide's 24-unit grid with its round caps and joins; the stroke is
 *   scaled so both families draw the same line at any size.
 * - Teamwork's own concepts that no library has (loops, presets, plugins,
 *   skills and MCP servers) come from `concept-icons.ts`, a byte-for-byte copy
 *   of the platform's `packages/shared/src/concept-icons.ts`: the same glyph
 *   the web console and the phone app draw for each.
 *
 * All take the colour of the text around them. Add an icon here when a screen
 * needs it, not before. Every body is a constant here or in `concept-icons.ts`, never data, so
 * rendering it as markup is safe.
 */
import { CONCEPT_ICONS } from './concept-icons.js';

const ART = {
  loops: CONCEPT_ICONS.loops,
  preset: CONCEPT_ICONS.presets,
  plugin: CONCEPT_ICONS.plugins,
  skill: CONCEPT_ICONS.skills,
  mcp: CONCEPT_ICONS.mcp,
  check: { viewBox: '0 0 16 16', body: '<path d="M2.25 8.5L5.49732 11.7473C5.90519 12.1552 6.57263 12.1344 6.95426 11.7018L13.75 4" stroke="currentColor"></path>' },
  alert: { viewBox: '0 0 16 16', body: '<g stroke-linecap="round" stroke-linejoin="round"><path d="M6.87 2.6a1.33 1.33 0 0 1 2.26 0l5.34 9.33A1.33 1.33 0 0 1 13.33 14H2.67a1.33 1.33 0 0 1-1.14-2.07Z" stroke="currentColor"></path><path d="M8 6v3m0 2.33h.01" stroke="currentColor"></path></g>' },
  info: { viewBox: '0 0 14 14', body: '<path d="M12.5757 7.00012C12.5757 3.92085 10.0794 1.42463 7.00012 1.42456C3.9208 1.42456 1.42456 3.9208 1.42456 7.00012C1.42463 10.0794 3.92085 12.5757 7.00012 12.5757C10.0793 12.5756 12.5756 10.0793 12.5757 7.00012ZM13.8002 7.00012C13.8001 10.7559 10.7559 13.8001 7.00012 13.8002C3.2443 13.8002 0.199291 10.7559 0.199219 7.00012C0.199219 3.24426 3.24426 0.199219 7.00012 0.199219C10.7559 0.199291 13.8002 3.2443 13.8002 7.00012Z" fill="currentColor"></path><path d="M7.6127 3.18921V4.55986H6.38735V3.18921H7.6127Z" fill="currentColor"></path><path d="M7.6127 5.68921V10.8109H6.38735V5.68921H7.6127Z" fill="currentColor"></path>' },
  chevronDown: { viewBox: '0 0 16 16', body: '<path d="M4 6L7.29289 9.29289C7.68342 9.68342 8.31658 9.68342 8.70711 9.29289L12 6" stroke="currentColor"></path>' },
  chevronUp: { viewBox: '0 0 16 16', body: '<path d="M12 10L8.70711 6.70711C8.31658 6.31658 7.68342 6.31658 7.29289 6.70711L4 10" stroke="currentColor"></path>' },
  chevronRight: { viewBox: '0 0 16 16', body: '<path d="M6 12L9.29289 8.70711C9.68342 8.31658 9.68342 7.68342 9.29289 7.29289L6 4" stroke="currentColor"></path>' },
  chevronsUpDown: { viewBox: '0 0 16 16', body: '<g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m5.1 6 2.9-2.9L10.9 6"></path><path d="m5.1 10 2.9 2.9 2.9-2.9"></path></g>' },
  arrowRight: { viewBox: '0 0 16 16', body: '<path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></path>' },
  close: { viewBox: '0 0 16 16', body: '<path d="M2.5 2.5L13.5 13.5" stroke="currentColor"></path><path d="M13.5 2.5L2.5 13.5" stroke="currentColor"></path>' },
  warning: { viewBox: '0 0 16 16', body: '<path d="M8 14.5C11.5899 14.5 14.5 11.5899 14.5 8C14.5 4.41015 11.5899 1.5 8 1.5C4.41015 1.5 1.5 4.41015 1.5 8C1.5 11.5899 4.41015 14.5 8 14.5Z" stroke="currentColor"></path><path d="M8 4.29199V9.79199" stroke="currentColor"></path><path d="M8 10.708V11.708" stroke="currentColor"></path>' },
  user: { viewBox: '0 0 16 16', body: '<path d="M8 8.25C9.51878 8.25 10.75 7.01878 10.75 5.5C10.75 3.98122 9.51878 2.75 8 2.75C6.48122 2.75 5.25 3.98122 5.25 5.5C5.25 7.01878 6.48122 8.25 8 8.25Z" stroke="currentColor"></path><path d="M2.5 14.5C2.5 11.5 5.25 10.25 8 10.25C10.75 10.25 13.5 11.5 13.5 14.5" stroke="currentColor"></path>' },
  slidersHorizontal: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-3M14 20H3M14 2v4M8 10v4M18 18v4"></path>' },
  // The web platform's glyphs (lucide), for the modules and features the panel shares with it.
  home: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>' },
  shapes: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"></path><rect x="3" y="14" width="7" height="7" rx="1"></rect><circle cx="17.5" cy="17.5" r="3.5"></circle>' },
  library: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="8" height="18" x="3" y="3" rx="1"></rect><path d="M7 3v18"></path><path d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"></path>' },
  chartColumn: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="M18 17V9"></path><path d="M13 17V5"></path><path d="M8 17v-3"></path>' },
  layers: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"></path><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"></path><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"></path>' },
  settings: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"></path><circle cx="12" cy="12" r="3"></circle>' },
  atSign: { viewBox: '0 0 24 24', lucide: true, body: '<circle cx="12" cy="12" r="4"></circle><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"></path>' },
  pullRequest: { viewBox: '0 0 24 24', lucide: true, body: '<circle cx="5" cy="6" r="3"></circle><path d="M5 9v12"></path><circle cx="19" cy="18" r="3"></circle><path d="m15 9-3-3 3-3"></path><path d="M12 6h5a2 2 0 0 1 2 2v7"></path>' },
  fileText: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>' },
  smartphone: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect><path d="M12 18h.01"></path>' },
  laptop: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"></path><path d="M20.054 15.987H3.946"></path>' },
  shieldCheck: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path>' },
  refresh: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M8 16H3v5"></path>' },
  arrowLeft: { viewBox: '0 0 16 16', body: '<path d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></path>' },
  trash: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path><path d="M10 11v6"></path><path d="M14 11v6"></path>' },
  archive: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="20" height="5" x="2" y="3" rx="1"></rect><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"></path>' },
  restore: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>' },
  columns: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M12 3v18"></path>' },
  layoutGrid: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="7" height="7" x="3" y="3" rx="1"></rect><rect width="7" height="7" x="14" y="3" rx="1"></rect><rect width="7" height="7" x="14" y="14" rx="1"></rect><rect width="7" height="7" x="3" y="14" rx="1"></rect>' },
  list: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M8 6h13M8 12h13M8 18h13"></path><path d="M3 6h.01M3 12h.01M3 18h.01"></path>' },
  panelLeftClose: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M9 3v18M16 9l-3 3 3 3"></path>' },
  panelLeftOpen: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M9 3v18M14 9l3 3-3 3"></path>' },
  panelRightClose: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M15 3v18M9 9l3 3-3 3"></path>' },
  panelRightOpen: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M15 3v18M12 9l-3 3 3 3"></path>' },
  lock: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>' },
  mailPlus: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8"></path><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path><path d="M19 16v6"></path><path d="M16 19h6"></path>' },
  users: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>' },
  usersRound: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M18 21a8 8 0 0 0-16 0"></path><circle cx="10" cy="8" r="5"></circle><path d="M22 20c0-3.5-2-6.5-5-8"></path>' },
  external: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>' },
  logout: { viewBox: '0 0 24 24', lucide: true, body: '<path d="m16 17 5-5-5-5"></path><path d="M21 12H9"></path><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>' },
  plus: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M5 12h14"></path><path d="M12 5v14"></path>' },
  search: { viewBox: '0 0 24 24', lucide: true, body: '<path d="m21 21-4.34-4.34"></path><circle cx="11" cy="11" r="8"></circle>' },
  server: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"></rect><rect width="20" height="8" x="2" y="14" rx="2" ry="2"></rect><line x1="6" x2="6.01" y1="6" y2="6"></line><line x1="6" x2="6.01" y1="18" y2="18"></line>' },
  bot: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M12 8V4H8"></path><rect width="16" height="12" x="4" y="8" rx="2"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path>' },
  messageSquare: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"></path>' },
  history: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path>' },
  more: { viewBox: '0 0 24 24', lucide: true, body: '<circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle>' },
  pencil: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path>' },
  folder: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>' },
  folderPlus: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M12 10v6"></path><path d="M9 13h6"></path><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>' },
  folderInput: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"></path><path d="M2 13h10"></path><path d="m9 16 3-3-3-3"></path>' },
  filePlus: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M9 15h6"></path><path d="M12 18v-6"></path>' },
  table: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M12 3v18"></path><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path>' },
  copy: { viewBox: '0 0 24 24', lucide: true, body: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>' },
  link: { viewBox: '0 0 24 24', lucide: true, body: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>' },
  paperclip: { viewBox: '0 0 24 24', lucide: true, body: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>' },
} as const;

export type IconName = keyof typeof ART;

/** DSH's two stroke weights: `regular` (1) for most glyphs, `medium` (1.3) where a glyph stands alone, as its avatar fallback. */
export function Icon({ name, size = 16, label, weight = 'regular' }: { name: IconName; size?: number; label?: string; weight?: 'regular' | 'medium' }) {
  const art: { viewBox: string; body: string; lucide?: boolean } = ART[name];
  // Lucide's grid is 24 units to DSH's 16: 1.5 units there is DSH's 1, so the two families draw one line.
  const stroke = (weight === 'medium' ? 1.3 : 1) * (art.lucide ? 1.5 : 1);
  return (
    <svg
      width={size}
      height={size}
      viewBox={art.viewBox}
      fill="none"
      strokeWidth={stroke}
      {...(art.lucide ? { stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const } : {})}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ flex: 'none', display: 'block' }}
      dangerouslySetInnerHTML={{ __html: art.body }}
    />
  );
}
