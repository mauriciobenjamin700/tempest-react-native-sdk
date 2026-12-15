import { createContext } from 'react';

/** Selection state shared by a {@link RadioGroup} with its {@link Radio} children. */
export type RadioGroupContextValue = {
  name: string;
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

/** Context set by `RadioGroup`; `null` when a `Radio` is used standalone. */
export const RadioGroupContext = createContext<RadioGroupContextValue | null>(
  null
);
