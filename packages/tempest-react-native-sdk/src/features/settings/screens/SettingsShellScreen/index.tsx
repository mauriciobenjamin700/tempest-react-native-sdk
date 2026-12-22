import { useState } from 'react';
import { View } from 'react-native';

import { ScreenLayout } from '../../../../layouts/ScreenLayout';
import { SETTINGS_SHELL_MESSAGES } from '../../../../services/i18n/messages/settings';
import { useTempestText } from '../../../../services/i18n/useTempestText';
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
import type { SettingsShellLabels, SettingsShellScreenProps } from './types';

export type { SettingsShellLabels, SettingsShellScreenProps } from './types';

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
  title,
  subtitle,
  appVersion = '1.0.0',
  extraSections,
  onReplayOnboarding,
  footerNote,
  labels,
  locale,
}: SettingsShellScreenProps) {
  const text = useTempestText(SETTINGS_SHELL_MESSAGES, locale);
  const label = (key: keyof SettingsShellLabels): string => labels?.[key] ?? text.t(`tempest.settingsShell.${key}`);
  const resolvedSubtitle = subtitle ?? text.t('tempest.settingsShell.subtitle');
  const themeOptions: SegmentedControlOption<ThemePreference>[] = [
    { value: 'light', label: label('themeLight') },
    { value: 'dark', label: label('themeDark') },
    { value: 'system', label: label('themeSystem') },
  ];
  const { userProfile, themePreference, setThemePreference, resetOnboarding } =
    useUserPreferences();
  const styles = useStyles(createStyles);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [themeError, setThemeError] = useState(false);
  const [replayError, setReplayError] = useState(false);

  const handleThemeChange = (next: ThemePreference) => {
    setThemeError(false);
    setThemePreference(next).catch(() => setThemeError(true));
  };

  const handleReplayOnboarding = () => {
    setReplayError(false);
    resetOnboarding().then(
      () => onReplayOnboarding?.(),
      () => setReplayError(true)
    );
  };

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.header}>
        <ThemedText type="title">{title ?? text.t('tempest.settingsShell.title')}</ThemedText>
        {resolvedSubtitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {resolvedSubtitle}
          </ThemedText>
        ) : null}
      </View>

      <UserProfileCard
        profile={userProfile}
        onPress={() => setIsEditProfileOpen(true)}
        locale={locale}
      />

      <ListSection title={label('appearance')}>
        <View style={styles.themePickerContainer}>
          <ThemedText type="smallBold">{label('theme')}</ThemedText>
          <SegmentedControl
            options={themeOptions}
            value={themePreference}
            onChange={handleThemeChange}
          />
          <ErrorText>{themeError ? label('themeError') : undefined}</ErrorText>
        </View>
      </ListSection>

      {extraSections}

      <ListSection title={label('app')}>
        <ListTile
          title={label('replay')}
          subtitle={label('replayHint')}
          showChevron
          onPress={handleReplayOnboarding}
        />
        <Divider spacing="none" />
        <ListTile title={label('version')} value={formatVersion(appVersion)} />
      </ListSection>
      <ErrorText>{replayError ? label('replayError') : undefined}</ErrorText>

      {footerNote ? (
        <ThemedText type="caption" themeColor="textMuted" style={styles.footerNote}>
          {footerNote}
        </ThemedText>
      ) : null}

      <EditProfileModal
        visible={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        locale={locale}
      />
    </ScreenLayout>
  );
}
