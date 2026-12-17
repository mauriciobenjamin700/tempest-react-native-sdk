import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/** Minimal DOM-like node shape for web `inert` and focus management. */
export type CarouselNode = {
  setAttribute?: (name: string, value: string) => void;
  removeAttribute?: (name: string) => void;
  contains?: (other: unknown) => boolean;
  focus?: (options?: { preventScroll?: boolean }) => void;
};

/** Props of {@link CarouselSlide}. */
export type CarouselSlideProps = {
  slide: ReactNode;
  label: string;
  hidden: boolean;
  width: number;
  regionRef: RefObject<CarouselNode | null>;
};

/**
 * One slide of `Carousel`. On web, sets the `inert` attribute when hidden so
 * `Tab` cannot enter off-screen slides, moving focus to the carousel region
 * with `preventScroll: true` first if focus is currently inside the hiding
 * slide.
 *
 * @returns The slide container.
 */
export function CarouselSlide({
  slide,
  label,
  hidden,
  width,
  regionRef,
}: CarouselSlideProps) {
  const styles = useStyles(createStyles);
  const slideRef = useRef<CarouselNode | null>(null);
  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    if (!isWeb) return;
    const node = slideRef.current;
    if (!node) return;
    if (hidden) {
      if (
        typeof document !== 'undefined' &&
        document.activeElement &&
        typeof node.contains === 'function' &&
        node.contains(document.activeElement) &&
        typeof regionRef.current?.focus === 'function'
      ) {
        regionRef.current.focus({ preventScroll: true });
      }
      if (typeof node.setAttribute === 'function') {
        node.setAttribute('inert', '');
      }
    } else if (typeof node.removeAttribute === 'function') {
      node.removeAttribute('inert');
    }
  }, [hidden, isWeb, regionRef]);

  return (
    <View
      ref={(node) => {
        slideRef.current = node as CarouselNode | null;
      }}
      role="group"
      accessibilityLabel={label}
      aria-hidden={hidden}
      style={[styles.slide, width > 0 && { width }]}>
      {renderTextChildren(slide, (text) => (
        <ThemedText>{text}</ThemedText>
      ))}
    </View>
  );
}
