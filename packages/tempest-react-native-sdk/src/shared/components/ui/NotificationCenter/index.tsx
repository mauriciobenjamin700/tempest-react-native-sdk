import type { ReactNode } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { type NotificationItem } from '../../../hooks/useNotificationInbox';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { NOTIFICATION_CENTER_MESSAGES } from '../../../../services/i18n/messages/notificationCenter';
import { isEnglishLocale } from '../../../../services/i18n/tempestLocale';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Badge } from '../Badge';
import { EmptyState } from '../EmptyState';
import type { RelativeTimeLocale } from '../RelativeTime/format';
import { NotificationRow } from './NotificationRow';
import { createStyles } from './styles.module';

/**
 * Props of {@link NotificationCenter}. Same API as the web SDK
 * `NotificationCenterProps`.
 *
 * Platform divergences: HTML div attributes become `ViewProps` and
 * `className` becomes `style`; `locale` also takes the legacy native
 * `RelativeTime` codes (`'pt' | 'en'`). The built-in strings read the
 * `tempest.notifications.*` catalog keys.
 */
export type NotificationCenterProps = Omit<ViewProps, 'children' | 'style'> & {
  /** Entries, rendered in the order given (`useNotificationInbox` sorts newest first). */
  items: readonly NotificationItem[];
  /** Panel heading. `null` renders the list with no header. Default `tempest.notifications.title` ("Notificações"). */
  title?: ReactNode;
  /** Activate an entry. Also marks it read when `onMarkRead` is set. */
  onSelect?: (item: NotificationItem) => void;
  /** Mark one entry as read. Makes rows pressable. */
  onMarkRead?: (id: string) => void;
  /** Mark every entry as read. Enables the header action while some are unread. */
  onMarkAllRead?: () => void;
  /** Remove one entry. Enables the per-row dismiss button. */
  onDismiss?: (id: string) => void;
  /** Icon at the leading edge of each row. */
  renderIcon?: (item: NotificationItem) => ReactNode;
  /** Language of the timestamps and built-in strings. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: RelativeTimeLocale | TempestLocale;
  /** Shown when `items` is empty. Default: an `EmptyState`. */
  emptyState?: ReactNode;
  /** Reference instant (ms) for the relative timestamps. Default: now, at render. */
  now?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Inbox panel for notifications the app has received. Presentational and
 * controlled: it takes a list and emits intent; pair it with
 * `useNotificationInbox` for the state and mount it inside a `Drawer`, a
 * `Modal` or a screen. Rows are plain views, so put a long inbox inside a
 * `ScrollView` (or the Drawer body, which scrolls).
 *
 * @example
 * const inbox = useNotificationInbox();
 * <NotificationCenter items={inbox.items} onMarkRead={inbox.markRead}
 *   onMarkAllRead={inbox.markAllRead} onDismiss={inbox.remove} />
 */
export function NotificationCenter({
  items,
  title: titleProp,
  onSelect,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  renderIcon,
  locale,
  emptyState,
  now,
  style,
  ...rest
}: NotificationCenterProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(NOTIFICATION_CENTER_MESSAGES, locale);
  const title = titleProp === undefined ? text.t('tempest.notifications.title') : titleProp;
  const unreadCount = items.filter((item) => !item.read).length;
  const showMarkAll = Boolean(onMarkAllRead) && unreadCount > 0;
  const heading = renderTextChildren(title, (node) => (
    <Text role="heading" style={styles.title}>
      {node}
    </Text>
  ));

  const activate = (item: NotificationItem): void => {
    if (!item.read) {
      onMarkRead?.(item.id);
    }
    onSelect?.(item);
  };

  return (
    <View style={[styles.panel, style]} {...rest}>
      {heading !== null || showMarkAll ? (
        <View style={styles.header}>
          <View style={styles.titleRow}>
            {heading}
            {heading !== null && unreadCount > 0 ? (
              <View accessible accessibilityLabel={text.t('tempest.notifications.unread', { count: unreadCount })}>
                <Badge label={String(unreadCount)} variant="primary" />
              </View>
            ) : null}
          </View>
          {showMarkAll ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onMarkAllRead}>
              <Text style={styles.headerAction}>{text.t('tempest.notifications.markAllRead')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {items.length === 0
        ? (renderTextChildren(emptyState) ?? <EmptyState title={text.t('tempest.notifications.empty')} />)
        : items.map((item) => (
            <NotificationRow
              key={item.id}
              item={item}
              text={text}
              locale={isEnglishLocale(text.locale) ? 'en' : 'pt'}
              now={now}
              icon={renderIcon?.(item)}
              onActivate={onSelect || onMarkRead ? activate : undefined}
              onDismiss={onDismiss}
            />
          ))}
    </View>
  );
}
