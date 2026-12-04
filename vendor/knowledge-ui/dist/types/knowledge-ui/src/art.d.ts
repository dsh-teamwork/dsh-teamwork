/**
 * The drawings in the avatars' language (`@dsh-teamwork/shared/avatars`), on their own so a host can draw a preset
 * avatar without the editor (`@dsh-teamwork/knowledge-ui/art`): the console's avatars draw with this too.
 */
import { type PresetAvatar } from '../../shared/src/avatars';
/** One drawing in the avatars' language (`@dsh-teamwork/shared`): a preset avatar's, or a page's icon. */
export declare function AvatarArt({ art, className }: {
    art: PresetAvatar;
    className?: string;
}): import("react").JSX.Element;
