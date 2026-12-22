import type { MessageTable } from '../tempestLocale';

/** `OnboardingScreen` defaults (the dots read `STEP_INDICATOR_MESSAGES`). */
export const ONBOARDING_MESSAGES = {
  'pt-BR': {
    'tempest.onboarding.next': 'Próximo',
    'tempest.onboarding.back': 'Voltar',
    'tempest.onboarding.skip': 'Pular',
    'tempest.onboarding.finish': 'Começar',
  },
  en: {
    'tempest.onboarding.next': 'Next',
    'tempest.onboarding.back': 'Back',
    'tempest.onboarding.skip': 'Skip',
    'tempest.onboarding.finish': 'Get started',
  },
} as const satisfies MessageTable<string>;
