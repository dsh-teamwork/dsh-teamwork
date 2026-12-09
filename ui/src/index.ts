/**
 * @dsh-teamwork/ui — the components DSH Teamwork's screens share: the DSH
 * plugin panels today, the web app later. Components carry no product copy;
 * every label comes from the caller, in the caller's language. Theming is
 * `--twui-*` variables that default to DSH's own tokens (`styles.ts`).
 */
export { UIRoot, ensureStyles, join } from './root.js';
export { BrandMark, BRAND_FLUKE, BRAND_INDIGO, BRAND_PAPER, BRAND_SEA, BRAND_SURFACE, BRAND_SWELL } from './brand.js';
export { Icon } from './icons.js';
export type { IconName } from './icons.js';
export { Avatar, Badge, Button, Checkbox, Field, Input, Monogram, SegmentedTabs, Skeleton, Spinner, StepMark, Switch, Tabs } from './controls.js';
export type { ButtonProps, ButtonVariant, TabItem, Tone } from './controls.js';
export { Banner, Card, Confirm, DefinitionList, DetailHeader, DetailSection, Disclosure, EmptyState, EntityRow, ErrorState, Item, ItemBody, NavItem, NavSubItem, Notice, PageHeader, Panel, Portal, SectionTitle, SettingRow, Shell, StatusNotice, Table, TableRow, Toast } from './layout.js';
export { css, STYLE_ELEMENT_ID } from './styles.js';
export { Select, type SelectOption } from './select.js';
export { Tooltip, type TooltipSide } from './tooltip.js';
export { ProviderMark } from './provider-mark.js';
