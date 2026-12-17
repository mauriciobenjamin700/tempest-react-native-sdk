import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { ScreenLayout } from '../../../../layouts/ScreenLayout';
import { Divider } from '../../../../shared/components/ui/Divider';
import { ErrorText } from '../../../../shared/components/ui/ErrorText';
import { ListTile } from '../../../../shared/components/ui/ListTile';
import { ListSection } from '../../../../shared/components/ui/ListSection';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../../../../shared/components/ui/SegmentedControl';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';
import { useUserPreferences } from '../../../../store/preferences';
import type { ThemePreference } from '../../../../styles/theme';

import { EditProfileModal } from '../../components/EditProfileModal';
import { UserProfileCard } from '../../components/UserProfileCard';
import { createStyles } from './styles.module';

/** Props of {@link SettingsShellScreen}. */
export type SettingsShellScreenProps = {
  /** Screen title. Default `'Configurações'`. */
  title?: string;
  /** Text under the title. */
  subtitle?: string;
  /** Version shown in the "Aplicativo" section (a `v` is prepended). */
  appVersion?: string;
  /** Consumer sections rendered between "Aparência" and "Aplicativo". */
  extraSections?: ReactNode;
  /** Called after the onboarding flag was reset successfully. */
  onReplayOnboarding?: () => void;
  /** Caption at the bottom of the screen. */
  footerNote?: string;
};

const THEME_ERROR = 'Não foi possível salvar o tema.';
const REPLAY_ERROR = 'Não foi possível reiniciar a apresentação.';

const THEME_OPTIONS: SegmentedControlOption<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
];

const DEFAULT_SUBTITLE = 'Gerencie seu perfil, aparência e preferências do aplicativo.';

function formatVersion(version: string): string {
  return version.startsWith('v') ? version : `v${version}`;
}

/**
 * Settings template: profile card with edit sheet, persisted theme picker,
 * consumer sections, onboarding replay and app version.
 *
 * Storage writes can reject (full disk, revoked permission). The preferences
 * store already rolls the optimistic value back; this screen catches the
 * rejection and shows an {@link ErrorText} under the section that failed, and
 * `onReplayOnboarding` only runs when the reset actually persisted.
 */
export function SettingsShellScreen({
  title = 'Configurações',
  subtitle = DEFAULT_SUBTITLE,
  appVersion = '1.0.0',
  extraSections,
  onReplayOnboarding,
  footerNote,
}: SettingsShellScreenProps) {
  const { userProfile, themePreference, setThemePreference, resetOnboarding } =
    useUserPreferences();
  const styles = useStyles(createStyles);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [themeError, setThemeError] = useState<string>();
  const [replayError, setReplayError] = useState<string>();

  const handleThemeChange = (next: ThemePreference) => {
    setThemeError(undefined);
    setThemePreference(next).catch(() => setThemeError(THEME_ERROR));
  };

  const handleReplayOnboarding = () => {
    setReplayError(undefined);
    resetOnboarding().then(
      () => onReplayOnboarding?.(),
      () => setReplayError(REPLAY_ERROR)
    );
  };

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.header}>
        <ThemedText type="title">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>

      <UserProfileCard
        profile={userProfile}
        onPress={() => setIsEditProfileOpen(true)}
      />

      <ListSection title="Aparência">
        <View style={styles.themePickerContainer}>
          <ThemedText type="smallBold">Tema do aplicativo</ThemedText>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={themePreference}
            onChange={handleThemeChange}
          />
          <ErrorText>{themeError}</ErrorText>
        </View>
      </ListSection>

      {extraSections}

      <ListSection title="Aplicativo">
        <ListTile
          title="Rever apresentação"
          subtitle="Exibir novamente a introdução"
          showChevron
          onPress={handleReplayOnboarding}
        />
        <Divider spacing="none" />
        <ListTile title="Versão" value={formatVersion(appVersion)} />
      </ListSection>
      <ErrorText>{replayError}</ErrorText>

      {footerNote ? (
        <ThemedText type="caption" themeColor="textMuted" style={styles.footerNote}>
          {footerNote}
        </ThemedText>
      ) : null}

      <EditProfileModal
        visible={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />
    </ScreenLayout>
  );
}
