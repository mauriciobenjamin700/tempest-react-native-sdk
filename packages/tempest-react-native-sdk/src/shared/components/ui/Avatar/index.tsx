import { Image, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { useSourceFailure } from '../internal/useSourceFailure';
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
 * Round user picture with an initials fallback. When `uri` is missing or fails
 * to load, the initials are shown instead; changing `uri` resets the failure
 * state and retries loading. The container is one `accessible` image named
 * after `name` (falling back to `'Avatar'` when blank), so screen readers
 * focus the whole avatar instead of reading the initials text.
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
  const [failed, markFailed] = useSourceFailure(uri);
  const showImage = Boolean(uri?.trim()) && !failed;
  const accessibleName = name?.trim() || 'Avatar';

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibleName}
      style={[styles.base, styles[`size_${size}`], style]}>
      {showImage ? (
        <Image
          testID={testID ? `${testID}-image` : 'avatar-image'}
          source={{ uri }}
          style={styles.image}
          resizeMode="cover"
          onError={markFailed}
        />
      ) : (
        <ThemedText style={[styles.initials, styles[`initials_${size}`]]}>
          {getInitials(name)}
        </ThemedText>
      )}
    </View>
  );
}
