import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../services/i18n/tempestLocale';

/** User summary rendered in the {@link ProfilePage} header. */
export interface ProfileUser {
  name: string;
  email?: string;
  avatarUrl?: string;
  subtitle?: string;
}

/** One row inside a {@link ProfileSection}. */
export interface ProfileSectionItem {
  id: string;
  label: string;
  subtitle?: string;
  value?: string;
  icon?: ReactNode;
  onPress?: () => void;
}

/** Grouped list of actions or account metadata shown on {@link ProfilePage}. */
export interface ProfileSection {
  title?: string;
  items: ProfileSectionItem[];
}

/**
 * Props for {@link ProfilePage}, mirroring `tempest-react-sdk#927`;
 * `locale` is a native addition.
 */
export interface ProfilePageProps {
  /** User data displayed in the header. */
  user: ProfileUser;
  /** Optional grouped sections below the header. */
  sections?: ProfileSection[];
  /** Handler for the "Editar perfil" action. */
  onEdit?: () => void;
  /** Label for the edit button. Default: `tempest.profilePage.edit` ("Editar perfil"). */
  editLabel?: string;
  /** Handler for signing out. */
  onSignOut?: () => void;
  /** Label for the sign-out button. Default: `tempest.profilePage.signOut` ("Sair"). */
  signOutLabel?: string;
  /** Show a `ConfirmDialog` before invoking `onSignOut`. Defaults to `true`. */
  confirmSignOut?: boolean;
  /** Title of the sign-out confirmation dialog. Default: `tempest.profilePage.signOutTitle`. */
  signOutTitle?: string;
  /** Description of the sign-out confirmation dialog. Default: `tempest.profilePage.signOutDescription`. */
  signOutDescription?: string;
  /** Confirm button label inside the dialog. Default: the sign-out label. */
  signOutConfirmLabel?: string;
  /** Cancel button label inside the dialog. Default: `tempest.confirmDialog.cancel` ("Cancelar"). */
  signOutCancelLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
