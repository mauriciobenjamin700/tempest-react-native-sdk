import { createContext, useContext } from 'react';

import { MissingProviderError } from '../../../utils/missingProviderError';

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
 * @throws {MissingProviderError} When used outside a ToggleGroup; the web SDK
 * throws a plain `Error` with the same message.
 */
export function useToggleGroupContext(): ToggleGroupContextValue {
  const ctx = useContext(ToggleGroupContext);
  if (!ctx) {
    throw new MissingProviderError('ToggleGroupItem', 'ToggleGroup', 'ToggleGroupItem must be used within a ToggleGroup');
  }
  return ctx;
}
