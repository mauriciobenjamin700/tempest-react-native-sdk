import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** Props of {@link PickerPortal}. */
export type PickerPortalProps = {
  children: ReactNode;
};

/**
 * Mounts the web option list in its own `div` at the end of `document.body`,
 * the counterpart of the web SDK `Portal`.
 *
 * react-native-web gives every `View` `position: relative; z-index: 0`, so
 * each one is a stacking context: a list kept in the tree paints under the
 * later siblings of any wrapper (a `ListTile`, a card) and is clipped by an
 * ancestor `ScrollView`. Out of the tree, with `position: fixed`, it escapes
 * both. React's synthetic events still bubble through the React tree, so the
 * list's handlers keep working.
 *
 * Unlike the react-native-web `Modal`, there is no focus trap: focus stays on
 * the field (active-descendant pattern).
 *
 * The host `div` is created on the first render and attached to the body in
 * an effect; without a `document` (static rendering) nothing is rendered.
 *
 * @param props - {@link PickerPortalProps}.
 * @returns The portal, or `null` without a `document`.
 */
export function PickerPortal({ children }: PickerPortalProps) {
  const [host] = useState<HTMLElement | null>(() =>
    typeof document === 'undefined' ? null : document.createElement('div')
  );

  useEffect(() => {
    if (!host) {
      return;
    }
    document.body.appendChild(host);
    return () => {
      document.body.removeChild(host);
    };
  }, [host]);

  return host ? createPortal(children, host) : null;
}
