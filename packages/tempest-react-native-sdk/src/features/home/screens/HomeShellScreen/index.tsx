import { View } from 'react-native';

import { ScreenLayout } from '../../../../layouts/ScreenLayout';
import { HOME_SHELL_MESSAGES } from '../../../../services/i18n/messages/homeShell';
import { formatMessage } from '../../../../services/i18n/tempestLocale';
import { useTempestText } from '../../../../services/i18n/useTempestText';
import { Avatar } from '../../../../shared/components/ui/Avatar';
import { Badge } from '../../../../shared/components/ui/Badge';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';
import { useUserPreferences } from '../../../../store/preferences';

import { QuickActionCard } from '../../components/QuickActionCard';
import type { HomeShellScreenProps } from '../../types';
import { createStyles } from './styles.module';

/**
 * Home template: avatar and greeting of the stored profile, an optional app
 * badge (`appName`), an optional quick-actions grid and free content below.
 * The name and photo come from `useUserPreferences().userProfile`, so mount it
 * under `UserPreferencesProvider` (included in `AppProviders`). Renders inside
 * a scrolling `ScreenLayout`.
 *
 * @param props - {@link HomeShellScreenProps}.
 * @returns The screen.
 *
 * @example
 * <HomeShellScreen
 *   appName="Frota"
 *   quickActions={[{ id: 'trip', title: 'Nova viagem', icon: <Icon name="plus" />, onPress: startTrip }]}
 * />
 */
export function HomeShellScreen({
  appName,
  subtitle,
  greetingLabel,
  quickActionsLabel,
  locale,
  quickActions,
  headerRight,
  children,
}: HomeShellScreenProps) {
  const text = useTempestText(HOME_SHELL_MESSAGES, locale);
  const resolvedSubtitle = subtitle ?? text.t('tempest.homeShell.subtitle');
  const { userProfile } = useUserPreferences();
  const styles = useStyles(createStyles);

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.headerRow}>
        <View style={styles.greetingGroup}>
          <Avatar
            name={userProfile.displayName}
            uri={userProfile.avatarUri}
            size="lg"
          />
          <View style={styles.greetingText}>
            {appName ? (
              <View style={styles.badgeRow}>
                <Badge label={appName} tone="accent" />
              </View>
            ) : null}
            <ThemedText type="subtitle" numberOfLines={1}>
              {greetingLabel !== undefined
                ? formatMessage(greetingLabel, { name: userProfile.displayName })
                : text.t('tempest.homeShell.greeting', { name: userProfile.displayName })}
            </ThemedText>
            {resolvedSubtitle ? (
              <ThemedText type="small" themeColor="textSecondary">
                {resolvedSubtitle}
              </ThemedText>
            ) : null}
          </View>
        </View>

        {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
      </View>

      {quickActions && quickActions.length > 0 ? (
        <View style={styles.actionsSection}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.sectionLabel}>
            {quickActionsLabel ?? text.t('tempest.homeShell.quickActions')}
          </ThemedText>
          <View style={styles.actionsGrid}>
            {quickActions.map((action) => (
              <QuickActionCard
                key={action.id}
                title={action.title}
                subtitle={action.subtitle}
                badge={action.badge}
                icon={action.icon}
                onPress={action.onPress}
              />
            ))}
          </View>
        </View>
      ) : null}

      {children ? <View style={styles.childrenSection}>{children}</View> : null}
    </ScreenLayout>
  );
}
