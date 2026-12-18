import { createContext, useContext } from 'react';

/** Selection mode of a ToggleGroup. */
export type ToggleGroupType = 'single' | 'multiple';

/** State shared by a ToggleGroup with its items. */
export type ToggleGroupContextValue = {
  type: ToggleGroupType;
  isSelected: (value: string) => boolean;
  toggle: (value: string) => void;
  disabled: boolean;
};

export const ToggleGroupContext =
  createContext<ToggleGroupContextValue | null>(null);

/**
 * Reads the enclosing ToggleGroup state.
 *
 * @returns The group context.
 * @throws Error when used outside a ToggleGroup, like the web SDK.
 */
export function useToggleGroupContext(): ToggleGroupContextValue {
  const ctx = useContext(ToggleGroupContext);
  if (!ctx) {
    throw new Error('ToggleGroupItem must be used within a ToggleGroup');
  }
  return ctx;
}
