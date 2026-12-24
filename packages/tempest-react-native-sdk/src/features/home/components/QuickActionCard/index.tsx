import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { Badge } from '../../../../shared/components/ui/Badge';
import { Card } from '../../../../shared/components/ui/Card';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';

import type { HomeQuickAction } from '../../types';
import { createStyles } from './styles.module';

/** Props of {@link QuickActionCard}: a {@link HomeQuickAction} without its `id`. */
export type QuickActionCardProps = Omit<HomeQuickAction, 'id'> & {
  /** Style of the outer wrapper (sizes the tile inside a grid). */
  style?: StyleProp<ViewStyle>;
  /** Test id of the outer `View`/`Pressable`. */
  testID?: string;
};

/**
 * An elevated `Card` tile with an optional icon and badge row, a title and a
 * subtitle (two lines each). With `onPress` it is a `Pressable` button named
 * by its title that dims while pressed; without it, a static tile. The grid
 * of `HomeShellScreen` is made of these.
 *
 * @param props - {@link QuickActionCardProps}.
 * @returns The tile.
 *
 * @example
 * <QuickActionCard title="Nova viagem" subtitle="Começar agora" icon={<Icon name="plus" />} onPress={startTrip} />
 */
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
