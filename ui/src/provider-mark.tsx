import { useId } from 'react';
import { markGradient, markInitials, PROVIDER_MARKS, providerMark, type MarkArt, type ProviderMark as Mark } from './provider-art.js';

/** A model maker's mark, or the model's initials when no provider rule recognises it. Decorative beside its name. */
export function ProviderMark({ name, hints = [] }: { name: string; hints?: readonly (string | null | undefined)[] }) {
  const mark = providerMark(...hints, name);
  const id = useId();
  const art: MarkArt | undefined = mark ? PROVIDER_MARKS[mark] : undefined;
  const paint = (fill: string) => {
    const gradient = markGradient(fill);
    return gradient === undefined ? fill : `url(#${id}-${gradient})`;
  };
  return <span className="twui-provider-mark" data-fallback={!art || undefined} aria-hidden="true">
    {art ? <svg viewBox="0 0 24 24">
      {art.gradients && <defs>{art.gradients.map((gradient, i) => <linearGradient key={i} id={`${id}-${i}`} x1={gradient.x1} y1={gradient.y1} x2={gradient.x2} y2={gradient.y2} gradientUnits={gradient.userSpace ? 'userSpaceOnUse' : undefined}>
        {gradient.stops.map((stop, j) => <stop key={j} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity} />)}
      </linearGradient>)}</defs>}
      {art.shapes.map((shape, i) => shape.circle
        ? <circle key={i} cx={shape.circle[0]} cy={shape.circle[1]} r={shape.circle[2]} fill={paint(shape.fill)} />
        : <path key={i} d={shape.d} fill={paint(shape.fill)} fillRule={shape.evenOdd ? 'evenodd' : undefined} clipRule={shape.evenOdd ? 'evenodd' : undefined} />)}
    </svg> : <span>{markInitials(name)}</span>}
  </span>;
}
