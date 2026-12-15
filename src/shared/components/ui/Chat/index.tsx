import { useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, Text, View, type ViewProps } from 'react-native';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import { EmptyState } from '../EmptyState';
import type { ChatMessageAction } from './ChatActionsMenu';
import { ChatComposer } from './ChatComposer';
import { ChatSections } from './ChatThread';
import { CHAT_STRINGS, groupMessages, typingLabel, type ChatLocale, type ChatMessage } from './chatGroups';
import { createStyles } from './styles.module';

export { ChatBubble, type ChatBubbleProps } from './ChatBubble';
export { ChatComposer, type ChatComposerHandle, type ChatComposerProps } from './ChatComposer';
export type { ChatMessageAction } from './ChatActionsMenu';
export { DEFAULT_GROUP_WINDOW_MS } from './chatGroups';
export type {
  ChatAttachment,
  ChatAttachmentKind,
  ChatDay,
  ChatLocale,
  ChatMessage,
  ChatQuote,
  ChatReaction,
  ChatReceipt,
  ChatRun,
  ChatSection,
} from './chatGroups';
export { receiptLabel, resolveReceiptState, type ChatReceiptState } from './chatReceipt';

const BOTTOM_SLACK = 48;

/**
 * Props for {@link Chat}. Same API as the web SDK; `messageActions` returns
 * {@link ChatMessageAction} items (the web `ContextMenuItem` shape).
 */
export type ChatProps = Omit<ViewProps, 'children'> & {
  /** The thread, oldest first. Never reordered by the component. */
  messages: readonly ChatMessage[];
  currentUserId?: string;
  /** Renders the composer when given. Receives the trimmed text. */
  onSend?: (text: string) => void | Promise<void>;
  onRetry?: (message: ChatMessage) => void;
  /** Names currently typing. */
  typing?: readonly string[];
  renderAvatar?: (message: ChatMessage) => ReactNode;
  header?: ReactNode;
  emptyState?: ReactNode;
  /** Gap that still keeps consecutive messages in one run. Default 5 min. */
  groupWindowMs?: number;
  /** Locale for labels. Default `"pt-BR"`. */
  locale?: ChatLocale;
  /** Reference instant for "Hoje"/"Ontem". Default: now. */
  now?: number;
  placeholder?: string;
  composerActions?: ReactNode;
  composerDisabled?: boolean;
  onSendError?: (error: unknown) => void;
  onReact?: (message: ChatMessage, emoji: string) => void;
  messageActions?: (message: ChatMessage) => ChatMessageAction[];
  onQuoteClick?: (message: ChatMessage) => void;
};

/**
 * A message thread grouped by author and by day, own messages on one side,
 * with delivery ticks, reactions, a typing indicator and an optional composer.
 * Presentational and controlled: it takes a list and emits intent.
 *
 * The thread follows new messages only while the reader is at the bottom
 * (48 px slack), like the web SDK. Divergences: the thread is a `ScrollView`
 * (not virtualized) with `role="log"`; the actions menu opens on long press;
 * wrap the screen in `KeyboardAvoidingView` so the composer stays visible.
 *
 * @example
 * <Chat messages={messages} currentUserId={me.id} onSend={(text) => send(text)} />
 */
export function Chat({
  messages,
  currentUserId,
  onSend,
  typing = [],
  header,
  emptyState,
  groupWindowMs,
  locale = 'pt-BR',
  placeholder,
  composerActions,
  composerDisabled,
  onSendError,
  style,
  ...rest
}: ChatProps) {
  const { onRetry, renderAvatar, now, onReact, messageActions, onQuoteClick, ...viewProps } = rest;
  const styles = useStyles(createStyles);
  const strings = CHAT_STRINGS[locale];
  const sections = groupMessages({ messages, currentUserId, windowMs: groupWindowMs });
  const scroll = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const stuckToBottom = useRef(true);
  const typingText = typingLabel(typing, strings);

  return (
    <View style={[styles.panel, style]} {...viewProps}>
      {header ? <View style={styles.header}>{renderTextChildren(header, styles.bodyText)}</View> : null}
      <ScrollView
        ref={scroll}
        style={styles.thread}
        contentContainerStyle={styles.threadContent}
        role="log"
        aria-live="polite"
        accessibilityLabel={strings.thread}
        scrollEventThrottle={64}
        keyboardShouldPersistTaps="handled"
        onScroll={({ nativeEvent }) => {
          const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
          stuckToBottom.current =
            contentSize.height - contentOffset.y - layoutMeasurement.height < BOTTOM_SLACK;
        }}
        onContentSizeChange={() => {
          if (stuckToBottom.current) scroll.current?.scrollToEnd({ animated: false });
        }}>
        {messages.length === 0 ? (
          (emptyState ?? <EmptyState title={strings.empty} />)
        ) : (
          <ChatSections
            sections={sections}
            locale={locale}
            now={now}
            renderAvatar={renderAvatar}
            onRetry={onRetry}
            onReact={onReact}
            messageActions={messageActions}
            onQuoteClick={onQuoteClick}
          />
        )}
      </ScrollView>
      {typingText ? (
        <Text style={styles.typing} aria-live="polite">
          {typingText}
        </Text>
      ) : null}
      {onSend ? (
        <ChatComposer
          onSend={onSend}
          locale={locale}
          placeholder={placeholder}
          actions={composerActions}
          disabled={composerDisabled}
          onError={onSendError}
        />
      ) : null}
    </View>
  );
}
