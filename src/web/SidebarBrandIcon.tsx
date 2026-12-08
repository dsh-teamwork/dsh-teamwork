import { useId } from 'react';
import { BRAND_FLUKE, BRAND_SEA, BRAND_SURFACE, BRAND_SWELL } from '@dsh-teamwork/ui';

/** The sidebar's neutral glyph, with a deeper sea and inverted contrast in DSH's dark theme. */
export function SidebarBrandIcon({ size }: { size: number }) {
  const clip = useId().replace(/:/g, '');
  return (
    <svg data-teamwork-icon="" width={size} height={size} viewBox="0 0 400 400" role="img" aria-label="DSH Teamwork" style={{ flex: 'none', display: 'block' }}>
      <style>{`
        [data-teamwork-icon] {
          --teamwork-plate: #E5E7EB;
          --teamwork-sea: color-mix(in srgb, var(--teamwork-plate) 90%, #000000);
        }
        body[data-ds-dark-theme] [data-teamwork-icon] {
          --teamwork-plate: #1F2937;
          --teamwork-sea: color-mix(in srgb, var(--teamwork-plate) 90%, #FFFFFF);
        }
      `}</style>
      <defs>
        <clipPath id={clip}>
          <rect x="40" y="40" width="320" height="320" rx="64" />
        </clipPath>
      </defs>
      <rect x="40" y="40" width="320" height="320" rx="64" fill="var(--teamwork-plate)" />
      <g clipPath={`url(#${clip})`}>
        <g transform="translate(40 40) scale(0.8)" fill="currentColor">
          <path d={BRAND_FLUKE} />
          <path d={BRAND_SEA} fill="var(--teamwork-sea)" />
          <path d={BRAND_SURFACE} />
          <path d={BRAND_SWELL} />
        </g>
      </g>
      <rect x="40" y="40" width="320" height="320" rx="64" fill="none" stroke="currentColor" strokeWidth="24" />
    </svg>
  );
}
