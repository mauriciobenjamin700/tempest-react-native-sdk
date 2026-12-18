import { Easing } from 'react-native-reanimated';

/** Direction the content travels from, or `'fade'` / `'scale'` for no travel. */
export type RevealVariant = 'fade' | 'up' | 'down' | 'left' | 'right' | 'scale';

/**
 * Distance of the travel variants, in dp. Ported from tempest-react-sdk's
 * `--tempest-reveal-distance` (1.5rem).
 */
export const REVEAL_DISTANCE = 24;

/** Start scale of the `scale` variant. Ported from `--tempest-reveal-scale`. */
export const REVEAL_SCALE = 0.95;

/** Default entrance length. Ported from `--tempest-duration-slower` (420ms). */
export const REVEAL_DURATION = 420;

type Transform = { translateX: number } | { translateY: number } | { scale: number };

/**
 * Hidden-state transform of each variant, mirroring the web stylesheet:
 * `up` starts below and rises, `left` starts on the right and moves left.
 *
 * @param variant - Reveal variant.
 * @returns The start transform, or `undefined` for a plain fade.
 */
export function hiddenTransform(variant: RevealVariant): Transform | undefined {
  switch (variant) {
    case 'up':
      return { translateY: REVEAL_DISTANCE };
    case 'down':
      return { translateY: -REVEAL_DISTANCE };
    case 'left':
      return { translateX: REVEAL_DISTANCE };
    case 'right':
      return { translateX: -REVEAL_DISTANCE };
    case 'scale':
      return { scale: REVEAL_SCALE };
    default:
      return undefined;
  }
}

/**
 * Keyframe definition of a variant: opacity 0 plus the hidden transform at
 * the start, the resting state at the end, eased out like the web
 * transition.
 *
 * @param variant - Reveal variant.
 * @returns Definition for Reanimated's `Keyframe` constructor.
 */
export function revealKeyframes(variant: RevealVariant) {
  const from = hiddenTransform(variant);
  if (!from) {
    return { 0: { opacity: 0 }, 100: { opacity: 1, easing: Easing.out(Easing.cubic) } };
  }
  const key = Object.keys(from)[0] as 'translateX' | 'translateY' | 'scale';
  const rest = { [key]: key === 'scale' ? 1 : 0 } as Transform;
  return {
    0: { opacity: 0, transform: [from] },
    100: { opacity: 1, transform: [rest], easing: Easing.out(Easing.cubic) },
  };
}
