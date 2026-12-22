import type { MessageTable } from '../tempestLocale';

/** `MaintenancePage` defaults. `{date}` is filled with the formatted `until`. */
export const MAINTENANCE_PAGE_MESSAGES = {
  'pt-BR': {
    'tempest.maintenance.title': 'Em manutenção',
    'tempest.maintenance.description': 'Estamos realizando ajustes no serviço. Tente novamente em alguns instantes.',
    'tempest.maintenance.until': 'Previsão de retorno: {date}',
    'tempest.maintenance.retry': 'Tentar de novo',
    'tempest.maintenance.status': 'Ver status do serviço',
  },
  en: {
    'tempest.maintenance.title': 'Under maintenance',
    'tempest.maintenance.description':
      "We're making some adjustments to the service. Please try again in a few moments.",
    'tempest.maintenance.until': 'Expected back: {date}',
    'tempest.maintenance.retry': 'Try again',
    'tempest.maintenance.status': 'View service status',
  },
} as const satisfies MessageTable<string>;
