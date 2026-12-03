/**
 * A person in the panel, as the web console draws them (platform ADR 0087,
 * `Avatar` in apps/web/src/components/account.tsx): their picture, or the first
 * letter of their name, else of their email, over the abstract profile they
 * chose (platform ADR 0089) or their account id picks. The faces come from `person-avatars.ts`, a byte-for-byte copy
 * of the platform's shared library, as `team-icons.ts` and `avatars.ts` are.
 */
import { useState } from 'react';
import { PERSON_AVATAR_STYLE as STYLE, personAvatar, personFaceArt, personInitial, pickPersonFace } from './person-avatars';

/** The person's picture, which falls back to the drawing when it fails to load; drawn in a circle `size` pixels wide. */
export function PersonAvatar({ id, name, email, image, size = 32 }: {
  id?: string | null; name?: string | null; email?: string | null; image?: string | null; size?: number;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const box = { width: size, height: size, borderRadius: '50%', flex: 'none' as const, display: 'block', overflow: 'hidden' };
  const seed = id || email || name || '';
  const avatar = personAvatar(image, seed);
  if (avatar.kind === 'image' && failed !== avatar.src) {
    // Google's addresses refuse a request that names the page it came from.
    return <img className="twui-person-avatar" src={avatar.src} alt="" aria-hidden="true" referrerPolicy="no-referrer" loading="lazy"
      onError={() => setFailed(avatar.src)} style={{ ...box, objectFit: 'cover' }} />;
  }
  // A picture that failed to load shows the face the account id picks.
  const art = avatar.kind === 'art' ? avatar.art : personFaceArt(pickPersonFace(seed));
  return (
    <svg className="twui-person-avatar" viewBox={`0 0 ${STYLE.size} ${STYLE.size}`} width={size} height={size} aria-hidden="true" style={box}>
      <rect width={STYLE.size} height={STYLE.size} fill={art.plate} />
      <g transform={art.transform}>
        <path d={art.hair} fill={art.accent} opacity={STYLE.hairOpacity} />
        <path d={art.face} fill={STYLE.paper} opacity={STYLE.faceOpacity} />
      </g>
      <text x="16" y="16.5" textAnchor="middle" dominantBaseline="central" fill={STYLE.paper} fontSize={14} fontWeight={600}
        style={{ fontFamily: 'inherit' }}>{personInitial(name, email)}</text>
    </svg>
  );
}
