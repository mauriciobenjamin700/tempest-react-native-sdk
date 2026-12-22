import type { MessageTable } from '../tempestLocale';

/** `StepperInput` defaults: the names of the −/+ buttons. */
export const STEPPER_INPUT_MESSAGES = {
  'pt-BR': {
    'tempest.stepper.decrement': 'Diminuir',
    'tempest.stepper.increment': 'Aumentar',
  },
  en: {
    'tempest.stepper.decrement': 'Decrease',
    'tempest.stepper.increment': 'Increase',
  },
} as const satisfies MessageTable<string>;
