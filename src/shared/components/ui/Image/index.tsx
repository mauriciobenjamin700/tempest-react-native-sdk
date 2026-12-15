import { Image as ExpoImage, type ImageProps as ExpoImageProps } from 'expo-image';
import { useState } from 'react';

import { useStyles } from '@/shared/hooks';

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
 * On the first load error the source is swapped to `fallback` (when provided).
 * The failure is tracked per `src`, so a failing fallback cannot loop the
 * `onError` handler. The failure is cleared whenever `src` changes (reset
 * during render, not in an effect), so every new `src` gets a fresh attempt,
 * including one that failed earlier. When `src === fallback` no swap happens.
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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [trackedSrc, setTrackedSrc] = useState(src);
  if (trackedSrc !== src) {
    setTrackedSrc(src);
    setFailedSrc(null);
  }
  const showFallback = Boolean(fallback) && failedSrc === src && src !== fallback;
  const currentSrc = showFallback ? (fallback as string) : src;

  return (
    <ExpoImage
      source={{ uri: currentSrc }}
      alt={alt}
      accessible
      accessibilityRole="image"
      loading={lazy ? 'lazy' : 'eager'}
      style={[styles.image, style]}
      onError={(event) => {
        if (fallback && failedSrc !== src) {
          setFailedSrc(src);
        }
        onError?.(event);
      }}
      {...rest}
    />
  );
}
