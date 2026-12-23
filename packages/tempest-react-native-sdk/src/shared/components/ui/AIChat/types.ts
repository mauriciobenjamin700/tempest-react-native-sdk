import type { ReactNode, Ref } from 'react';
import type { ViewProps } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import type { AIChatComposerHandle } from './AIChatComposer';
import type { AIChatMessage, AIChatVote } from './aiChatTurns';

/** Props for {@link AIChat}. Same API as the web SDK. */
export type AIChatProps = Omit<ViewProps, 'children'> & {
  /** The transcript, oldest first. Never reordered. */
  messages: readonly AIChatMessage[];
  onSend?: (text: string) => void | Promise<void>;
  onStop?: () => void;
  onRegenerate?: (message: AIChatMessage) => void;
  onEditSubmit?: (message: AIChatMessage, text: string) => void | Promise<void>;
  onFeedback?: (message: AIChatMessage, vote: AIChatVote) => void;
  onRetry?: (message: AIChatMessage) => void;
  /** The request is out and nothing has arrived yet. */
  pending?: boolean;
  suggestions?: readonly string[];
  renderAvatar?: (message: AIChatMessage) => ReactNode;
  /** Replaces a turn's body. A bare string result is wrapped in a `Text`. */
  renderContent?: (message: AIChatMessage) => ReactNode;
  votes?: Readonly<Record<string, AIChatVote>>;
  header?: ReactNode;
  /** Shown on an empty transcript. A bare string is wrapped in a `Text`. */
  emptyState?: ReactNode;
  showSystem?: boolean;
  defaultReasoningOpen?: boolean;
  /**
   * Accepted for parity and ignored: turns render as plain text. With
   * `renderContent` and `Markdown`, pass `showLineNumbers` to `Markdown` instead.
   */
  showLineNumbers?: boolean;
  /** Language of the labels (`tempest.aiChat.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  placeholder?: string;
  composerActions?: ReactNode;
  composerRef?: Ref<AIChatComposerHandle>;
  composerFooter?: ReactNode;
  composerDisabled?: boolean;
  maxRows?: number;
  onSendError?: (error: unknown) => void;
};
