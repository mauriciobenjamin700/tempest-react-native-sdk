import type { ReactNode } from 'react';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

/** Texts of {@link SettingsShellScreen}; each defaults to its `tempest.settingsShell.*` key. */
export type SettingsShellLabels = {
  appearance: string;
  theme: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  app: string;
  replay: string;
  replayHint: string;
  version: string;
  themeError: string;
  replayError: string;
};

/** Props of {@link SettingsShellScreen}. */
export type SettingsShellScreenProps = {
  /** Screen title. Default: `tempest.settingsShell.title` ("Configurações"). */
  title?: string;
  /** Text under the title. Default: `tempest.settingsShell.subtitle`; `''` hides it. */
  subtitle?: string;
  /** Version shown in the "Aplicativo" section (a `v` is prepended). */
  appVersion?: string;
  /** Consumer sections rendered between "Aparência" and "Aplicativo". */
  extraSections?: ReactNode;
  /** Called after the onboarding flag was reset successfully. */
  onReplayOnboarding?: () => void;
  /** Caption at the bottom of the screen. */
  footerNote?: string;
  /** Overrides for the section, theme and error texts; they win over the catalog. */
  labels?: Partial<SettingsShellLabels>;
  /** Language of the built-in texts, handed to the profile card and sheet. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

