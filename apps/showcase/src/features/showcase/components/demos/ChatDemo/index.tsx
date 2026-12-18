import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Chat, type ChatMessage, SegmentedControl, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('chat')!;
const START = Date.now() - 10 * 60_000;

const INITIAL: ChatMessage[] = [
  { id: '1', authorId: 'ana', authorName: 'Ana', body: 'Oi! Conseguiu ver o relatório?', sentAt: START },
  { id: '2', authorId: 'ana', authorName: 'Ana', body: 'Mandei ontem à noite.', sentAt: START + 30_000 },
  {
    id: '3',
    authorId: 'me',
    body: 'Vi sim, ficou ótimo.',
    sentAt: START + 120_000,
    receipt: { deliveredTo: 1, readBy: 1, totalRecipients: 1 },
    reactions: [{ emoji: '❤️', count: 1 }],
  },
  { id: '4', authorId: 'me', body: 'Esta não saiu…', sentAt: START + 180_000, status: 'failed' },
];

export function ChatDemo() {
  const styles = useStyles(createStyles);
  const [messages, setMessages] = useState(INITIAL);
  const [typing, setTyping] = useState<'none' | 'one' | 'two'>('one');

  const patch = (id: string, update: Partial<ChatMessage>) =>
    setMessages((current) => current.map((m) => (m.id === id ? { ...m, ...update } : m)));

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Digitando
      </ThemedText>
      <SegmentedControl
        value={typing}
        onChange={setTyping}
        options={[
          { value: 'none', label: 'Ninguém' },
          { value: 'one', label: 'Ana' },
          { value: 'two', label: 'Ana e Bia' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.frame}>
        <Chat
          messages={messages}
          currentUserId="me"
          typing={typing === 'none' ? [] : typing === 'one' ? ['Ana'] : ['Ana', 'Bia']}
          onSend={(text) =>
            setMessages((current) => [
              ...current,
              { id: String(Date.now()), authorId: 'me', body: text, sentAt: Date.now(), status: 'sent' },
            ])
          }
          onRetry={(message) => patch(message.id, { status: 'sent' })}
          onReact={(message, emoji) =>
            patch(message.id, {
              reactions: message.reactions?.map((r) =>
                r.emoji === emoji ? { ...r, reacted: !r.reacted, count: r.count + (r.reacted ? -1 : 1) } : r
              ),
            })
          }
          messageActions={(message) => [
            { label: 'Apagar', danger: true, onSelect: () => patch(message.id, { deleted: true }) },
          ]}
        />
      </View>
    </PlaygroundFrame>
  );
}
