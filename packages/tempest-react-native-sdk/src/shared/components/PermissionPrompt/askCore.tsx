import { isPromptCoolingDown, markPromptDismissed } from '../../../services/permissions/cooldown';
import { normalizePermissionResponse } from '../../../services/permissions/normalize';
import type { PermissionPromptOptions } from '../../../services/permissions/promptTypes';
import type { PermissionKind, PermissionStatus } from '../../../services/permissions/types';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { defaultPersistentStorage } from '../../../storage/persistentDefault';
import type { StorageAdapter } from '../../../storage/types';

import type { ModalsPresenter } from '../ui/ModalsManager/presenter';
import { PromptSurface } from './PromptSurface';
import type { PermissionDriverLoader } from './usePromptFlow';

let fallbackStorage: StorageAdapter | null = null;

function cooldownStorage(storage: StorageAdapter | undefined): StorageAdapter {
  if (storage) return storage;
  if (!fallbackStorage) {
    fallbackStorage =
      defaultPersistentStorage('usePermissionPrompt', 'the "Agora não" cooldown') ?? createMemoryStorage();
  }
  return fallbackStorage;
}

function present(
  presenter: ModalsPresenter,
  kind: PermissionKind,
  options: PermissionPromptOptions,
  loadDriver: PermissionDriverLoader,
): Promise<PermissionStatus> {
  const { cooldownDays, storage, ...content } = options;
  return new Promise<PermissionStatus>((resolve, reject) => {
    const id = presenter.present(() => (
      <PromptSurface
        {...content}
        permission={kind}
        loadDriver={loadDriver}
        open
        onResult={(status, outcome) => {
          if (outcome === 'dismissed' && cooldownDays) void markPromptDismissed(cooldownStorage(storage), kind);
          resolve(status);
        }}
        onError={reject}
        onClose={() => presenter.close(id)}
      />
    ));
  });
}

/**
 * Shows the prompt of `kind` through a `ModalsProvider` presenter. Concurrent
 * calls for the same kind share one prompt and promise; with `cooldownDays`,
 * a recent "Agora não" resolves the current status without showing it.
 *
 * @param presenter The provider's internal presenter.
 * @param kind Which permission.
 * @param options Prompt content, `driver`, `cooldownDays` and `storage`.
 * @param loadDriver Builds the driver when `options.driver` is absent.
 * @returns The resulting status.
 */
export function askWith(
  presenter: ModalsPresenter,
  kind: PermissionKind,
  options: PermissionPromptOptions,
  loadDriver: PermissionDriverLoader,
): Promise<PermissionStatus> {
  const key = `permission:${kind}`;
  const pending = presenter.shared.get(key) as Promise<PermissionStatus> | undefined;
  if (pending) return pending;
  const run = (async (): Promise<PermissionStatus> => {
    const { cooldownDays } = options;
    if (cooldownDays && (await isPromptCoolingDown(cooldownStorage(options.storage), kind, cooldownDays))) {
      const driver = options.driver ?? loadDriver(kind);
      return normalizePermissionResponse(await driver.get()).status;
    }
    return present(presenter, kind, options, loadDriver);
  })();
  const shared = run.finally(() => presenter.shared.delete(key));
  presenter.shared.set(key, shared);
  return shared;
}
