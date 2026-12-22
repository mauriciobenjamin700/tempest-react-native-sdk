import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { type TempestLocale, useTempestLocale } from '../../../../services/i18n/useTempestText';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ChatActionsMenu, type ChatMessageAction } from './ChatActionsMenu';
import { ChatAttachments } from './ChatAttachments';
import { QuoteStub, Reactions, Receipt } from './ChatBubbleParts';
import { timeLabel, type ChatMessage, useChatStrings } from './chatGroups';
import { resolveReceiptState } from './chatReceipt';
import { createStyles } from './styles.module';

/** Props for {@link ChatBubble}. Same API as the web SDK. */
export interface ChatBubbleProps {
  message: ChatMessage;
  /** Whether it belongs to the current user — side, colour and ticks. */
  own: boolean;
  /** Language of the labels (`tempest.chat.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  onRetry?: (message: ChatMessage) => void;
  onReact?: (message: ChatMessage, emoji: string) => void;
  /** Per-message actions, opened by a long press or the `⋮` button. */
  messageActions?: (message: ChatMessage) => ChatMessageAction[];
  onQuoteClick?: (message: ChatMessage) => void;
}

/**
 * One message bubble: reply stub, body or tombstone, attachments, edited flag,
 * time and ticks, reactions, retry and the actions menu.
 *
 * Divergence: the web right-click context menu becomes a long press on the
 * bubble (and the `⋮` button) opening a bottom action list.
 */
export function ChatBubble({
  message,
  own,
  locale,
  onRetry,
  onReact,
  messageActions,
  onQuoteClick,
}: ChatBubbleProps) {
  const styles = useStyles(createStyles);
  const strings = useChatStrings(locale);
  const resolvedLocale = useTempestLocale(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const receiptState = own ? resolveReceiptState(message) : null;
  const actions = message.deleted ? [] : (messageActions?.(message) ?? []);
  const hasBody = message.body !== undefined && message.body !== null && message.body !== '';
  const textStyle = [styles.bodyText, own && styles.ownBodyText];
  const metaStyle = [styles.metaText, own && styles.ownMetaText];

  return (
    <View style={[styles.bubbleRow, own && styles.ownBubbleRow]}>
      <View style={[styles.bubbleLine, own && styles.ownBubbleLine]}>
        <Pressable
          disabled={actions.length === 0}
          onLongPress={() => setMenuOpen(true)}
          accessibilityHint={actions.length > 0 ? strings.messageActions : undefined}
          style={[
            styles.bubble,
            own && styles.ownBubble,
            message.deleted && styles.deletedBubble,
            message.status === 'failed' && styles.failedBubble,
          ]}>
          {message.quote && !message.deleted ? (
            <QuoteStub message={message} strings={strings} onQuoteClick={onQuoteClick} />
          ) : null}
          {message.deleted ? (
            <Text style={styles.mutedText}>{`🚫 ${strings.deleted}`}</Text>
          ) : (
            <>
              {message.attachments && message.attachments.length > 0 ? (
                <ChatAttachments attachments={message.attachments} strings={strings} />
              ) : null}
              {hasBody ? renderTextChildren(message.body, textStyle) : null}
            </>
          )}
          <View style={styles.meta}>
            {message.edited && !message.deleted ? <Text style={metaStyle}>{strings.edited}</Text> : null}
            <Text style={metaStyle}>{timeLabel(message.sentAt, resolvedLocale)}</Text>
            {receiptState ? <Receipt message={message} state={receiptState} strings={strings} /> : null}
          </View>
        </Pressable>
        {actions.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.messageActions}
            onPress={() => setMenuOpen(true)}
            style={styles.actionsButton}>
            <Text style={styles.actionsGlyph}>⋮</Text>
          </Pressable>
        ) : null}
      </View>
      <Reactions message={message} strings={strings} onReact={onReact} />
      {message.status === 'failed' && onRetry ? (
        <Pressable accessibilityRole="button" onPress={() => onRetry(message)}>
          <Text style={styles.link}>{strings.retry}</Text>
        </Pressable>
      ) : null}
      {actions.length > 0 ? (
        <ChatActionsMenu
          items={actions}
          visible={menuOpen}
          title={strings.messageActions}
          onClose={() => setMenuOpen(false)}
        />
      ) : null}
    </View>
  );
}
