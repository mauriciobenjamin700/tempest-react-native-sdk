import type { MessageTable } from '../tempestLocale';

/**
 * `NotificationCenter` defaults. `unreadItem` is native: it starts the
 * accessible name of an unread row, where the web SDK uses `aria-current`.
 */
export const NOTIFICATION_CENTER_MESSAGES = {
  'pt-BR': {
    'tempest.notifications.title': 'Notificações',
    'tempest.notifications.unread': '{count} não lidas',
    'tempest.notifications.markAllRead': 'Marcar todas como lidas',
    'tempest.notifications.empty': 'Nenhuma notificação',
    'tempest.notifications.dismiss': 'Descartar: {title}',
    'tempest.notifications.unreadItem': 'Não lida',
  },
  en: {
    'tempest.notifications.title': 'Notifications',
    'tempest.notifications.unread': '{count} unread',
    'tempest.notifications.markAllRead': 'Mark all as read',
    'tempest.notifications.empty': 'No notifications',
    'tempest.notifications.dismiss': 'Dismiss: {title}',
    'tempest.notifications.unreadItem': 'Unread',
  },
} as const satisfies MessageTable<string>;
