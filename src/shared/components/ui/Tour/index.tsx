import { useState } from 'react';
import { type KeyDownEvent, Modal, Pressable, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { createStyles } from './styles.module';
import { TourCard } from './TourCard';
import { backdropRects } from './tourPosition';
import { TOUR_STRINGS } from './tourStrings';
import type { TourProps } from './types';
import { useTourLayout } from './useTourLayout';

export type { TourPlacement } from './tourPosition';
export { TourTarget, type TourTargetProps } from './TourTarget';
export type { TourProps, TourStep } from './types';

/**
 * A guided tour: dim the screen, highlight one {@link TourTarget} at a time
 * and explain it in a card placed next to it.
 *
 * The backdrop is four rectangles around the target (ported `backdropRects`),
 * and a press on them closes the tour. The internal step resets to the first
 * one whenever the tour opens again; on web ArrowLeft/ArrowRight walk it.
 *
 * @example
 * <Tour open={open} steps={[{ target: 'novo-pedido', title: 'Comece aqui', body: 'Todo pedido nasce aqui.' }]} onClose={hide} />
 */
export function Tour({
  steps,
  open,
  onClose,
  onFinish,
  index,
  onIndexChange,
  locale = 'pt-BR',
  spotlightPadding = 4,
  style,
}: TourProps) {
  const styles = useStyles(createStyles);
  const [internal, setInternal] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open && index === undefined) setInternal(0);
  }
  const current = Math.min(index ?? internal, Math.max(0, steps.length - 1));
  const step = steps[current];
  const layout = useTourLayout(open, step?.target, step?.placement);

  if (!open || !step) return null;

  const strings = TOUR_STRINGS[locale];
  const last = current === steps.length - 1;
  const goTo = (next: number): void => {
    if (index === undefined) setInternal(next);
    onIndexChange?.(next);
  };
  const next = (): void => {
    if (!last) {
      goTo(current + 1);
      return;
    }
    onFinish?.();
    onClose();
  };
  const onKeyDown = (event: KeyDownEvent): void => {
    const { key } = event.nativeEvent;
    if (key === 'ArrowRight' && !last) goTo(current + 1);
    if (key === 'ArrowLeft' && current > 0) goTo(current - 1);
  };
  const { target } = layout;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {backdropRects(target, layout.viewport, spotlightPadding).map((rect) => (
        <Pressable
          key={`${rect.top}-${rect.left}`}
          testID="tour-backdrop"
          accessible={false}
          onPress={onClose}
          style={[styles.backdrop, rect]}
        />
      ))}
      {target ? (
        <View
          testID="tour-spotlight"
          pointerEvents="none"
          style={[
            styles.spotlight,
            {
              top: target.top - spotlightPadding,
              left: target.left - spotlightPadding,
              width: target.width + spotlightPadding * 2,
              height: target.height + spotlightPadding * 2,
            },
          ]}
        />
      ) : null}
      <TourCard
        title={step.title}
        body={step.body}
        current={current}
        total={steps.length}
        strings={strings}
        top={layout.position.top}
        left={layout.position.left}
        style={style}
        onLayout={layout.onCardLayout}
        onClose={onClose}
        onBack={() => goTo(current - 1)}
        onNext={next}
        onKeyDown={onKeyDown}
      />
    </Modal>
  );
}
