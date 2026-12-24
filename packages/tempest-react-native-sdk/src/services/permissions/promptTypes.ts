import type { ReactNode } from 'react';

import type { StorageAdapter } from '../../storage/types';
import type { TempestLocale } from '../i18n/tempestLocale';

import type { PermissionDriver, PermissionKind, PermissionStatus } from './types';

/** Texts of the `PermissionPrompt` buttons; each wins over the catalog. */
export type PermissionPromptLabels = {
  /** Default: `tempest.permission.allow` ("Permitir"). */
  allow: string;
  /** Default: `tempest.permission.notNow` ("Agora não"). */
  notNow: string;
  /** Default: `tempest.permission.settings` ("Abrir ajustes"). */
  settings: string;
};

/**
 * How a prompt ended:
 *
 * - `already`: the permission was granted before the prompt showed.
 * - `system`: the user pressed "Permitir" and the system dialog answered.
 * - `dismissed`: "Agora não", the backdrop, the back button or `Escape`; the
 *   system dialog was not shown.
 * - `settings`: the permission was granted in the system settings and read
 *   again when the app returned to the foreground.
 */
export type PermissionPromptOutcome = 'already' | 'system' | 'dismissed' | 'settings';

/** Visual content of a prompt, shared by the component props and `ask` options. */
export type PermissionPromptContent = {
  /** `"sheet"` slides up from the bottom (`Drawer`), `"dialog"` is a centered `Modal`. Default `"sheet"`. */
  presentation?: 'dialog' | 'sheet';
  /** Illustration above the title. Default: the permission's built-in icon in a tinted badge. */
  icon?: ReactNode;
  /** Heading. Default: `tempest.permission.<permission>.title`. */
  title?: string;
  /**
   * Why the app needs it. Default: `tempest.permission.<permission>.rationale`,
   * or `.denied` in the blocked variant.
   */
  rationale?: string;
  /** Button texts. */
  labels?: Partial<PermissionPromptLabels>;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /**
   * Reads and requests the permission. Default: the Expo module of
   * `permission`, loaded on demand. Pass one to run setup before the system
   * dialog or to drive the prompt without a native module.
   */
  driver?: PermissionDriver;
};

/** Props of `PermissionPrompt`. */
export type PermissionPromptProps = PermissionPromptContent & {
  /** Which system permission to pre-ask for. */
  permission: PermissionKind;
  /**
   * Starts a prompt cycle: the status is read first, and the prompt shows only
   * when the permission is not granted yet.
   */
  open: boolean;
  /** Called after every cycle ends (after `onResult`/`onError`). Set `open` to `false` here. */
  onClose: () => void;
  /** Called once per cycle with the status and how the cycle ended. */
  onResult?: (status: PermissionStatus, outcome: PermissionPromptOutcome) => void;
  /** Called when the status cannot be read or requested (e.g. the peer is missing). */
  onError?: (error: Error) => void;
  testID?: string;
};

/** Options of `ask` (from `usePermissionPrompt`). */
export type PermissionPromptOptions = PermissionPromptContent & {
  /**
   * After "Agora não", resolve without showing the prompt for this many days
   * (the current status: `"undetermined"` or `"denied"`). Off by default.
   */
  cooldownDays?: number;
  /** Where the dismissal is kept for `cooldownDays`. Default: AsyncStorage, else memory. */
  storage?: StorageAdapter;
};

/**
 * Shows the pre-permission prompt for `kind` and resolves the resulting
 * status. Returned by `usePermissionPrompt`.
 */
export type PermissionAsk = (kind: PermissionKind, options?: PermissionPromptOptions) => Promise<PermissionStatus>;

/**
 * How an integration (push, geolocation, recorder, camera) opts into the
 * prompt in code with no React context: the `ask` from
 * `usePermissionPrompt`, alone or with prompt options.
 */
export type PermissionPromptGate = PermissionAsk | (PermissionPromptOptions & { ask: PermissionAsk });

/**
 * How a hook integration opts into the prompt: `true` for the default texts,
 * or the prompt options. The hook takes `ask` from the nearest `ModalsProvider`.
 */
export type PermissionPromptSetting = boolean | PermissionPromptOptions;
