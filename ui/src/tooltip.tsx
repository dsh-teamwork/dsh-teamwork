import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type TooltipSide = 'top' | 'bottom' | 'right' | 'left';

const GAP = { vertical: 8, horizontal: 10 };
const MARGIN = 12;

/**
 * A hover and focus hint, drawn as DSH draws its own: a small dark bubble in
 * 13px type beside the control, fading in, on the document body so no clipping
 * ancestor hides it. It shows when a mouse rests on the control or the keyboard
 * focuses it, and goes on leave, blur, click or Escape; touch never raises it.
 * If the preferred side has no room it tries the opposite one.
 *
 * The child must be a single element. Unless `describe` is false, the hint is
 * also the child's accessible description, as a `title` attribute was.
 * `when` decides at the moment of showing, for hints that only matter when
 * the control's own label is hidden or cut off.
 */
export function Tooltip({ label, side = 'top', when, describe = true, children }: {
  label: ReactNode;
  side?: TooltipSide;
  when?: (anchor: HTMLElement) => boolean;
  describe?: boolean;
  children: ReactElement;
}) {
  const id = useId();
  const wrapper = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const anchorElement = () => wrapper.current?.firstElementChild as HTMLElement | null | undefined;
  const show = () => {
    const el = anchorElement();
    if (!el || label === undefined || label === null || label === '') return;
    if (when && !when(el)) return;
    setAnchor(el.getBoundingClientRect());
  };
  const hide = () => { clearTimeout(timer.current); setAnchor(null); };
  useEffect(() => () => clearTimeout(timer.current), []);

  // Place the bubble once its size is known: the preferred side, else the opposite one, kept inside the window.
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!anchor || !el) return;
    // The body portal can extend behind host chrome outside the plugin panel.
    const panel = wrapper.current?.closest('.twui-shell, .twui-settings')?.getBoundingClientRect();
    const x0 = Math.max(0, panel?.left ?? 0) + MARGIN;
    const y0 = Math.max(0, panel?.top ?? 0) + MARGIN;
    const x1 = Math.min(window.innerWidth, panel?.right ?? Infinity) - MARGIN;
    const y1 = Math.min(window.innerHeight, panel?.bottom ?? Infinity) - MARGIN;
    el.style.maxWidth = `min(50vw, 320px, ${Math.max(0, x1 - x0)}px)`;
    const { width, height } = el.getBoundingClientRect();
    const fits = (s: TooltipSide) => s === 'top' ? anchor.top - GAP.vertical - height >= y0
      : s === 'bottom' ? anchor.bottom + GAP.vertical + height <= y1
      : s === 'right' ? anchor.right + GAP.horizontal + width <= x1
      : anchor.left - GAP.horizontal - width >= x0;
    const opposite = { top: 'bottom', bottom: 'top', right: 'left', left: 'right' } as const;
    const placed = fits(side) || !fits(opposite[side]) ? side : opposite[side];
    let left: number, top: number;
    if (placed === 'top' || placed === 'bottom') {
      left = anchor.left + (anchor.width - width) / 2;
      top = placed === 'top' ? anchor.top - GAP.vertical - height : anchor.bottom + GAP.vertical;
    } else {
      top = anchor.top + (anchor.height - height) / 2;
      left = placed === 'right' ? anchor.right + GAP.horizontal : anchor.left - GAP.horizontal - width;
    }
    el.style.left = `${Math.max(x0, Math.min(left, x1 - width))}px`;
    el.style.top = `${Math.max(y0, Math.min(top, y1 - height))}px`;
    el.dataset.side = placed;
    el.style.visibility = 'visible';
  }, [anchor, side]);

  const child = describe
    ? cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], `${id}-hint`].filter(Boolean).join(' ') })
    : children;

  return (
    <span
      ref={wrapper}
      className="twui-tooltip-anchor"
      onPointerEnter={event => { if (event.pointerType !== 'touch') show(); }}
      onPointerLeave={hide}
      onFocus={event => {
        let keyboard = true;
        try { keyboard = (event.target as HTMLElement).matches(':focus-visible'); } catch { /* older engines: treat focus as keyboard focus */ }
        if (keyboard) show();
      }}
      onBlur={hide}
      onClickCapture={hide}
      onKeyDown={event => { if (event.key === 'Escape' && anchor) hide(); }}
    >
      {child}
      {describe && <span id={`${id}-hint`} hidden>{label}</span>}
      {anchor && typeof document !== 'undefined' && createPortal(
        <span ref={bubble} className="twui twui-tooltip" role="tooltip" aria-hidden="true" data-side={side}
          style={{ left: anchor.left, top: anchor.top, visibility: 'hidden' }}>{label}</span>,
        document.body,
      )}
    </span>
  );
}
