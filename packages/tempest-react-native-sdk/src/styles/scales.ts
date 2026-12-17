/**
 * Numeric spacing scale keyed like the web SDK's `--tempest-space-<n>` steps,
 * in density-independent pixels. Complements the named `Spacing` tokens.
 *
 * Ported from tempest-react-sdk's `--tempest-space-0` … `--tempest-space-24`
 * (`src/styles/colors.css`).
 */
export const SpaceScale = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
} as const;

/**
 * Stacking layers, for `zIndex` on web and iOS. Android orders siblings by
 * `elevation` as well, so a raised layer may also need a matching elevation.
 *
 * Ported from tempest-react-sdk's `--tempest-z-*` (`src/styles/colors.css`).
 */
export const ZIndex = {
  base: 0,
  raised: 10,
  dropdown: 1000,
  sticky: 1020,
  overlay: 1050,
  modal: 1100,
  popover: 1150,
  toast: 1200,
  tooltip: 1300,
} as const;

/**
 * Window-width breakpoints in density-independent pixels, for comparisons
 * against `useWindowDimensions().width` (media queries do not exist natively).
 *
 * Ported from tempest-react-sdk's `--tempest-bp-*` (`src/styles/colors.css`).
 */
export const Breakpoints = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

/**
 * Focus ring geometry. The color lives in `theme.colors.focusRingColor`.
 *
 * Ported from tempest-react-sdk's `--tempest-focus-ring-width` and
 * `--tempest-focus-ring-offset` (`src/styles/colors.css`).
 */
export const FocusRing = {
  width: 3,
  offset: 2,
} as const;

/**
 * Motion durations (ms) and easing curves as cubic-bezier control points,
 * ready for `Easing.bezier(...curve)` from Reanimated or React Native.
 * `linear` is `[0, 0, 1, 1]`. Reduced motion is not baked in: pair durations
 * with `usePrefersReducedMotion`.
 *
 * Ported from tempest-react-sdk's `--tempest-duration-*` and `--tempest-ease-*`
 * (`src/styles/motion.css`).
 */
export const Motion = {
  duration: {
    instant: 0,
    fast: 120,
    base: 180,
    slow: 280,
    slower: 420,
  },
  easing: {
    linear: [0, 0, 1, 1],
    in: [0.4, 0, 1, 1],
    out: [0, 0, 0.2, 1],
    inOut: [0.4, 0, 0.2, 1],
    emphasized: [0.2, 0, 0, 1],
    bounce: [0.34, 1.56, 0.64, 1],
  },
} as const;
