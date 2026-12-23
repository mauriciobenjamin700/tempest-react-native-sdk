import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { type TempestLocale, useTempestLocale } from '../../../../services/i18n/useTempestText';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Collapsible } from '../Collapsible';
import { Image } from '../Image';
import { AIChatTurnActions } from './AIChatTurnActions';
import { AIChatTurnEditor } from './AIChatTurnEditor';
import {
  formatAttachmentSize,
  roleLabel,
  turnTime,
  useAIChatStrings,
  type AIChatMessage,
  type AIChatVote,
} from './aiChatTurns';
import { createStyles } from './styles.module';

/** Props for {@link AIChatTurn}. Same API as the web SDK. */
export interface AIChatTurnProps {
  message: AIChatMessage;
  /** Language of the labels (`tempest.aiChat.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Offer the regenerate control (newest assistant turn only). */
  canRegenerate?: boolean;
  onRegenerate?: (message: AIChatMessage) => void;
  onFeedback?: (message: AIChatMessage, vote: AIChatVote) => void;
  /** Enables the edit control on a user turn. */
  onEditSubmit?: (message: AIChatMessage, text: string) => void | Promise<void>;
  onEditError?: (error: unknown) => void;
  onRetry?: (message: AIChatMessage) => void;
  renderAvatar?: (message: AIChatMessage) => ReactNode;
  /** Render the body yourself — a Markdown renderer, a tool-call card, a chart. */
  renderContent?: (message: AIChatMessage) => ReactNode;
  /** Rating to show as selected; omit to keep it local. */
  vote?: AIChatVote;
  /** Reasoning blocks start expanded. Default `false`. */
  defaultReasoningOpen?: boolean;
  /** Accepted for parity and ignored: the body is plain text unless `renderContent` replaces it. */
  showLineNumbers?: boolean;
}

/**
 * One turn of a conversation with a model: header, attachments, reasoning,
 * body (plain text — see {@link AIChatMessage.content}), typing dots while it
 * streams, error with retry, and the action row once it finished.
 */
export function AIChatTurn({
  message,
  locale,
  canRegenerate = false,
  onRegenerate,
  onFeedback,
  onEditSubmit,
  onEditError,
  onRetry,
  renderAvatar,
  renderContent,
  vote,
  defaultReasoningOpen = false,
}: AIChatTurnProps) {
  const styles = useStyles(createStyles);
  const strings = useAIChatStrings(locale);
  const resolvedLocale = useTempestLocale(locale);
  const [editing, setEditing] = useState(false);
  const { role, content, reasoning, streaming, error, model, createdAt, attachments } = message;
  const isUser = role === 'user';
  const body = renderContent ? renderTextChildren(renderContent(message), styles.text) : content ? <Text style={styles.text} selectable>{content}</Text> : null;

  return (
    <View
      style={[styles.turn, isUser && styles.userTurn, role === 'system' && styles.systemTurn]}
      aria-busy={streaming || undefined}
      accessibilityLabel={roleLabel(role, strings)}>
      <View style={styles.turnHeader}>
        {renderAvatar ? <View aria-hidden>{renderTextChildren(renderAvatar(message), styles.avatarText)}</View> : null}
        {!isUser ? <Text style={styles.role}>{roleLabel(role, strings)}</Text> : null}
        {model && !isUser ? <Text style={styles.meta}>{model}</Text> : null}
        {createdAt !== undefined ? <Text style={styles.meta}>{turnTime(createdAt, resolvedLocale)}</Text> : null}
      </View>
      {attachments && attachments.length > 0 ? (
        <View style={styles.attachments}>
          {attachments.map((attachment) =>
            attachment.url ? (
              <Image key={attachment.id} src={attachment.url} alt={attachment.name} style={styles.thumb} />
            ) : (
              <View key={attachment.id} style={styles.attachment} accessibilityLabel={`${strings.attachment}: ${attachment.name}`}>
                <Text style={styles.role}>{attachment.name}</Text>
                <Text style={styles.meta}>
                  {attachment.size !== undefined ? formatAttachmentSize(attachment.size) : attachment.mimeType}
                </Text>
              </View>
            )
          )}
        </View>
      ) : null}
      {reasoning ? (
        <Collapsible title={strings.reasoning} defaultOpen={defaultReasoningOpen || (streaming === true && content === '')}>
          <Text style={styles.reasoningText}>{reasoning}</Text>
        </Collapsible>
      ) : null}
      {editing && onEditSubmit ? (
        <AIChatTurnEditor
          message={message}
          strings={strings}
          onEditSubmit={onEditSubmit}
          onEditError={onEditError}
          onClose={() => setEditing(false)}
        />
      ) : (
        <View style={isUser ? styles.userBody : styles.body}>
          {body}
          {streaming === true && content === '' ? (
            <View style={styles.dots} aria-hidden>
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          ) : null}
        </View>
      )}
      {error ? (
        <View style={styles.error} role="alert">
          <Text style={styles.errorText}>{error}</Text>
          {onRetry ? (
            <Pressable accessibilityRole="button" onPress={() => onRetry(message)}>
              <Text style={styles.linkText}>{strings.retry}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {!streaming && !editing ? (
        <AIChatTurnActions
          message={message}
          strings={strings}
          canRegenerate={canRegenerate}
          onRegenerate={onRegenerate}
          onFeedback={onFeedback}
          onEdit={onEditSubmit ? () => setEditing(true) : undefined}
          vote={vote}
        />
      ) : null}
    </View>
  );
}
