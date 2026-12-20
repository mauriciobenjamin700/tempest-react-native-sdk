import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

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
 * Props for {@link ProfilePage}, mirroring `tempest-react-sdk#927`.
 */
export interface ProfilePageProps {
  /** User data displayed in the header. */
  user: ProfileUser;
  /** Optional grouped sections below the header. */
  sections?: ProfileSection[];
  /** Handler for the "Editar perfil" action. */
  onEdit?: () => void;
  /** Label for the edit button. Defaults to `"Editar perfil"`. */
  editLabel?: string;
  /** Handler for signing out. */
  onSignOut?: () => void;
  /** Label for the sign-out button. Defaults to `"Sair"`. */
  signOutLabel?: string;
  /** Show a `ConfirmDialog` before invoking `onSignOut`. Defaults to `true`. */
  confirmSignOut?: boolean;
  /** Title of the sign-out confirmation dialog. */
  signOutTitle?: string;
  /** Description of the sign-out confirmation dialog. */
  signOutDescription?: string;
  /** Confirm button label inside the dialog. */
  signOutConfirmLabel?: string;
  /** Cancel button label inside the dialog. */
  signOutCancelLabel?: string;
  /** Style applied to the outer `ScreenLayout`. */
  style?: StyleProp<ViewStyle>;
}
