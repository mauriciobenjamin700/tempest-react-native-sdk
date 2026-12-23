import { isValidElement, type ReactNode, useState } from 'react';
import { type KeyDownEvent, View } from 'react-native';

import { ActivityModal } from '../internal/ActivityModal';
import { useStyles } from '../../../hooks/useStyles';
import { TOUR_MESSAGES } from '../../../../services/i18n/messages/tour';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { OverlayBackdrop } from '../internal/OverlayBackdrop';
import { createStyles } from './styles.module';
import { TourCard } from './TourCard';
import { backdropRects } from './tourPosition';
import { resolveTourLabels } from './tourStrings';
import type { TourProps } from './types';
import { useTourLayout } from './useTourLayout';

export type { TourPlacement } from './tourPosition';
export { TourTarget, type TourTargetProps } from './TourTarget';
export type { TourLabels } from './tourStrings';
export type { TourProps, TourStep } from './types';

function plainTextOf(node: ReactNode): string | undefined {
  if (typeof node === 'string' || typeof node === 'number') {
    const text = String(node).trim();
    return text.length > 0 ? text : undefined;
  }
  if (Array.isArray(node)) {
    const joined = node.map(plainTextOf).filter(Boolean).join('');
    return joined.length > 0 ? joined : undefined;
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return plainTextOf(node.props.children);
  }
  return undefined;
}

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
  locale,
  labels,
  spotlightPadding = 4,
  style,
}: TourProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(TOUR_MESSAGES, locale);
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

  const strings = resolveTourLabels(text, labels, { current: current + 1, total: steps.length });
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
  const stepLabel = plainTextOf(step.title) ?? strings.progress;

  return (
    <ActivityModal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      aria-label={stepLabel}
      onRequestClose={onClose}>
      {backdropRects(target, layout.viewport, spotlightPadding).map((rect) => (
        <OverlayBackdrop
          key={`${rect.top}-${rect.left}`}
          testID="tour-backdrop"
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
        label={stepLabel}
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
    </ActivityModal>
  );
}
