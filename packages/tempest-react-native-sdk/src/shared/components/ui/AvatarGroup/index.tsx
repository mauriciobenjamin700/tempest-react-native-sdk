import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Avatar, type AvatarSize } from '../Avatar';
import { createStyles } from './styles.module';

/** One participant of the group. */
export type AvatarGroupItem = {
  /** Image URL. Falls back to initials from `name`. */
  src?: string;
  /** Full name: drives the initials and the accessible label. */
  name: string;
};

/**
 * Props of {@link AvatarGroup}. Mirrors the web SDK `AvatarGroupProps`;
 * `className` becomes `style` and `overflowLabel` is added to replace the web
 * i18n catalog key `tempest.avatarGroup.more`.
 */
export type AvatarGroupProps = {
  items: AvatarGroupItem[];
  /** How many avatars to show before collapsing into `+N`. Default `4`. */
  max?: number;
  /** Avatar size. Default `'md'`. Limited to the native `Avatar` sizes (`sm`, `md`, `lg`). */
  size?: AvatarSize;
  /** Accessible name of the group, e.g. `'Participantes'`. */
  label?: string;
  /**
   * Called when the `+N` chip is pressed, a natural hook for "see all
   * participants". Without it the chip is plain text and not focusable.
   */
  onOverflowClick?: () => void;
  /** Builds the accessible name of the `+N` chip. Default `count => 'Mais {count}'`. */
  overflowLabel?: (count: number) => string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const defaultOverflowLabel = (count: number) => `Mais ${count}`;

/**
 * Overlapping row of avatars with a `+N` overflow chip: participants of a
 * meeting, assignees of a task, members of a team.
 *
 * The row is one `role="group"` with a single accessible name and each avatar
 * exposes its name as label, so a screen reader hears one related group
 * instead of unrelated images; the `+N` chip carries the remaining count so
 * the total is never hidden.
 *
 * Divergences from the web SDK: `className` becomes `style`; sizes are the
 * native `Avatar` sizes (`sm | md | lg`, no `xs | xl`); the overflow label is
 * a prop (`overflowLabel`) instead of an i18n catalog key.
 *
 * @example
 * <AvatarGroup label="Participantes" max={3} items={people} onOverflowClick={openAll} />
 */
export function AvatarGroup({
  items,
  max = 4,
  size = 'md',
  label,
  onOverflowClick,
  overflowLabel = defaultOverflowLabel,
  style,
  testID,
}: AvatarGroupProps) {
  const styles = useStyles(createStyles);
  const visible = items.slice(0, Math.max(0, max));
  const overflow = items.length - visible.length;
  const chipStyle = [styles.overflow, styles[`chip_${size}`]];
  const chipText = <Text style={[styles.overflowText, styles[`text_${size}`]]}>+{overflow}</Text>;

  return (
    <View testID={testID} role="group" accessibilityLabel={label} style={[styles.group, style]}>
      {visible.map((item, index) => (
        <View
          key={`${item.name}-${index}`}
          style={[styles.slot, index > 0 && styles[`overlap_${size}`]]}>
          <Avatar uri={item.src} name={item.name} size={size} />
        </View>
      ))}
      {overflow > 0 ? (
        <View style={[styles.slot, visible.length > 0 && styles[`overlap_${size}`]]}>
          {onOverflowClick ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={overflowLabel(overflow)}
              onPress={onOverflowClick}
              style={({ pressed }) => [chipStyle, pressed && styles.overflowPressed]}>
              {chipText}
            </Pressable>
          ) : (
            <View accessible accessibilityLabel={overflowLabel(overflow)} style={chipStyle}>
              {chipText}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}
