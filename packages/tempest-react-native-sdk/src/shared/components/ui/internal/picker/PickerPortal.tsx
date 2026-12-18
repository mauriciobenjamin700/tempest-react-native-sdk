import type { ReactNode } from 'react';

/** Props of {@link PickerPortal}. */
export type PickerPortalProps = {
  children: ReactNode;
};

/**
 * Android/iOS build of the web picker portal. The native pickers open a
 * bottom sheet in a `Modal`, which already escapes any clipping or stacking,
 * so there is nothing to lift: the children render in place. The web build
 * (`PickerPortal.web.tsx`) mounts them at the end of `document.body`.
 *
 * @param props - {@link PickerPortalProps}.
 * @returns The children.
 */
export function PickerPortal({ children }: PickerPortalProps) {
  return <>{children}</>;
}
