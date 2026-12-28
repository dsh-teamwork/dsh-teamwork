// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { Avatar, Badge, Button, DetailHeader, DetailSection, Disclosure, Icon, Input, Monogram, PageHeader, SettingRow, StepMark, Checkbox, Confirm, Panel, SegmentedTabs, Select, STYLE_ELEMENT_ID, Switch, Tabs, css, ensureStyles } from '../src/index.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(node: React.ReactNode) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(node));
  return { container, rerender: (next: React.ReactNode) => act(() => root.render(next)), unmount: () => act(() => root.unmount()) };
}

/** jsdom has no PointerEvent; React reads only the type and `pointerType`. */
const pointer = (type: string, pointerType: string) => Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType });

afterEach(() => {
  document.body.innerHTML = '';
  document.getElementById(STYLE_ELEMENT_ID)?.remove();
});

describe('@dsh-teamwork/ui', () => {
  it('keeps the split primary action separate from selecting another option', () => {
    const activated: string[] = [], picked: string[] = [];
    const { container, unmount } = render(<Select label="Team" value="a" options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]} onActivate={() => activated.push('a')} onChange={v => picked.push(v)} />);
    act(() => container.querySelector<HTMLButtonElement>('.twui-select-primary')!.click());
    expect(activated).toEqual(['a']); expect(container.querySelector('[role="listbox"]')).toBeNull();
    act(() => container.querySelector<HTMLButtonElement>('.twui-select-trigger')!.click());
    expect(container.querySelector('[role="listbox"]')).not.toBeNull(); expect(activated).toEqual(['a']);
    act(() => container.querySelector('[role="option"][data-index="1"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(picked).toEqual(['b']); expect(activated).toEqual(['a']);
    expect(document.activeElement).toBe(container.querySelector('.twui-select-trigger'));
    unmount();
  });
  it('opens at the keyboard edge and recovers when the highlighted option disappears', () => {
    const picked: string[] = [];
    const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];
    const { container, rerender, unmount } = render(<Select label="Team" value="a" options={options} onChange={v => picked.push(v)} />);
    act(() => container.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })));
    expect(container.querySelector('[role="listbox"]')!.getAttribute('aria-activedescendant')).toContain('-1');
    rerender(<Select label="Team" value="a" options={options.slice(0, 1)} onChange={v => picked.push(v)} />);
    act(() => container.querySelector('[role="listbox"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(picked).toEqual(['a']); unmount();
  });
  it('selects by keyboard, skips disabled options, restores focus, and closes on outside input', () => {
    const picked: string[] = [];
    const { container, unmount } = render(<Select label="Team" value="a" options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta', disabled: true }, { value: 'c', label: 'Charlie' }]} onChange={value => picked.push(value)} />);
    const trigger = container.querySelector('button')!;
    expect(container.querySelector('select')).toBeNull();
    act(() => trigger.click());
    const list = container.querySelector('[role="listbox"]')!;
    expect(document.activeElement).toBe(list);
    act(() => list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })));
    act(() => list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(picked).toEqual(['c']);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    act(() => trigger.click());
    act(() => container.querySelector('[role="listbox"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(picked).toEqual(['c']);
    act(() => trigger.click());
    act(() => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })));
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    unmount();
  });
  it('draws focus once on composite fields instead of around their inner content', () => {
    const { container, unmount } = render(<div className="twui">
      <Input icon="search" aria-label="Search" />
      <Select label="Team" value="a" options={[{ value: 'a', label: 'Alpha' }]} onActivate={() => {}} onChange={() => {}} />
    </div>);
    ensureStyles();
    const input = container.querySelector<HTMLInputElement>('.twui-input-bare')!;
    const primary = container.querySelector<HTMLButtonElement>('.twui-select-primary')!;
    act(() => input.focus());
    act(() => primary.focus());
    act(() => container.querySelector<HTMLButtonElement>('.twui-select-trigger')!.click());
    expect(container.querySelector('.twui-select-menu')).not.toBeNull();
    // jsdom does not compute :focus-visible; pin the selectors that override the generic ring.
    expect(css).toContain('.twui .twui-input-bare:focus, .twui .twui-input-bare:focus-visible { outline: none; }');
    expect(css).toContain('.twui .twui-select-primary:focus-visible { outline: none; }');
    expect(css).toContain('.twui .twui-select-menu:focus-visible { outline: none; }');
    unmount();
  });

  it('keeps dialog text inputs at the standard height without flex shrinking', () => {
    const { unmount } = render(<Confirm title="Delete" cancelLabel="Cancel" onCancel={() => {}}><Input aria-label="Name" /></Confirm>);
    ensureStyles();
    const style = getComputedStyle(document.querySelector<HTMLInputElement>('.twui-confirm-body input.twui-input')!);
    expect(style.height).toBe('36px');
    expect(style.minHeight).toBe('36px');
    expect(style.flexGrow).toBe('0');
    expect(style.flexShrink).toBe('0');
    unmount();
  });

  it('adds its stylesheet once, however many screens mount', () => {
    render(<><Panel label="a">x</Panel><Panel label="b">y</Panel></>);
    ensureStyles();
    expect(document.querySelectorAll(`#${STYLE_ELEMENT_ID}`)).toHaveLength(1);
  });

  it('follows DSH tokens and falls back outside DSH', () => {
    // Inside DSH the host's token wins; elsewhere the fallback after the comma applies.
    expect(css).toContain('--twui-accent: var(--dsw-alias-state-business-primary,');
    expect(css).toContain('--twui-fg: var(--dsw-alias-label-primary,');
  });

  it('keeps tools bare and reserves the outline for an explicit secondary control', () => {
    const { container } = render(<>
      <Button icon="search" aria-label="Search" size="sm" />
      <Button icon="messageSquare">Ask</Button>
      <Button variant="secondary" trailingIcon="chevronDown">Team</Button>
      <Button variant="primary">Publish</Button>
    </>);
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.map(button => button.dataset.variant)).toEqual(['ghost', 'ghost', 'secondary', 'primary']);
    expect(buttons.map(button => button.hasAttribute('data-icon-only'))).toEqual([true, false, false, false]);
  });

  it('disables a busy button so an action cannot run twice', () => {
    const { container } = render(<Button busy onClick={() => { throw new Error('clicked'); }}>Save</Button>);
    const button = container.querySelector('button')!;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('reports the tab the person picks and marks the selected one', () => {
    const picked: string[] = [];
    const { container } = render(<Tabs label="Kinds" value="a" onChange={(id) => picked.push(id)} items={[{ id: 'a', label: 'A', count: 2 }, { id: 'b', label: 'B' }]} />);
    const [a, b] = container.querySelectorAll('[role="tab"]');
    expect(a.getAttribute('aria-selected')).toBe('true');
    act(() => (b as HTMLButtonElement).click());
    expect(picked).toEqual(['b']);
  });

  it('a switch reports the opposite of its state, by its name, and a disabled one reports nothing', () => {
    const changes: boolean[] = [];
    const { container, rerender } = render(<Switch checked={false} label="Sync Handbook" onChange={on => changes.push(on)} />);
    const control = container.querySelector<HTMLButtonElement>('button[role="switch"]')!;
    expect(control.getAttribute('aria-checked')).toBe('false'); expect(control.getAttribute('aria-label')).toBe('Sync Handbook');
    act(() => control.click());
    rerender(<Switch checked label="Sync Handbook" onChange={on => changes.push(on)} />);
    act(() => control.click());
    rerender(<Switch checked label="Sync Handbook" disabled onChange={on => changes.push(on)} />);
    act(() => control.click());
    expect(changes).toEqual([true, false]);
  });

  it('a box reports whether it is ticked, with its words as its label', () => {
    const changes: boolean[] = [];
    const { container } = render(<Checkbox checked={false} onChange={on => changes.push(on)}>Remember</Checkbox>);
    act(() => container.querySelector('label')!.click());
    expect(changes).toEqual([true]);
    expect(container.querySelector('label')!.textContent).toBe('Remember');
  });

  it('a confirmation is a dialog that Escape, its close button and the page cancel, except while it runs', () => {
    const cancels: string[] = [], confirms: number[] = [];
    const opener = document.createElement('button'); document.body.appendChild(opener); opener.focus();
    const dialog = (busy: boolean) => <Confirm title="Remove Pixel?" description="It stops reaching this computer." confirmLabel="Remove" cancelLabel="Cancel"
      tone="warning" confirmDanger busy={busy} onConfirm={() => confirms.push(1)} onCancel={() => cancels.push('x')} />;
    const { rerender, unmount } = render(dialog(false));
    const box = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(box.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(box.getAttribute('aria-labelledby')!)!.textContent).toBe('Remove Pixel?');
    expect(document.activeElement).toBe(box);
    const footer = [...box.querySelectorAll('.twui-confirm-footer button')].map(b => b.textContent);
    expect(footer).toEqual(['Cancel', 'Remove']);
    expect(box.querySelector('.twui-confirm-danger')).not.toBeNull();
    act(() => box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    act(() => document.querySelector<HTMLElement>('.twui-modal-mask')!.click());
    act(() => document.querySelector<HTMLButtonElement>('.twui-confirm-close')!.click());
    act(() => document.querySelector<HTMLButtonElement>('[data-variant="primary"]')!.click());
    expect(cancels).toEqual(['x', 'x', 'x']); expect(confirms).toEqual([1]);
    rerender(dialog(true));
    act(() => box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    act(() => document.querySelector<HTMLElement>('.twui-modal-mask')!.click());
    expect(cancels).toHaveLength(3);
    unmount();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('segmented tabs keep one tab stop and walk the choice with the arrow keys', () => {
    const picked: string[] = [];
    const items = [{ id: 'mine', label: 'Mine', count: 2 }, { id: 'shared', label: 'Shared' }, { id: 'all', label: 'All' }] as const;
    const { container, rerender } = render(<SegmentedTabs label="Lists" items={items} value="mine" onChange={v => picked.push(v)} />);
    const tabs = () => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs().map(tab => tab.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs()[0]!.textContent).toBe('Mine2');
    act(() => tabs()[0]!.click());
    expect(picked).toEqual([]);
    act(() => tabs()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })));
    act(() => tabs()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })));
    expect(picked).toEqual(['all', 'all']);
    expect(document.activeElement).toBe(tabs()[2]);
    rerender(<SegmentedTabs label="Lists" items={items} value="shared" onChange={v => picked.push(v)} />);
    expect(tabs()[1]!.getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector<HTMLElement>('.twui-segmented-indicator')!.style.transform).toBe('translateX(100%)');
  });

  it('keeps toolbar hints below the host title bar and inside the panel edge', () => {
    const { container } = render(<div className="twui-shell"><Button title="Grid" icon="refresh" /></div>);
    const button = container.querySelector('button')!;
    button.parentElement!.closest('.twui-shell')!.getBoundingClientRect = () => new DOMRect(100, 60, 400, 300);
    button.getBoundingClientRect = () => new DOMRect(478, 68, 20, 20);
    act(() => button.dispatchEvent(pointer('pointerover', 'mouse')));
    const hint = document.querySelector<HTMLElement>('[role="tooltip"]')!;
    expect(hint.dataset.side).toBe('bottom');
    expect(hint.style.top).toBe('96px');
    expect(parseFloat(hint.style.left) + hint.getBoundingClientRect().width).toBeLessThanOrEqual(488);
  });

  it('a title shows as a tooltip bubble on mouse hover and keyboard focus, never from touch, and describes its control', () => {
    const { container } = render(<><Button title="Refresh now" aria-label="Refresh" icon="refresh" /><Badge title="Older than the document">Stale</Badge></>);
    const button = container.querySelector('button')!;
    expect(button.hasAttribute('title')).toBe(false);
    expect(document.getElementById(button.getAttribute('aria-describedby')!)!.textContent).toBe('Refresh now');
    const bubble = () => document.querySelector('[role="tooltip"]');
    act(() => button.dispatchEvent(pointer('pointerover', 'touch')));
    expect(bubble()).toBeNull();
    act(() => button.dispatchEvent(pointer('pointerover', 'mouse')));
    expect(bubble()?.textContent).toBe('Refresh now');
    expect(bubble()!.parentElement).toBe(document.body);
    act(() => button.dispatchEvent(pointer('pointerout', 'mouse')));
    expect(bubble()).toBeNull();
    act(() => button.dispatchEvent(pointer('pointerover', 'mouse')));
    act(() => button.click());
    expect(bubble()).toBeNull();
    const badge = container.querySelector('.twui-badge')!;
    act(() => badge.dispatchEvent(pointer('pointerover', 'mouse')));
    expect(bubble()?.textContent).toBe('Older than the document');
  });

  it('an avatar shows the picture, and the user glyph when there is none or it fails to load', () => {
    const { container, rerender } = render(<Avatar src="https://example.test/ada.png" />);
    const img = container.querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('');
    act(() => img.dispatchEvent(new Event('error')));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.twui-avatar svg')).not.toBeNull();
    rerender(<Avatar src="https://example.test/other.png" />);
    expect(container.querySelector('img')).not.toBeNull();
    rerender(<Avatar src={null} />);
    expect(container.querySelector('img')).toBeNull();
  });

  it('a step mark carries a check only once its step is done', () => {
    const { container } = render(<><StepMark state="todo" /><StepMark state="active" /><StepMark state="done" /></>);
    const marks = [...container.querySelectorAll('.twui-step')];
    expect(marks.map(mark => mark.getAttribute('data-state'))).toEqual(['todo', 'active', 'done']);
    expect(marks.map(mark => !!mark.querySelector('svg'))).toEqual([false, false, true]);
  });

  it('a disclosure opens and closes from its summary, with the chevron for its state', () => {
    const { container } = render(<Disclosure title="Files (3)"><p>a.js</p></Disclosure>);
    const details = container.querySelector('details')!;
    const shown = (when: string) => getComputedStyle(container.querySelector(`[data-when="${when}"]`)!).display !== 'none';
    ensureStyles();
    expect(details.open).toBe(false);
    expect(shown('closed')).toBe(true); expect(shown('open')).toBe(false);
    act(() => { details.open = true; });
    expect(shown('closed')).toBe(false); expect(shown('open')).toBe(true);
    expect(container.querySelector('summary')!.textContent).toBe('Files (3)');
  });

  it('heads a detail page and names its sections and settings rows', () => {
    const { container } = render(<>
      <DetailHeader icon="layers" title="Alpha" meta={<Badge>Admin</Badge>} actions={<Button>Open</Button>} />
      <DetailSection title="Usage" count={3} action={<Button>More</Button>}>
        <ul className="twui-setting-rows"><SettingRow title="Sync" description="Every minute"><Button>Refresh</Button></SettingRow></ul>
      </DetailSection>
    </>);
    expect(container.querySelector('.twui-detail-title')!.tagName).toBe('H2');
    expect(container.querySelector('.twui-detail-actions')!.textContent).toBe('Open');
    const section = container.querySelector('section')!;
    expect(document.getElementById(section.getAttribute('aria-labelledby')!)!.textContent).toBe('Usage');
    expect(section.querySelector('.twui-section-count')!.textContent).toBe('3');
    const row = section.querySelector('.twui-setting-row')!;
    expect(row.querySelector('.twui-setting-title')!.textContent).toBe('Sync');
    expect(row.querySelector('.twui-setting-desc')!.textContent).toBe('Every minute');
  });

  it('heads a page with its intro and actions, and opens a settings row below its line', () => {
    const { container } = render(<>
      <PageHeader title="Devices" description="Use this DSH elsewhere" actions={<Button>Pair</Button>} />
      <ul className="twui-setting-rows"><SettingRow title="PIN" below={<p>form</p>}><Button>Change</Button></SettingRow></ul>
    </>);
    expect(container.querySelector('.twui-page-title')!.textContent).toBe('Devices');
    expect(container.querySelector('.twui-page-intro')!.textContent).toBe('Use this DSH elsewhere');
    expect(container.querySelector('.twui-page-toolbar')!.textContent).toBe('Pair');
    expect(container.querySelector('.twui-setting-control')!.textContent).toBe('Change');
    expect(container.querySelector('.twui-setting-below')!.textContent).toBe('form');
  });

  it('draws a search field with its glyph inside the frame and the props on the input', () => {
    const typed: string[] = [];
    const { container } = render(<Input type="search" icon="search" className="wide" aria-label="Search" value="" onChange={e => typed.push(e.target.value)} />);
    const frame = container.firstElementChild!;
    expect(frame.className).toBe('twui-input twui-input-framed wide');
    expect(frame.querySelector('.twui-input-icon svg')).not.toBeNull();
    const input = frame.querySelector('input')!;
    expect(input.getAttribute('aria-label')).toBe('Search');
    expect(input.type).toBe('search');
    expect(container.querySelectorAll('input.twui-input')).toHaveLength(0);
  });

  it('draws the web platform’s feature glyphs with the same line as DSH’s control glyphs, and its team initials', () => {
    const { container } = render(<><Icon name="library" /><Icon name="check" /><Monogram text="Acme Infra" /><Monogram text="design" /></>);
    const [library, check] = [...container.querySelectorAll('svg')];
    expect(library!.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(library!.getAttribute('stroke-width')).toBe('1.5');
    expect(library!.getAttribute('stroke-linecap')).toBe('round');
    expect(check!.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(check!.getAttribute('stroke-width')).toBe('1');
    expect([...container.querySelectorAll('.twui-monogram')].map(m => m.textContent)).toEqual(['AI', 'D']);
  });

  it('draws focus with DSH’s ring tokens without reshaping the control, and skins scrollbars with DSH’s tokens', () => {
    const ring = css.match(/\.twui :focus-visible \{([^}]*)\}/)![1]!;
    expect(ring).toContain('var(--twui-focus-width) solid var(--twui-focus)');
    expect(ring).not.toContain('border-radius');
    expect(css).toContain('--twui-focus-width: var(--dsw-focus-ring-width, 2px)');
    expect(css).toMatch(/\.twui ::-webkit-scrollbar-thumb \{[^}]*var\(--dsh-scrollbar-thumb,/);
    expect(css).toMatch(/\.twui-select-menu, \.twui-confirm, \.twui-tooltip, \.twui-card \{[^}]*--dsh-scrollbar-thumb: var\(--dsw-alias-scrollbar-bg-l2/);
  });
});

it('keeps the navigation header height fixed while the rail and hover icon change', () => {
  expect(css).toMatch(/\.twui-nav-team-header\s*\{[^}]*height: 68px;/);
  expect(css).toMatch(/\.twui-nav-expand\s*\{[^}]*height: 100%;/);
  expect(css).toMatch(/\.twui-nav-team-single\s*\{[^}]*min-height: 68px;/);
  expect(css).toMatch(/\.twui-nav-team \.twui-select-trigger\s*\{[^}]*min-height: 68px;/);
});
