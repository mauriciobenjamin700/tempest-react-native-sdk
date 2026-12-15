import { type ReactNode, useRef } from 'react';
import {
  type KeyDownEvent,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import { formatMessage, pickMessages } from '../internal/messages';
import { useControllableState } from '../internal/useControllableState';
import { CarouselArrows, CarouselDots } from './CarouselControls';
import { CAROUSEL_MESSAGES } from './messages';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';
import { useCarouselScroll } from './useCarouselScroll';

/**
 * Props of {@link Carousel}. Mirrors the web SDK `CarouselProps`.
 *
 * Platform divergences: on Android and iOS the track is a paging
 * `ScrollView`, so a settled swipe also updates the index. On web it does not
 * scroll, as in the web SDK (react-native-web never reports where a DOM
 * scroll settled, so a swipe would desync the index). HTML attributes become
 * `style`; Arrow Left/Right on the focused region work on web, the only
 * platform where the region is focusable (so it never groups the arrows and
 * dots into one element for TalkBack/VoiceOver). The extra `locale` prop picks the labels (PT-BR default, English for `en`).
 */
export type CarouselProps = {
  /** Slides — one visible at a time. */
  children: ReactNode[];
  /** Wrap around at the ends instead of stopping. Default `false`. */
  loop?: boolean;
  /** Show prev/next arrow buttons. Default `true`. */
  showArrows?: boolean;
  /** Show dot indicators. Default `true`. */
  showDots?: boolean;
  /** Controlled active index. */
  index?: number;
  /** Initial index for uncontrolled use. Default `0`. */
  defaultIndex?: number;
  /** Called whenever the active index changes. */
  onIndexChange?: (index: number) => void;
  /** Language of the labels. Default `'pt-BR'`. Native-only addition. */
  locale?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Horizontal content slider showing one slide at a time, with prev/next
 * arrows (disabled at the ends unless `loop`) and dot indicators.
 *
 * @example
 * <Carousel loop>
 *   <Image source={a} />
 *   <Image source={b} />
 * </Carousel>
 */
export function Carousel({
  children,
  loop = false,
  showArrows = true,
  showDots = true,
  index,
  defaultIndex = 0,
  onIndexChange,
  locale,
  style,
}: CarouselProps) {
  const styles = useStyles(createStyles);
  const text = pickMessages(CAROUSEL_MESSAGES, locale);
  const count = children.length;
  const [current, setCurrent] = useControllableState(index, defaultIndex, onIndexChange);

  const goTo = (next: number): void => {
    let target = next;
    if (target < 0) target = loop ? count - 1 : 0;
    else if (target >= count) target = loop ? 0 : count - 1;
    if (target !== current) setCurrent(target);
  };
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scroll = useCarouselScroll(scrollRef, current, goTo);
  const onKeyDown = (event: KeyDownEvent): void => {
    const { key } = event.nativeEvent;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
    event.preventDefault();
    goTo(current + (key === 'ArrowRight' ? 1 : -1));
  };

  return (
    <View
      role="region"
      accessibilityLabel={text.carousel}
      focusable={Platform.OS === 'web'}
      onKeyDown={Platform.OS === 'web' ? onKeyDown : undefined}
      style={[styles.root, style]}>
      <View testID="carousel-viewport" style={styles.viewport} onLayout={scroll.onLayout}>
        <ScrollView
          ref={scrollRef}
          testID="carousel-track"
          horizontal
          pagingEnabled
          scrollEnabled={Platform.OS !== 'web'}
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={scroll.onScrollBeginDrag}
          onMomentumScrollEnd={scroll.onMomentumScrollEnd}>
          {children.map((slide, slideIndex) => (
            <View
              key={slideIndex}
              role="group"
              accessibilityLabel={formatMessage(text.position, {
                index: slideIndex + 1,
                count,
              })}
              aria-hidden={slideIndex !== current}
              style={[styles.slide, scroll.width > 0 && { width: scroll.width }]}>
              {renderTextChildren(slide, (text) => (
                <ThemedText>{text}</ThemedText>
              ))}
            </View>
          ))}
        </ScrollView>
        {showArrows && count > 1 ? (
          <CarouselArrows
            previousLabel={text.previous}
            nextLabel={text.next}
            prevDisabled={!loop && current <= 0}
            nextDisabled={!loop && current >= count - 1}
            onPrev={() => goTo(current - 1)}
            onNext={() => goTo(current + 1)}
          />
        ) : null}
      </View>
      {showDots && count > 1 ? (
        <CarouselDots
          count={count}
          current={current}
          label={text.slides}
          goToLabel={text.goTo}
          onSelect={goTo}
        />
      ) : null}
    </View>
  );
}
