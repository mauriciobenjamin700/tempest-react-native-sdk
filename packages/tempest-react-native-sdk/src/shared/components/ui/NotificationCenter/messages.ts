import type { RelativeTimeLocale } from '../RelativeTime/format';

/** Strings of `NotificationCenter` for one locale. */
export type NotificationCenterText = {
  title: string;
  unread: (count: number) => string;
  markAllRead: string;
  empty: string;
  dismiss: (title: string) => string;
  unreadItem: string;
};

/**
 * Defaults of `NotificationCenter`, ported from the web SDK's
 * `NOTIFICATION_CENTER_MESSAGES`. Keyed by the same `locale` prop that
 * drives the relative timestamps (not read from the `I18nProvider` catalog yet).
 */
export const NOTIFICATION_CENTER_TEXT: Record<RelativeTimeLocale, NotificationCenterText> = {
  pt: {
    title: 'Notificações',
    unread: (count) => `${count} não lidas`,
    markAllRead: 'Marcar todas como lidas',
    empty: 'Nenhuma notificação',
    dismiss: (title) => `Descartar: ${title}`,
    unreadItem: 'Não lida',
  },
  en: {
    title: 'Notifications',
    unread: (count) => `${count} unread`,
    markAllRead: 'Mark all as read',
    empty: 'No notifications',
    dismiss: (title) => `Dismiss: ${title}`,
    unreadItem: 'Unread',
  },
};
