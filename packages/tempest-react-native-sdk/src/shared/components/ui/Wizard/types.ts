import type { ReactNode } from 'react';

/** One step of a `Wizard` flow. Same shape as the web SDK `WizardStep`. */
export type WizardStep = {
  /** Stable identifier. */
  id: string;
  /** Step label shown in the indicator. */
  label: string;
  /** Optional description under the label. */
  description?: string;
  /** Step body. A function receives the flow controls, for a "skip" link inside the form. */
  content: ReactNode | ((controls: WizardControls) => ReactNode);
  /**
   * Gate for leaving this step forward. Return `false` (or a rejected/`false`
   * promise) to keep the user here. Async is supported: the Next button shows
   * a pending state while it runs.
   */
  validate?: () => boolean | Promise<boolean>;
  /** Marks the step as optional, so `onComplete` can ignore it. */
  optional?: boolean;
};

/** Flow controls handed to a step body and to `renderActions`. */
export type WizardControls = {
  /** Zero-based index of the current step. */
  activeIndex: number;
  /** The current step. */
  step: WizardStep;
  /** `true` while a `validate` or `onComplete` promise is pending. */
  validating: boolean;
  isFirst: boolean;
  isLast: boolean;
  /** Run the current step's `validate` and advance when it passes. */
  next: () => Promise<void>;
  /** Go back one step. No validation — going back never blocks. */
  back: () => void;
  /** Jump to an index. Forward jumps validate every step in between. */
  goTo: (index: number) => Promise<void>;
};
