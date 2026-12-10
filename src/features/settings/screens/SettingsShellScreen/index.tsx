import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { ScreenLayout } from '@/layouts';
import {
  Divider,
  ListRow,
  ListSection,
  SegmentedControl,
  type SegmentedControlOption,
  ThemedText,
} from '@/shared/components/ui';
import { useStyles } from '@/shared/hooks';
import { useUserPreferences } from '@/store';
import type { ThemePreference } from '@/styles';

import { EditProfileModal } from '../../components/EditProfileModal';
import { UserProfileCard } from '../../components/UserProfileCard';
import { createStyles } from './styles.module';

export type SettingsShellScreenProps = {
  title?: string;
  subtitle?: string;
  appVersion?: string;
  extraSections?: ReactNode;
  onReplayOnboarding?: () => void;
  footerNote?: string;
};

const THEME_OPTIONS: SegmentedControlOption<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
];

const DEFAULT_SUBTITLE = 'Gerencie seu perfil, aparência e preferências do aplicativo.';

function formatVersion(version: string): string {
  return version.startsWith('v') ? version : `v${version}`;
}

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

  const handleReplayOnboarding = async () => {
    await resetOnboarding();
    onReplayOnboarding?.();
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
            onChange={(nextPreference) => {
              void setThemePreference(nextPreference);
            }}
          />
        </View>
      </ListSection>

      {extraSections}

      <ListSection title="Aplicativo">
        <ListRow
          title="Rever apresentação"
          subtitle="Exibir novamente a introdução"
          showChevron
          onPress={() => {
            void handleReplayOnboarding();
          }}
        />
        <Divider spacing="none" />
        <ListRow title="Versão" value={formatVersion(appVersion)} />
      </ListSection>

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
