import { type ReactNode, useRef } from 'react';
import {
  Platform,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { type TempestLocale, useTempestLocale } from '../../../../services/i18n/useTempestText';

import { formatMessage, pickMessages } from '../internal/messages';
import { useControllableState } from '../internal/useControllableState';
import { CarouselArrows, CarouselDots } from './CarouselControls';
import { type CarouselNode, CarouselSlide } from './CarouselSlide';
import { CAROUSEL_MESSAGES } from './messages';
import { createStyles } from './styles.module';
import { useCarouselKeyboard } from './useCarouselKeyboard';
import { useCarouselScroll } from './useCarouselScroll';

/**
 * Props of {@link Carousel}. Mirrors the web SDK `CarouselProps`.
 *
 * Platform divergences: on Android and iOS the track is a paging
 * `ScrollView`, so a settled swipe also updates the index. On web the track
 * keeps `overflowX: 'hidden'` (without `scrollEnabled={false}`, so vertical
 * touch scrolling on mobile browsers still scrolls the page). HTML attributes
 * become `style`; Arrow Left/Right on the focused region work on web, the only
 * platform where the region is focusable (so it never groups the arrows and
 * dots into one element for TalkBack/VoiceOver); extra `locale` prop.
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
  /** Language of the labels (`en`/`en-*` English, else PT-BR). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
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
  const text = pickMessages(CAROUSEL_MESSAGES, useTempestLocale(locale));
  const count = children.length;
  const [current, setCurrent] = useControllableState(index, defaultIndex, onIndexChange);
  const safeCurrent = count > 0 ? Math.max(0, Math.min(current, count - 1)) : 0;
  const isWeb = Platform.OS === 'web';

  const goTo = (next: number): void => {
    let target = next;
    if (target < 0) target = loop ? count - 1 : 0;
    else if (target >= count) target = loop ? 0 : count - 1;
    if (target !== safeCurrent) setCurrent(target);
  };
  const regionRef = useRef<CarouselNode | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scroll = useCarouselScroll(scrollRef, safeCurrent, goTo);
  const onKeyDown = useCarouselKeyboard(
    () => goTo(safeCurrent - 1),
    () => goTo(safeCurrent + 1)
  );
  const webTrackStyle = isWeb ? ({ overflowX: 'hidden' } as ViewStyle) : undefined;

  return (
    <View
      ref={(node) => {
        regionRef.current = node as CarouselNode | null;
      }}
      role="region"
      accessibilityLabel={text.carousel}
      focusable={isWeb}
      onKeyDown={isWeb ? onKeyDown : undefined}
      style={[styles.root, style]}>
      <View testID="carousel-viewport" style={styles.viewport} onLayout={scroll.onLayout}>
        <ScrollView
          ref={scrollRef}
          testID="carousel-track"
          horizontal
          pagingEnabled
          style={webTrackStyle}
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={scroll.onScrollBeginDrag}
          onMomentumScrollEnd={scroll.onMomentumScrollEnd}>
          {children.map((slide, slideIndex) => (
            <CarouselSlide
              key={slideIndex}
              slide={slide}
              label={formatMessage(text.position, { index: slideIndex + 1, count })}
              hidden={slideIndex !== safeCurrent}
              width={scroll.width}
              regionRef={regionRef}
            />
          ))}
        </ScrollView>
        {showArrows && count > 1 ? (
          <CarouselArrows
            previousLabel={text.previous}
            nextLabel={text.next}
            prevDisabled={!loop && safeCurrent <= 0}
            nextDisabled={!loop && safeCurrent >= count - 1}
            onPrev={() => goTo(safeCurrent - 1)}
            onNext={() => goTo(safeCurrent + 1)}
          />
        ) : null}
      </View>
      {showDots && count > 1 ? (
        <CarouselDots
          count={count}
          current={safeCurrent}
          label={text.slides}
          goToLabel={text.goTo}
          onSelect={goTo}
        />
      ) : null}
    </View>
  );
}
