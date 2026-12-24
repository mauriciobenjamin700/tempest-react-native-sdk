import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { NotificationItem } from '../../../hooks/useNotificationInbox';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import type { NOTIFICATION_CENTER_MESSAGES } from '../../../../services/i18n/messages/notificationCenter';
import type { TempestText } from '../../../../services/i18n/useTempestText';

import { OverlayCloseButton } from '../internal/OverlayCloseButton';
import { formatRelativeTime, type RelativeTimeLocale } from '../RelativeTime/format';
import { createStyles } from './styles.module';

type NotificationRowProps = {
  item: NotificationItem;
  /** The panel's resolved `tempest.notifications.*` texts. */
  text: TempestText<keyof (typeof NOTIFICATION_CENTER_MESSAGES)['pt-BR']>;
  /** Language of the timestamp. */
  locale: RelativeTimeLocale;
  now?: number;
  icon?: ReactNode;
  /** Activation handler; the row is a button only when it is set. */
  onActivate?: (item: NotificationItem) => void;
  onDismiss?: (id: string) => void;
};

/**
 * One inbox entry: icon, title, body, relative timestamp and dismiss
 * button. Unread entries get the accent tint and a bold title, and their
 * accessible name starts with `tempest.notifications.unreadItem` ("Não lida") (React Native has no
 * `aria-current`, which the web SDK uses for the same cue).
 */
export function NotificationRow({
  item,
  text,
  locale,
  now,
  icon,
  onActivate,
  onDismiss,
}: NotificationRowProps) {
  const styles = useStyles(createStyles);
  const content = (
    <>
      <Text style={[styles.itemTitle, !item.read && styles.itemTitleUnread]}>{item.title}</Text>
      {item.body ? <Text style={styles.itemBody}>{item.body}</Text> : null}
    </>
  );
  const name = [item.read ? null : text.t('tempest.notifications.unreadItem'), item.title, item.body]
    .filter(Boolean)
    .join(', ');

  const renderedIcon = renderTextChildren(icon);

  return (
    <View testID={`notification-${item.id}`} style={[styles.item, !item.read && styles.unread]}>
      {renderedIcon !== null ? <View style={styles.icon}>{renderedIcon}</View> : null}
      <View style={styles.body}>
        {onActivate ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={name}
            onPress={() => onActivate(item)}
            style={({ pressed }) => pressed && styles.pressed}>
            {content}
          </Pressable>
        ) : (
          content
        )}
        <Text style={styles.time}>{formatRelativeTime(item.receivedAt, now, locale)}</Text>
      </View>
      {onDismiss ? (
        <OverlayCloseButton
          label={text.t('tempest.notifications.dismiss', { title: item.title })}
          size={14}
          onPress={() => onDismiss(item.id)}
        />
      ) : null}
    </View>
  );
}
