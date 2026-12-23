import type { ReactNode } from 'react';

import type { TempestLocale } from '../../../services/i18n/tempestLocale';

/** One tile of the `HomeShellScreen` quick-actions grid, rendered by `QuickActionCard`. */
export type HomeQuickAction = {
  /** Stable key of the tile in the grid. */
  id: string;
  /** Tile title (up to two lines), also the accessible name when pressable. */
  title: string;
  /** Second text (up to two lines) under the title. Hidden when empty. */
  subtitle?: string;
  /** Accent `Badge` in the tile's top-right corner. Hidden when empty. */
  badge?: string;
  /** Node in the tile's top-left corner, e.g. an `<Icon>`. */
  icon?: ReactNode;
  /** Makes the tile a button. Without it the tile is static. */
  onPress?: () => void;
};

/** Props of `HomeShellScreen`. */
export type HomeShellScreenProps = {
  /** Badge over the greeting. Without it (or with `''`) no badge is drawn. */
  appName?: string;
  /** Text under the greeting. Default: `tempest.homeShell.subtitle`; `''` hides it. */
  subtitle?: string;
  /** Greeting template, `{name}` filled with the display name. Default: `tempest.homeShell.greeting` ("Olá, {name}"). */
  greetingLabel?: string;
  /** Heading of the quick actions. Default: `tempest.homeShell.quickActions` ("Ações rápidas"). */
  quickActionsLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Tiles of the quick-actions grid. Empty or omitted hides the section and its heading. */
  quickActions?: HomeQuickAction[];
  /** Node at the right of the greeting row, e.g. a notifications button. */
  headerRight?: ReactNode;
  /** Free content below the quick actions. */
  children?: ReactNode;
};
