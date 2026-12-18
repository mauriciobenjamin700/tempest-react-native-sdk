import { View } from 'react-native';

import { APP_NAME } from '../../../../core/constants/app';
import { ScreenLayout } from '../../../../layouts/ScreenLayout';
import { Avatar } from '../../../../shared/components/ui/Avatar';
import { Badge } from '../../../../shared/components/ui/Badge';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';
import { useUserPreferences } from '../../../../store/preferences';

import { QuickActionCard } from '../../components/QuickActionCard';
import type { HomeShellScreenProps } from '../../types';
import { createStyles } from './styles.module';

const DEFAULT_SUBTITLE = 'Explore recursos, componentes e preferências do aplicativo.';

export function HomeShellScreen({
  appName = APP_NAME,
  subtitle = DEFAULT_SUBTITLE,
  quickActions,
  headerRight,
  children,
}: HomeShellScreenProps) {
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
            <View style={styles.badgeRow}>
              <Badge label={appName} tone="accent" />
            </View>
            <ThemedText type="subtitle" numberOfLines={1}>
              {`Olá, ${userProfile.displayName}`}
            </ThemedText>
            {subtitle ? (
              <ThemedText type="small" themeColor="textSecondary">
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
        </View>

        {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
      </View>

      {quickActions && quickActions.length > 0 ? (
        <View style={styles.actionsSection}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.sectionLabel}>
            Ações rápidas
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
