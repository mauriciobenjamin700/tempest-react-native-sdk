import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import Animated, { Keyframe, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { themedTextWrap } from '@/shared/components/ui/internal/themedTextWrap';
import { renderTextChildren } from '@/shared/utils';

import { REVEAL_DURATION, revealKeyframes, type RevealVariant } from './keyframes';

export type { RevealVariant } from './keyframes';

/** Visual state of a {@link Reveal}, as the web `data-state`. */
export type RevealState = 'static' | 'hidden' | 'shown';

/**
 * Props of {@link Reveal}. Same names as the web SDK.
 *
 * Platform divergences: React Native has no `IntersectionObserver`, so the
 * entrance plays when the element mounts. Inside a `FlatList` items mount as
 * they scroll in, which gives the reveal-on-scroll effect; in a `ScrollView`
 * every child mounts at once. `once`, `threshold` and `rootMargin` are
 * accepted for parity and have no effect; `as` is ignored (there are no
 * intrinsic elements), use `role` instead.
 */
export type RevealProps = ViewProps & {
  as?: string;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  children?: ReactNode;
};

/**
 * Animates content in (fade plus a 24dp travel or a 0.95 scale) with a
 * Reanimated `Keyframe` entering animation, running on the UI thread. Under
 * the OS reduced-motion setting no animation is attached, so the content is
 * simply there; the keyframe also carries `ReduceMotion.System` for a setting
 * changed while it plays. Stagger siblings with `delay={index * 80}`.
 *
 * @example
 * {steps.map((step, index) => (
 *   <Reveal key={step.id} delay={index * 80}><StepCard step={step} /></Reveal>
 * ))}
 */
export function Reveal({
  as: _as,
  variant = 'up',
  delay = 0,
  duration = REVEAL_DURATION,
  once: _once,
  threshold: _threshold,
  rootMargin: _rootMargin,
  children,
  ...props
}: RevealProps) {
  const reduced = useReducedMotion();
  const entering = reduced
    ? undefined
    : new Keyframe(revealKeyframes(variant))
        .duration(duration)
        .delay(delay)
        .reduceMotion(ReduceMotion.System);

  return (
    <Animated.View entering={entering} {...props}>
      {renderTextChildren(children, themedTextWrap)}
    </Animated.View>
  );
}
