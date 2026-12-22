import type { MessageTable } from '../tempestLocale';

/** `OnboardingScreen` and `StepIndicator` defaults. `{index}` and `{total}` count from 1. */
export const ONBOARDING_MESSAGES = {
  'pt-BR': {
    'tempest.onboarding.next': 'Próximo',
    'tempest.onboarding.back': 'Voltar',
    'tempest.onboarding.skip': 'Pular',
    'tempest.onboarding.finish': 'Começar',
    'tempest.onboarding.progress': 'Passo {index} de {total}',
    'tempest.onboarding.goTo': 'Ir para o passo {index}',
  },
  en: {
    'tempest.onboarding.next': 'Next',
    'tempest.onboarding.back': 'Back',
    'tempest.onboarding.skip': 'Skip',
    'tempest.onboarding.finish': 'Get started',
    'tempest.onboarding.progress': 'Step {index} of {total}',
    'tempest.onboarding.goTo': 'Go to step {index}',
  },
} as const satisfies MessageTable<string>;
