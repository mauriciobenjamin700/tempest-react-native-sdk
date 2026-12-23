import { ScrollView, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { EmptyState } from '../EmptyState';
import { sendDraft } from '../Chat/useComposerDraft';
import { AIChatComposer } from './AIChatComposer';
import { AIChatJumpButton, AIChatSuggestions, AIChatThinking } from './AIChatThreadExtras';
import { AIChatTurn } from './AIChatTurn';
import { isGenerating, lastAssistantId, useAIChatStrings, visibleTurns } from './aiChatTurns';
import type { AIChatProps } from './types';
import { useGenerationAnnouncements, useThreadFollow } from './useThreadFollow';
import { createStyles } from './styles.module';

export { AIChatComposer, type AIChatComposerHandle, type AIChatComposerProps } from './AIChatComposer';
export { AIChatTurn, type AIChatTurnProps } from './AIChatTurn';
export type { AIChatProps } from './types';
export {
  aiChatStrings,
  isGenerating,
  lastAssistantId,
  roleLabel,
  tailSignature,
  turnTime,
  visibleTurns,
  type AIChatAttachment,
  type AIChatMessage,
  type AIChatRole,
  type AIChatStrings,
  type AIChatVote,
} from './aiChatTurns';

/**
 * A conversation with a model: role-based turns, reasoning block, streaming
 * dots, per-turn actions and a composer that turns into stop while
 * generating. Presentational and controlled; the transport stays with the app
 * — pair it with `useAIChatStream` to feed it from any async iterator.
 *
 * Follows the stream only while the reader is at the bottom and offers a
 * "jump to latest" button otherwise. The start and end of a generation are
 * announced with `AccessibilityInfo.announceForAccessibility` (the native
 * counterpart of the web `useAnnounce` live region). Divergences: assistant
 * text is plain (render Markdown through `renderContent` with the `/ui`
 * `Markdown`), and `showLineNumbers` is ignored. A tapped
 * suggestion goes through the composer's send path, so its failure reaches
 * `onSendError` too.
 */
export function AIChat({
  messages,
  onSend,
  onStop,
  pending = false,
  suggestions = [],
  votes,
  header,
  emptyState,
  showSystem = false,
  locale,
  placeholder,
  composerActions,
  composerRef,
  composerFooter,
  composerDisabled,
  maxRows,
  onSendError,
  style,
  ...rest
}: AIChatProps) {
  const { onRegenerate, onEditSubmit, onFeedback, onRetry, renderAvatar, renderContent, defaultReasoningOpen, showLineNumbers, ...viewProps } = rest;
  const styles = useStyles(createStyles);
  const strings = useAIChatStrings(locale);
  const turns = visibleTurns({ messages, showSystem });
  const streaming = isGenerating(messages);
  const generating = pending || streaming;
  const newestAssistant = lastAssistantId(messages);
  const { scroll, atBottom, onScroll, onContentSizeChange, jumpToLatest } = useThreadFollow();
  useGenerationAnnouncements(generating, strings.generating, strings.done);

  const showSuggestions = turns.length === 0 && suggestions.length > 0 && onSend !== undefined;

  return (
    <View style={[styles.panel, style]} {...viewProps}>
      {header ? <View style={styles.header}>{renderTextChildren(header, styles.text)}</View> : null}
      <View style={styles.threadWrapper}>
        <ScrollView
          ref={scroll}
          style={styles.thread}
          contentContainerStyle={styles.threadContent}
          role="log"
          accessibilityLabel={strings.thread}
          scrollEventThrottle={64}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          onContentSizeChange={onContentSizeChange}>
          {turns.length === 0 && !showSuggestions
            ? (emptyState !== undefined ? renderTextChildren(emptyState, styles.text) : <EmptyState title={strings.empty} description={strings.emptyHint} />)
            : turns.map((message) => (
                <AIChatTurn
                  key={message.id}
                  message={message}
                  locale={locale}
                  canRegenerate={message.id === newestAssistant && message.streaming !== true}
                  onRegenerate={onRegenerate}
                  onFeedback={onFeedback}
                  onEditSubmit={onEditSubmit}
                  onEditError={onSendError}
                  onRetry={onRetry}
                  renderAvatar={renderAvatar}
                  renderContent={renderContent}
                  vote={votes?.[message.id]}
                  defaultReasoningOpen={defaultReasoningOpen}
                  showLineNumbers={showLineNumbers}
                />
              ))}
          {showSuggestions ? (
            <AIChatSuggestions suggestions={suggestions} strings={strings} onPick={(text) => void (onSend && sendDraft(onSend, text, onSendError))} />
          ) : null}
          {pending && !streaming ? <AIChatThinking strings={strings} /> : null}
        </ScrollView>
        {!atBottom && turns.length > 0 ? (
          <AIChatJumpButton strings={strings} onPress={jumpToLatest} />
        ) : null}
      </View>
      {onSend ? (
        <AIChatComposer
          ref={composerRef}
          onSend={onSend}
          onStop={onStop}
          generating={generating}
          locale={locale}
          placeholder={placeholder}
          actions={composerActions}
          footer={composerFooter}
          disabled={composerDisabled}
          maxRows={maxRows}
          onError={onSendError}
        />
      ) : null}
    </View>
  );
}
