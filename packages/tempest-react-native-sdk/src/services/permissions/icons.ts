import type { IconName } from '../icons/names';

import type { PermissionKind } from './types';

/** Built-in icon shown by `PermissionPage` and `PermissionPrompt` when no `icon` is passed. */
export const PERMISSION_ICONS: Record<PermissionKind, IconName> = {
  camera: 'camera',
  microphone: 'mic',
  location: 'map-pin',
  notifications: 'bell',
  mediaLibrary: 'image',
};
