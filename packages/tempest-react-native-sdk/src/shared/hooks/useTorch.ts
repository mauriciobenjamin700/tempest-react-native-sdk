import { useCallback, useState } from 'react';

/** Value returned by {@link useTorch}. */
export interface UseTorchResult {
  /** Whether a camera is live to drive the lamp. */
  supported: boolean;
  /** Whether the lamp is on. Pass it as `enableTorch` to `CameraView`. */
  on: boolean;
  /**
   * Turn the lamp on or off.
   *
   * @param next - `true` to light it up.
   * @returns `false` when no camera is live.
   */
  set: (next: boolean) => Promise<boolean>;
  /** Flip it. Same return contract as {@link UseTorchResult.set}. */
  toggle: () => Promise<boolean>;
}

/**
 * Torch state for an `expo-camera` preview, with the web SDK's `useTorch` result.
 *
 * Native divergence: the web hook takes a `MediaStream` and applies a track
 * constraint; here the lamp is the declarative `enableTorch` prop of `CameraView`,
 * so the hook takes whether the camera is live and you render
 * `<CameraView enableTorch={torch.on} />`. `expo-camera` gives no capability probe,
 * so `supported` only means "a camera is mounted" — a front camera without a lamp
 * silently stays dark. `on` reads `false` while `active` is `false`.
 *
 * @param active - Whether the camera preview is mounted. Default `true`.
 * @returns Lamp state and setters.
 */
export function useTorch(active: boolean = true): UseTorchResult {
  const [lit, setLit] = useState(false);
  const on = active && lit;

  const set = useCallback(
    async (next: boolean): Promise<boolean> => {
      if (!active) {
        setLit(false);
        return false;
      }
      setLit(next);
      return true;
    },
    [active],
  );

  const toggle = useCallback((): Promise<boolean> => set(!on), [set, on]);

  return { supported: active, on, set, toggle };
}
