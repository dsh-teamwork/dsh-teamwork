/**
 * A team's icon in the panel, as the web console draws it (platform ADR 0086,
 * `TeamIcon` in apps/web): the picture its admin uploaded, or its initials in
 * paper over one of the shared backgrounds. The backgrounds come from
 * `team-icons.ts`, a byte-for-byte copy of the platform's shared library
 * (packages/shared/src/team-icons.ts), as `avatars.ts` is for preset avatars.
 */
import { useState } from 'react';
import { TEAM_ICON_STYLE as STYLE, teamIcon, type TeamIconArt } from './team-icons.js';

let clips = 0;

/** The team's icon at `size` pixels; a picture that fails to load falls back to the background its id picks. */
export function TeamIcon({ team, size = 32 }: { team: { id: string; name: string; icon?: string | null }; size?: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  const face = teamIcon(broken === team.icon ? null : team.icon, team);
  const shape = { width: size, height: size, borderRadius: '22%', flex: 'none' as const, display: 'block' };
  if (face.kind === 'image') {
    return <img className="twui-team-icon" src={face.src} alt="" aria-hidden="true" referrerPolicy="no-referrer" style={{ ...shape, objectFit: 'cover' }}
      onError={() => setBroken(team.icon ?? null)} />;
  }
  return <TeamIconDrawing art={face.art} letters={face.letters} size={size} />;
}

/** One background with the letters set on it, clipped to its plate. */
function TeamIconDrawing({ art, letters, size }: { art: TeamIconArt; letters: string; size: number }) {
  // An id per drawing for its clip; React's useId would do, but the ids must stay valid in SVG `url()`.
  const [clip] = useState(() => `twui-team-icon-${++clips}`);
  return (
    <svg className="twui-team-icon" width={size} height={size} viewBox={`0 0 ${STYLE.size} ${STYLE.size}`} aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <defs>
        <clipPath id={clip}><rect width={STYLE.size} height={STYLE.size} rx={STYLE.radius} /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width={STYLE.size} height={STYLE.size} fill={art.plate} />
        {art.shapes.map((shape, i) => <path key={i} d={shape.d} fill={shape.tone === 'accent' ? art.accent : STYLE.paper} opacity={shape.opacity} />)}
      </g>
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill={STYLE.paper}
        fontSize={letters.length > 1 ? 12.5 : 15} fontWeight={600} style={{ fontFamily: 'inherit' }}>{letters}</text>
    </svg>
  );
}
