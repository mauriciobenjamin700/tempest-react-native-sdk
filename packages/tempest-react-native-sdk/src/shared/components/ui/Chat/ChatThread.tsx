import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { type TempestLocale, useTempestLocale } from '../../../../services/i18n/useTempestText';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ChatBubble, type ChatBubbleProps } from './ChatBubble';
import { dayLabel, type ChatMessage, type ChatSection, useChatStrings } from './chatGroups';
import { createStyles } from './styles.module';

/** Day headings and author runs of a thread. */
export function ChatSections({
  sections,
  locale,
  now,
  renderAvatar,
  ...bubble
}: Omit<ChatBubbleProps, 'message' | 'own' | 'locale'> & {
  sections: readonly ChatSection[];
  locale: TempestLocale | undefined;
  now?: number;
  renderAvatar?: (message: ChatMessage) => ReactNode;
}) {
  const styles = useStyles(createStyles);
  const strings = useChatStrings(locale);
  const resolvedLocale = useTempestLocale(locale);
  return sections.map((section) =>
    section.kind === 'day' ? (
      <View key={section.key} style={styles.day} role="heading">
        <Text style={styles.dayLabel}>{dayLabel(section.date, { locale: resolvedLocale, now, strings })}</Text>
      </View>
    ) : (
      <View key={section.key} style={[styles.run, section.own && styles.ownRun]}>
        {renderAvatar ? (
          <View style={styles.avatar} importantForAccessibility="no-hide-descendants" aria-hidden>
            {renderTextChildren(renderAvatar(section.messages[0]), styles.avatarText)}
          </View>
        ) : null}
        <View style={[styles.runBody, section.own && styles.ownRunBody]}>
          <Text style={styles.author}>
            {section.own ? strings.you : (section.authorName ?? section.authorId)}
          </Text>
          {section.messages.map((message) => (
            <ChatBubble key={message.id} message={message} own={section.own} locale={locale} {...bubble} />
          ))}
        </View>
      </View>
    )
  );
}
