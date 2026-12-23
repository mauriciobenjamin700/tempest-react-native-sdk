import { useRef, type ComponentRef } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { EmptyState } from '../EmptyState';
import { ChatComposer } from './ChatComposer';
import { ChatSections } from './ChatThread';
import { groupMessages, typingLabel, useChatStrings } from './chatGroups';
import { createStyles } from './styles.module';
import type { ChatProps } from './types';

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
export type { ChatProps } from './types';

const BOTTOM_SLACK = 48;

/**
 * A message thread grouped by author and by day, own messages on one side,
 * with delivery ticks, reactions, a typing indicator and an optional composer.
 * Presentational and controlled: it takes a list and emits intent.
 *
 * The thread follows new messages only while the reader is at the bottom
 * (48 px slack), like the web SDK. Divergences: the thread is a `ScrollView`
 * (not virtualized) with `role="log"`; the actions menu opens on long press;
 * wrap the screen in `KeyboardAwareScreen` (`/layouts`) so the composer stays
 * visible.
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
  locale,
  placeholder,
  composerActions,
  composerDisabled,
  onSendError,
  style,
  ...rest
}: ChatProps) {
  const { onRetry, renderAvatar, now, onReact, messageActions, onQuoteClick, ...viewProps } = rest;
  const styles = useStyles(createStyles);
  const strings = useChatStrings(locale);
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
          (emptyState !== undefined ? renderTextChildren(emptyState, styles.bodyText) : <EmptyState title={strings.empty} />)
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
