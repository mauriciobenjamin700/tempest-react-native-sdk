import type { MessageTable } from '../tempestLocale';

/**
 * `Scheduler` defaults: the time grid landmark and the all-day lane (native;
 * the web SDK's lane has no visible label). The web `agenda` key stays in the
 * shared catalog.
 */
export const SCHEDULER_MESSAGES = {
  'pt-BR': {
    'tempest.scheduler.grid': 'Grade de horários',
    'tempest.scheduler.allDay': 'Dia inteiro',
  },
  en: {
    'tempest.scheduler.grid': 'Time grid',
    'tempest.scheduler.allDay': 'All day',
  },
} as const satisfies MessageTable<string>;
