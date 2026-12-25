# @dsh-teamwork/ui

The React components DSH Teamwork's screens share: the Teamwork panel in the
DSH plugin today, and the web app and other DSH plugins later. It lives in the
plugin repository's `ui/` until it moves to its own repository,
[`dsh-teamwork/dsh-teamwork-ui`](https://github.com/dsh-teamwork/dsh-teamwork-ui).
Nothing is published yet: the plugin's browser bundle compiles it in.

## Rules

- **No product copy.** Every label, title and message comes from the caller,
  in the caller's language. A component that needs words takes them as props.
- **React is the host's.** `react` is a peer dependency; a DSH plugin bundles
  this library with `react` external, so it renders with DSH's own copy.
- **One stylesheet, injected once.** `Panel` and `UIRoot` add it to the
  document the first time they mount (`ensureStyles`). Class names carry the
  `twui-` prefix.
- **Themed by variables.** Colours, radii and fonts are `--twui-*` variables
  on `.twui`. Each defaults to the DeepSeek Harness token of the same role
  (`--dsw-alias-*`), so inside DSH the components follow its light and dark
  themes with nothing to configure. Outside DSH the built-in fallbacks apply,
  or the host maps the variables to its own tokens:

  ```css
  .twui { --twui-accent: var(--brand); --twui-border: var(--border); --twui-fg: var(--foreground); }
  ```

  The full list is at the top of `src/styles.ts`. The fallbacks are DSH
  Teamwork's neutral black and white. `--twui-brand` (navy, the team's own)
  and `--twui-signal` (amber, something waits on the reader) never come from
  the host: a `brand` badge marks an admin or the team edition, and a
  `twui-signal-dot` marks an action such as a proposal to decide. Local updates use
  the smaller, muted `twui-info-dot`; service problems use warning icons and text.

## Components

| Component | Use it for |
| --- | --- |
| `Shell` | Navigation beside a page. Optional `navCollapsed` controls a 60px icon rail; omit it for responsive folding. Full-width team/account rows keep secondary controls independent. |
| `Panel` | A full-height screen: header, navigation and a scrolling body in one centred column, plus an optional edge-to-edge footer outside the scroll area. It is the theme root; `centered` places a first screen in the middle. |
| `BrandMark` | The DSH Teamwork mark on its plate, copied from the platform's `docs/brand/icon.svg`. Never drawn without the plate or recoloured. |
| `Icon` | The stroke icons the screens use (Lucide's paths), in `currentColor`. |
| `Card`, `Banner` | A bordered surface; a block message with a tone, a title and one action. |
| `UIRoot` | The theme root for anything that is not a `Panel`. |
| `Item`, `ItemBody` | One entry in a list: an icon tile (or the caller's own `media`), title, subtitle, description, tags, actions, a notice, and a body below a divider. |
| `Confirm` | An inline confirmation for an action with consequences, in place of a modal. |
| `EmptyState` | What an empty list means and, when there is one, what to do about it. |
| `Button` | `primary`, `secondary`, `ghost`, `danger`; sizes `sm`, `md`, `lg`; a leading or trailing `Icon`; `busy` shows a spinner and blocks a second click. |
| `Badge` | A state or a label; `tone` (including `brand`) and an optional `dot`. |
| `Tabs` | A row of tabs; the caller owns the selection. |
| `Field`, `Input` | A labelled input with a hint or an error under it. |
| `Select` | A themed button/listbox dropdown, with keyboard selection, disabled options, outside dismissal and focus restoration. `onActivate` makes the selected label a separate primary action beside the popup arrow. No native select popup. |
| `Monogram`, `Spinner`, `Skeleton`, `Notice`, `DefinitionList`, `Toast` | What their names say. |

Utility classes for layout inside a screen: `twui-row` (a wrapping row with
gaps), `twui-featured` (around the one `Item` a screen leads with), `twui-stack`, `twui-tile`, `twui-link`, `twui-mono`, `twui-muted`,
`twui-subtle`. `--twui-fill` is a quiet fill drawn from the text colour, which
shows on any surface in both themes; use it rather than a host layer token.

## Development

```sh
pnpm --filter @dsh-teamwork/ui typecheck
pnpm --filter @dsh-teamwork/ui test
```

## Moving to its own repository

The directory is self-contained: its own `package.json`, `tsconfig.json`,
tests and this README, and nothing in it imports from the plugin. Moving it is
copying `ui/` to the new repository, publishing it, and replacing the
plugin's `workspace:*` dependency with the published version.

## Buttons across Web, App and Plugin

Start with a borderless tool. Decide what the reader needs to understand,
then decide what deserves emphasis. Use the same glyph and translated action
name everywhere the action appears.

| Intent | Web and App | Plugin | Examples |
| --- | --- | --- | --- |
| Familiar tool | ghost, icon size | ghost, icon only | Search, settings, reminders, more |
| Action that needs a name | ghost | ghost | Ask assistant, start a request, copy link with context |
| Editable value or distinct dialog alternative | outline | secondary | Sharing scope with a chevron, model picker |
| Main next step | default | primary | Create, publish, confirm |

- A task area has at most one solid action. Reading can have none. Keep
  assistant and request actions quiet peers while reading. Give the request
  its solid action in the composer. Plain text suffices for a clear verb.
- **Destructive actions have two visual stages.** Use visible red text on
  a transparent, borderless button for Remove, Delete, Revoke access,
  Disconnect, Uninstall and Discard draft. Show an explicit verb even in
  compact rows. Menus may keep a leading glyph beside the red label.
  Keep the hit target and focus ring. Hover and press may add a faint tint.
- Only the final destructive action in a confirmation dialog, sheet or
  inline prompt gets a solid red fill with contrasting text. Keep Cancel
  neutral. Name the affected object and explain the consequence. An action
  that runs directly stays red text. Opening the archive, restoring a
  deleted item and dismissing a picker stay neutral.
- Use Button `variant="danger"` for entry across all three clients. For
  confirmation use Web `confirmAction` with `destructive: true`, App
  `ConfirmSheet` with `destructive`, or Plugin `Confirm` with `confirmDanger`.
  Custom Web and App confirmation buttons use `variant="destructive"`.
  Verify both stages in light and dark themes, including cancel and retry.
- Give every icon a localized accessible name and a desktop tooltip. If a
  touch user needs a tooltip to understand it, keep the text visible.
  Keep the primary verb and the permission value when space runs short.
  Move infrequent actions to More first.
- Use neutral hover and a darker press, a visible keyboard focus ring and
  reduced opacity for disabled controls. Block repeated submission while
  busy. A persistent selection uses a light brand tint and legible blue ink
  in both themes. Expose the state to assistive technology. Count applied
  filters only, excluding sorting and grouping. Opening a menu alone
  leaves the filter count unchanged.
- Web uses a 36 px target, 18 px glyph and 14 px label, with 32/16 for
  compact rows. Plugin uses 28–32 px compact targets, 16 px glyphs and
  13 px labels. App uses 20–22 unit tool glyphs, 15–16 unit labels and
  at least 44 pt on iOS or 48 dp on Android. Use 8 px corners (6 compact),
  4 px between tools, 6–8 px between icon and text and 12–16 px between groups.
- Review new actions in the shared Button first. Check narrow widths,
  both themes, keyboard focus, names, selected and disabled states. Keep
  the semantics of tabs, menu items, cards and form inputs intact.
