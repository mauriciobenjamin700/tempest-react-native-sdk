import type { ReactNode } from 'react';

import type { TempestLocale } from '../../../services/i18n/tempestLocale';

export type HomeQuickAction = {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: ReactNode;
  onPress?: () => void;
};

/** Props of `HomeShellScreen`. */
export type HomeShellScreenProps = {
  /** Badge over the greeting. Default `APP_NAME` (`'Tempest SDK'`, the demo brand). */
  appName?: string;
  /** Text under the greeting. Default: `tempest.homeShell.subtitle`; `''` hides it. */
  subtitle?: string;
  /** Greeting template, `{name}` filled with the display name. Default: `tempest.homeShell.greeting` ("Olá, {name}"). */
  greetingLabel?: string;
  /** Heading of the quick actions. Default: `tempest.homeShell.quickActions` ("Ações rápidas"). */
  quickActionsLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  quickActions?: HomeQuickAction[];
  headerRight?: ReactNode;
  children?: ReactNode;
};
