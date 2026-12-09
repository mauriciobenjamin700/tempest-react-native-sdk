import { type PropsWithChildren, useMemo } from 'react';
import { View } from 'react-native';

import { Card, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type SettingsSectionProps = PropsWithChildren<{
  title: string;
}>;

export function SettingsSection({ title, children }: SettingsSectionProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.wrapper}>
      <ThemedText
        type="caption"
        themeColor="textMuted"
        style={styles.sectionTitle}>
        {title}
      </ThemedText>
      <Card variant="elevated" padding="none" style={styles.card}>
        {children}
      </Card>
    </View>
  );
}
