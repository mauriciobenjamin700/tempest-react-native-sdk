import { loadPermissionDriver } from '../../../services/permissions/runtime';

import { PromptSurface } from './PromptSurface';
import type { PermissionPromptProps } from './types';

export type {
  PermissionAsk,
  PermissionPromptContent,
  PermissionPromptGate,
  PermissionPromptLabels,
  PermissionPromptOptions,
  PermissionPromptOutcome,
  PermissionPromptProps,
  PermissionPromptSetting,
} from './types';

/**
 * Styled pre-permission prompt ("soft ask") shown before the system dialog,
 * which no app can restyle. It explains why the app needs the permission
 * and calls the system only after "Permitir"; "Agora não" (or the backdrop,
 * the back button, `Escape`) closes it without calling the system, so on iOS,
 * where the system asks only once, the real question is kept for later.
 *
 * Each time `open` turns `true` the status is read first: already granted
 * resolves `granted` without showing anything; when the OS no longer asks
 * (`canAskAgain: false`) the blocked variant offers "Abrir ajustes" and, when
 * the app returns to the foreground, reads the status again and resolves
 * once it is granted. Same drivers and `tempest.permission.*` texts as
 * `PermissionPage`; the Expo module of `permission` is loaded on demand
 * unless `driver` is passed. For flows outside a screen, use
 * `usePermissionPrompt`.
 *
 * @example
 * <PermissionPrompt permission="camera" open={open} onClose={() => setOpen(false)} onResult={(s) => s === 'granted' && scan()} />
 */
export function PermissionPrompt(props: PermissionPromptProps) {
  return <PromptSurface {...props} loadDriver={loadPermissionDriver} />;
}
