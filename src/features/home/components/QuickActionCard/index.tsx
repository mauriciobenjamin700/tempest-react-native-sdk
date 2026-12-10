import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { Badge, Card, ThemedText } from '@/shared/components/ui';
import { useStyles } from '@/shared/hooks';

import type { HomeQuickAction } from '../../types';
import { createStyles } from './styles.module';

export type QuickActionCardProps = Omit<HomeQuickAction, 'id'> & {
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function QuickActionCard({
  title,
  subtitle,
  badge,
  icon,
  onPress,
  style,
  testID,
}: QuickActionCardProps) {
  const styles = useStyles(createStyles);
  const hasTopRow = Boolean(icon || badge);

  const renderCard = (pressed: boolean) => (
    <Card
      variant="elevated"
      padding="md"
      style={[styles.card, pressed && styles.cardPressed]}>
      {hasTopRow ? (
        <View style={styles.topRow}>
          {icon ? <View style={styles.iconContainer}>{icon}</View> : <View />}
          {badge ? <Badge label={badge} tone="accent" /> : null}
        </View>
      ) : null}

      <View style={styles.textBlock}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
    </Card>
  );

  if (!onPress) {
    return (
      <View testID={testID} style={[styles.pressable, style]}>
        {renderCard(false)}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={[styles.pressable, style]}>
      {({ pressed }) => renderCard(pressed)}
    </Pressable>
  );
}
