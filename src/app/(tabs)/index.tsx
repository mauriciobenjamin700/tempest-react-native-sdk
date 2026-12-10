import { Platform, StyleSheet, View } from 'react-native';

import { APP_NAME, BOTTOM_TAB_INSET } from '@/core/constants/app';
import { ScreenLayout } from '@/layouts';
import { Badge, Card, ThemedText } from '@/shared/components/ui';
import { useStyles } from '@/shared/hooks';
import type { AppTheme } from '@/styles';

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    content: {
      paddingTop:
        Platform.OS === 'web' ? theme.spacing.xxxl + theme.spacing.lg : theme.spacing.xl,
      paddingBottom: BOTTOM_TAB_INSET + theme.spacing.xl,
      gap: theme.spacing.xl,
    },
    header: {
      gap: theme.spacing.sm,
      alignItems: 'flex-start',
    },
    card: {
      gap: theme.spacing.sm,
    },
  });
}

export default function HomeScreen() {
  const styles = useStyles(createStyles);

  return (
    <ScreenLayout contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Badge label={APP_NAME} tone="accent" />
        <ThemedText type="title">Tempest SDK — Ready for Component Showcase</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Base UI primitives, theme tokens, storage adapters, and layout shells are ready.
        </ThemedText>
      </View>

      <Card variant="elevated" padding="lg" style={styles.card}>
        <ThemedText type="heading">Next Step</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Use this workspace to design and preview the visual component showcase and navigation
          experience.
        </ThemedText>
      </Card>
    </ScreenLayout>
  );
}
