import { useEffect, useRef, useState } from 'react';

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
 * network check never strands the user on a half-advanced flow. Concurrent
 * forward calls are ignored while a gate or `onComplete` is pending, and
 * going back or unmounting cancels any in-flight forward transition.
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
  const runIdRef = useRef(0);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
    };
  }, []);

  const current = Math.max(
    0,
    Math.min(isControlled ? activeIndex : internalIndex, steps.length - 1)
  );
  const step = steps[current];

  const moveTo = (index: number): void => {
    if (!isControlled) setInternalIndex(index);
    onStepChange?.(index, steps[index]);
  };

  const cancelPending = (): void => {
    runIdRef.current += 1;
    pendingRef.current = false;
    setValidating(false);
  };

  const runValidate = async (candidate: WizardStep): Promise<boolean> => {
    if (!candidate.validate) return true;
    setValidating(true);
    try {
      return await candidate.validate();
    } catch {
      return false;
    }
  };

  const next = async (): Promise<void> => {
    if (pendingRef.current) return;
    const runId = ++runIdRef.current;
    pendingRef.current = true;
    try {
      const ok = await runValidate(step);
      if (!mountedRef.current || runIdRef.current !== runId || !ok) return;
      if (current === steps.length - 1) {
        const completion = onComplete?.();
        if (completion) {
          setValidating(true);
          await completion;
        }
        return;
      }
      moveTo(current + 1);
    } finally {
      if (runIdRef.current === runId) {
        pendingRef.current = false;
        if (mountedRef.current) setValidating(false);
      }
    }
  };

  const back = (): void => {
    if (current === 0) return;
    cancelPending();
    moveTo(current - 1);
  };

  const goTo = async (index: number): Promise<void> => {
    const target = Math.max(0, Math.min(index, steps.length - 1));
    if (target === current) return;
    if (target < current) {
      cancelPending();
      moveTo(target);
      return;
    }
    if (pendingRef.current) return;
    const runId = ++runIdRef.current;
    pendingRef.current = true;
    try {
      for (let i = current; i < target; i += 1) {
        const ok = await runValidate(steps[i]);
        if (!mountedRef.current || runIdRef.current !== runId || !ok) return;
      }
      moveTo(target);
    } finally {
      if (runIdRef.current === runId) {
        pendingRef.current = false;
        if (mountedRef.current) setValidating(false);
      }
    }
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
