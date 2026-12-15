import { useState } from 'react';

import type { WizardControls, WizardStep } from './types';

/** Options of {@link useWizardControls}. */
export type UseWizardControlsOptions = {
  steps: WizardStep[];
  activeIndex?: number;
  defaultActiveIndex: number;
  onStepChange?: (index: number, step: WizardStep) => void;
  onComplete?: () => void | Promise<void>;
};

/**
 * State machine of `Wizard`, ported from the web SDK body: the active index
 * (controlled or not), the async gate before advancing and the completion
 * call. A gate that throws counts as "not allowed", so a `validate` wired to a
 * network check never strands the user on a half-advanced flow.
 *
 * @returns The controls handed to step bodies and `renderActions`.
 */
export function useWizardControls({
  steps,
  activeIndex,
  defaultActiveIndex,
  onStepChange,
  onComplete,
}: UseWizardControlsOptions): WizardControls {
  const isControlled = activeIndex !== undefined;
  const [internalIndex, setInternalIndex] = useState(defaultActiveIndex);
  const [validating, setValidating] = useState(false);
  const current = Math.max(
    0,
    Math.min(isControlled ? activeIndex : internalIndex, steps.length - 1)
  );
  const step = steps[current];

  const moveTo = (index: number): void => {
    if (!isControlled) setInternalIndex(index);
    onStepChange?.(index, steps[index]);
  };

  const runValidate = async (candidate: WizardStep): Promise<boolean> => {
    if (!candidate.validate) return true;
    setValidating(true);
    try {
      return await candidate.validate();
    } catch {
      return false;
    } finally {
      setValidating(false);
    }
  };

  const next = async (): Promise<void> => {
    if (!(await runValidate(step))) return;
    if (current === steps.length - 1) {
      await onComplete?.();
      return;
    }
    moveTo(current + 1);
  };

  const back = (): void => {
    if (current > 0) moveTo(current - 1);
  };

  const goTo = async (index: number): Promise<void> => {
    const target = Math.max(0, Math.min(index, steps.length - 1));
    if (target === current) return;
    if (target < current) {
      moveTo(target);
      return;
    }
    for (let i = current; i < target; i += 1) {
      if (!(await runValidate(steps[i]))) return;
    }
    moveTo(target);
  };

  return {
    activeIndex: current,
    step,
    validating,
    isFirst: current === 0,
    isLast: current === steps.length - 1,
    next,
    back,
    goTo,
  };
}
