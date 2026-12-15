import { Image, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

export type AvatarSize = 'sm' | 'md' | 'lg';

export type AvatarProps = {
  uri?: string;
  name?: string;
  size?: AvatarSize;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function getInitials(name?: string): string {
  const trimmed = name?.trim();
  if (!trimmed) {
    return '?';
  }

  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0][0].toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Round user picture with an initials fallback. The container is one
 * `accessible` image named after `name` (default `'Avatar'`), so screen
 * readers focus the whole avatar instead of reading the initials text.
 *
 * @example
 * <Avatar uri={user.photo} name={user.name} size="lg" />
 */
export function Avatar({
  uri,
  name,
  size = 'md',
  style,
  testID,
}: AvatarProps) {
  const styles = useStyles(createStyles);
  const hasUri = Boolean(uri?.trim());

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={name ?? 'Avatar'}
      style={[styles.base, styles[`size_${size}`], style]}>
      {hasUri ? (
        <Image
          testID={testID ? `${testID}-image` : 'avatar-image'}
          source={{ uri }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <ThemedText style={[styles.initials, styles[`initials_${size}`]]}>
          {getInitials(name)}
        </ThemedText>
      )}
    </View>
  );
}
