import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

import type { ChatMessageAction } from './ChatActionsMenu';
import type { ChatMessage } from './chatGroups';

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
  /** Shown when there are no messages. A bare string is wrapped in a `Text`. */
  emptyState?: ReactNode;
  /** Gap that still keeps consecutive messages in one run. Default 5 min. */
  groupWindowMs?: number;
  /** Language of the labels (`tempest.chat.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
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
