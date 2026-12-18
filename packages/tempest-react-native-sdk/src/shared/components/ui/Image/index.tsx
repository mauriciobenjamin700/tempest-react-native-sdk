import { Image as ExpoImage, type ImageProps as ExpoImageProps } from 'expo-image';
import { Platform } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { useSourceFailure } from '../internal/useSourceFailure';
import { createStyles } from './styles.module';

/**
 * Props of {@link Image}. Mirrors the web SDK `ImageProps` (`src`, `fallback`,
 * `alt`, `lazy`) on top of the `expo-image` props, so `placeholder`,
 * `contentFit`, `transition` and friends are available too.
 */
export type ImageProps = Omit<ExpoImageProps, 'source' | 'alt' | 'accessibilityLabel'> & {
  /** Primary image source URL. */
  src: string;
  /** Fallback source swapped in once if the primary `src` fails to load. */
  fallback?: string;
  /** Alternative text describing the image (required for accessibility). */
  alt: string;
  /** When `true` (default) the web build uses `loading="lazy"`; otherwise loads eagerly. */
  lazy?: boolean;
};

/**
 * Image with lazy loading and a one-shot fallback, rendered with `expo-image`
 * (disk/memory cache, `placeholder`, `contentFit`) on Android, iOS and web.
 *
 * On the first load error, or when `src` is null or blank, the source is swapped
 * to `fallback` (when provided and different from `src`). Failure state is
 * tracked per `src` via {@link useSourceFailure} and cleared during render
 * whenever `src` changes, so a failing fallback cannot loop `onError` and every
 * new `src` gets a fresh attempt.
 *
 * Pass `alt=""` for decorative images: on native platforms `accessible` is set
 * to `false` with no role, hiding the image from screen readers; on web it
 * renders `<img alt="">`. `alt` is forwarded through `accessibilityLabel`
 * because `expo-image` on web only passes `accessibilityLabel` to the final
 * `<img>` element (`alt` only reaches the placeholder), and `accessibilityRole`
 * is omitted on web so the wrapper does not become an unnamed `role="img"`.
 *
 * Divergences from the web SDK: `className` becomes `style`; `onError`
 * receives the `expo-image` `{ error }` payload instead of a DOM event; `lazy`
 * only affects web, because native platforms load on mount. Native images have
 * no intrinsic size until loaded, so give `style` a width and height (or wrap
 * the image in `AspectRatio`).
 *
 * @example
 * <Image src={user.photo} fallback={DEFAULT_PHOTO} alt="Foto de perfil" style={{ width: 96, height: 96 }} />
 */
export function Image({
  src,
  fallback,
  alt,
  lazy = true,
  onError,
  style,
  ...rest
}: ImageProps) {
  const styles = useStyles(createStyles);
  const [failed, markFailed] = useSourceFailure(src);
  const isBlank = !src?.trim();
  const hasFallback = Boolean(fallback) && src !== fallback;
  const currentSrc = (failed || isBlank) && hasFallback ? (fallback as string) : src;
  const isDecorative = alt === '';

  return (
    <ExpoImage
      source={{ uri: currentSrc }}
      accessibilityLabel={alt}
      accessible={!isDecorative}
      accessibilityRole={Platform.OS !== 'web' && !isDecorative ? 'image' : undefined}
      loading={lazy ? 'lazy' : 'eager'}
      style={[styles.image, style]}
      onError={(event) => {
        if (hasFallback && !failed) {
          markFailed();
        }
        onError?.(event);
      }}
      {...rest}
    />
  );
}
