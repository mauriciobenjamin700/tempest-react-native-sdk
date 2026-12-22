import { Image, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { useSourceFailure } from '../internal/useSourceFailure';
import { ThemedText } from '../ThemedText';
import { createStyles, statusColor } from './styles.module';

/** Diameter step: `xs` 24, `sm` 32, `md` 44, `lg` 64, `xl` 80. */
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
/** Presence shown by the corner dot: `online` (success), `offline` (muted), `busy` (danger). */
export type AvatarStatus = 'online' | 'offline' | 'busy';

/**
 * Props of {@link Avatar}. Same API as the web SDK `AvatarProps` (`src`,
 * `alt`, `name`, `size`, `status`).
 *
 * Platform divergences: `onClick` → `onPress`; `className` → `style`; the
 * `md` and `lg` diameters keep the original native 44/64 (web 40/56); `uri`
 * is the original native name of `src`, kept as a deprecated alias.
 */
export type AvatarProps = {
  /** Image URL. When missing or failing to load, the initials of `name` are shown. */
  src?: string;
  /** @deprecated Use `src` (web SDK and `AvatarGroupItem` name). `src` wins when both are set. */
  uri?: string;
  /** Accessible name; wins over `name`. */
  alt?: string;
  /** Person's name: source of the initials and of the accessible name. */
  name?: string;
  /** Diameter. Default `'md'`. */
  size?: AvatarSize;
  /** Corner presence dot, hidden from screen readers (put the status in `alt` if it matters). */
  status?: AvatarStatus;
  /** Makes the avatar a button (`accessibilityRole="button"`). */
  onPress?: () => void;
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
 * Round user picture with an initials fallback. When `src` is missing or fails
 * to load, the initials are shown instead; changing `src` resets the failure
 * state and retries loading. The container is one `accessible` image (a
 * button with `onPress`) named after `alt`, else `name`, falling back to
 * `'Avatar'` when blank, so screen readers focus the whole avatar instead of
 * reading the initials text.
 *
 * @example
 * <Avatar src={user.photo} name={user.name} size="lg" status="online" onPress={openProfile} />
 */
export function Avatar({ src, uri, alt, name, size = 'md', status, onPress, style, testID }: AvatarProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const source = src ?? uri;
  const [failed, markFailed] = useSourceFailure(source);
  const showImage = Boolean(source?.trim()) && !failed;
  const accessibleName = alt?.trim() || name?.trim() || 'Avatar';
  const Root = onPress ? Pressable : View;

  const avatar = (
    <Root
      testID={testID}
      accessible
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={accessibleName}
      onPress={onPress}
      style={[styles.base, styles[`size_${size}`], style]}>
      {showImage ? (
        <Image
          testID={testID ? `${testID}-image` : 'avatar-image'}
          source={{ uri: source }}
          style={styles.image}
          resizeMode="cover"
          onError={markFailed}
        />
      ) : (
        <ThemedText style={[styles.initials, styles[`initials_${size}`]]}>
          {getInitials(name)}
        </ThemedText>
      )}
    </Root>
  );

  if (!status) {
    return avatar;
  }
  return (
    <View style={styles.statusWrap}>
      {avatar}
      <View
        testID={testID ? `${testID}-status` : 'avatar-status'}
        aria-hidden
        style={[styles.dot, { backgroundColor: statusColor(theme, status) }]}
      />
    </View>
  );
}
