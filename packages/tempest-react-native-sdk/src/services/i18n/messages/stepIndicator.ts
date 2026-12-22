import type { MessageTable } from '../tempestLocale';

/** Onboarding `StepIndicator` defaults. Native addition: the web SDK has no such component. */
export const STEP_INDICATOR_MESSAGES = {
  'pt-BR': {
    'tempest.stepIndicator.progress': 'Passo {current} de {total}',
    'tempest.stepIndicator.goTo': 'Ir para o passo {step}',
  },
  en: {
    'tempest.stepIndicator.progress': 'Step {current} of {total}',
    'tempest.stepIndicator.goTo': 'Go to step {step}',
  },
} as const satisfies MessageTable<string>;
