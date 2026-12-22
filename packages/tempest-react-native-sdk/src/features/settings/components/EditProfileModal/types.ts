import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

/** Texts of {@link EditProfileModal}; each defaults to its `tempest.editProfile.*` key. */
export type EditProfileLabels = {
  title: string;
  subtitle: string;
  cancel: string;
  save: string;
  name: string;
  namePlaceholder: string;
  nameRequired: string;
  email: string;
  emailPlaceholder: string;
  saveError: string;
};

/** Props of {@link EditProfileModal}. */
export type EditProfileModalProps = {
  visible: boolean;
  onClose: () => void;
  /** Overrides for the built-in texts; they win over the catalog. */
  labels?: Partial<EditProfileLabels>;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};
