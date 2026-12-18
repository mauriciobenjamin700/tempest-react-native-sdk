import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { useAIChatStream, type AIChatStreamRequest } from 'tempest-react-native-sdk/hooks';
import { AIChat } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('ai-chat')!;

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function* fakeModel({ prompt, signal }: AIChatStreamRequest) {
  yield { reasoning: `O usuário perguntou: "${prompt}". Vou responder em partes.` };
  const answer = `Resposta simulada para "${prompt}". Cada palavra chega como um pedaço do stream, sem nenhuma dependência de rede.`;
  for (const word of answer.split(' ')) {
    await wait(80, signal);
    if (signal.aborted) return;
    yield `${word} `;
  }
}

export function AIChatDemo() {
  const styles = useStyles(createStyles);
  const chat = useAIChatStream({ stream: fakeModel, model: 'demo-model' });

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.frame}>
        <AIChat
          messages={chat.messages}
          onSend={chat.onSend}
          onStop={chat.onStop}
          onRegenerate={chat.onRegenerate}
          onRetry={chat.onRetry}
          onEditSubmit={chat.onEditSubmit}
          onFeedback={() => undefined}
          suggestions={['Resuma o último relatório', 'Quais pedidos atrasaram?']}
          composerFooter="Respostas simuladas localmente"
        />
      </View>
    </PlaygroundFrame>
  );
}
