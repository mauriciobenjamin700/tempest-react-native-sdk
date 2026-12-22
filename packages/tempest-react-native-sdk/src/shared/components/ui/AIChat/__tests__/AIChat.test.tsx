import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { AccessibilityInfo } from 'react-native';

import { useAIChatStream } from '../../../../hooks/useAIChatStream';

import { AIChat, isGenerating, lastAssistantId, tailSignature, visibleTurns, type AIChatMessage } from '../index';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

const turns: AIChatMessage[] = [
  { id: 's', role: 'system', content: 'secret prompt' },
  { id: 'u1', role: 'user', content: 'Quanto é 2+2?' },
  { id: 'a1', role: 'assistant', content: '4', model: 'tiny', reasoning: 'soma simples' },
];

function StreamingChat() {
  const chat = useAIChatStream({ stream: () => new Promise<void>(() => undefined) });
  return (
    <AIChat
      messages={chat.messages}
      onSend={chat.onSend}
      onStop={chat.onStop}
      onEditSubmit={chat.onEditSubmit}
    />
  );
}

describe('aiChatTurns helpers', () => {
  test('filter system turns, detect streaming and find the newest answer', () => {
    expect(visibleTurns({ messages: turns }).map((t) => t.id)).toEqual(['u1', 'a1']);
    expect(visibleTurns({ messages: turns, showSystem: true })).toHaveLength(3);
    expect(isGenerating(turns)).toBe(false);
    expect(lastAssistantId(turns)).toBe('a1');
    expect(tailSignature([])).toBe('0');
    expect(tailSignature(turns)).not.toBe(tailSignature([...turns.slice(0, 2), { ...turns[2], content: '42' }]));
  });
});

describe('AIChat', () => {
  test('renders turns without the system prompt, with model and reasoning', async () => {
    const { getByText, queryByText } = await render(<AIChat messages={turns} />);
    expect(queryByText('secret prompt')).toBeNull();
    expect(getByText('Quanto é 2+2?')).toBeTruthy();
    expect(getByText('tiny')).toBeTruthy();
    expect(getByText('Raciocínio')).toBeTruthy();
    expect(queryByText('soma simples')).toBeNull();
    await fireEvent.press(getByText('Raciocínio'));
    expect(getByText('soma simples')).toBeTruthy();
  });

  test('sends a suggestion on an empty transcript', async () => {
    const onSend = jest.fn();
    const { getByText } = await render(<AIChat messages={[]} onSend={onSend} suggestions={['Resuma']} />);
    await fireEvent.press(getByText('Resuma'));
    expect(onSend).toHaveBeenCalledWith('Resuma');
  });

  test('routes a rejected suggestion send to onSendError', async () => {
    const failure = new Error('offline');
    const onSend = jest.fn(() => Promise.reject(failure));
    const onSendError = jest.fn();
    const { getByText } = await render(
      <AIChat messages={[]} onSend={onSend} onSendError={onSendError} suggestions={['Resuma']} />
    );
    await fireEvent.press(getByText('Resuma'));
    await waitFor(() => expect(onSendError).toHaveBeenCalledWith(failure));
  });

  test('turns send into stop while streaming and hides the actions', async () => {
    const onStop = jest.fn();
    const streaming: AIChatMessage[] = [turns[1], { id: 'a2', role: 'assistant', content: '', streaming: true }];
    const { getByText, getAllByLabelText } = await render(
      <AIChat messages={streaming} onSend={jest.fn()} onStop={onStop} />
    );
    expect(getAllByLabelText('Copiar')).toHaveLength(1);
    await fireEvent.press(getByText('Parar'));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  test('announces the start and end of a generation', async () => {
    const spy = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    const { rerender } = await render(<AIChat messages={turns} pending />);
    expect(spy).toHaveBeenLastCalledWith('Gerando resposta');
    await rerender(<AIChat messages={turns} />);
    expect(spy).toHaveBeenLastCalledWith('Resposta concluída');
    spy.mockRestore();
  });

  test('copies, rates once per vote and regenerates the newest answer', async () => {
    const onFeedback = jest.fn();
    const onRegenerate = jest.fn();
    const { getAllByLabelText, getByLabelText } = await render(
      <AIChat messages={turns} onFeedback={onFeedback} onRegenerate={onRegenerate} />
    );
    await act(async () => {
      fireEvent.press(getAllByLabelText('Copiar')[1]);
    });
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('4');
    await waitFor(() => expect(getByLabelText('Copiado')).toBeTruthy());
    await fireEvent.press(getByLabelText('Boa resposta'));
    await fireEvent.press(getByLabelText('Boa resposta'));
    expect(onFeedback).toHaveBeenCalledTimes(1);
    expect(onFeedback).toHaveBeenCalledWith(turns[2], 'up');
    expect(getByLabelText('Boa resposta').props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(getByLabelText('Gerar de novo'));
    expect(onRegenerate).toHaveBeenCalledWith(turns[2]);
  });

  test('edits a user turn and shows retry on an errored turn', async () => {
    const onEditSubmit = jest.fn().mockResolvedValue(undefined);
    const onRetry = jest.fn();
    const failed: AIChatMessage[] = [turns[1], { id: 'a3', role: 'assistant', content: '', error: 'Falhou' }];
    const { getByLabelText, getByText } = await render(
      <AIChat messages={failed} onEditSubmit={onEditSubmit} onRetry={onRetry} />
    );
    expect(getByText('Falhou')).toBeTruthy();
    await fireEvent.press(getByText('Tentar de novo'));
    expect(onRetry).toHaveBeenCalledWith(failed[1]);
    await fireEvent.press(getByLabelText('Editar'));
    await fireEvent.changeText(getByLabelText('Editando a mensagem'), 'Quanto é 3+3?');
    await act(async () => {
      fireEvent.press(getByText('Enviar edição'));
    });
    expect(onEditSubmit).toHaveBeenCalledWith(failed[0], 'Quanto é 3+3?');
  });

  test('wraps string slots and renderContent results in Text', async () => {
    const { getByText } = await render(
      <AIChat
        messages={turns}
        onSend={jest.fn()}
        composerActions="Modelo"
        renderContent={(message) => message.content.toUpperCase()}
      />
    );
    expect(getByText('QUANTO É 2+2?').type).toBe('Text');
    expect(getByText('Modelo').type).toBe('Text');
    const empty = await render(<AIChat messages={[]} emptyState="Comece aqui" />);
    expect(empty.getByText('Comece aqui').type).toBe('Text');
  });

  test('wraps a string avatar in Text', async () => {
    const { getAllByText } = await render(
      <AIChat messages={turns} renderAvatar={(message) => message.role[0].toUpperCase()} />
    );
    expect(getAllByText('U', { includeHiddenElements: true })[0].type).toBe('Text');
  });

  test('the copied state resets and a clipboard failure is handled', async () => {
    jest.useFakeTimers();
    try {
      const { getAllByLabelText, getByLabelText, queryByLabelText } = await render(<AIChat messages={turns} />);
      await act(async () => {
        fireEvent.press(getAllByLabelText('Copiar')[1]);
      });
      expect(getByLabelText('Copiado')).toBeTruthy();
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });
      expect(queryByLabelText('Copiado')).toBeNull();
      jest.mocked(Clipboard.setStringAsync).mockRejectedValueOnce(new Error('denied'));
      await act(async () => {
        fireEvent.press(getAllByLabelText('Copiar')[1]);
      });
      expect(queryByLabelText('Copiado')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  test('with useAIChatStream the composer clears and the editor closes while streaming', async () => {
    const { getByLabelText, getByText, queryByLabelText } = await render(<StreamingChat />);
    const field = getByLabelText('Pergunte alguma coisa…');
    await fireEvent.changeText(field, 'Oi');
    await act(async () => {
      fireEvent.press(getByText('Enviar'));
    });
    expect(getByText('Parar')).toBeTruthy();
    expect(getByLabelText('Pergunte alguma coisa…').props.value).toBe('');
    await fireEvent.press(getByLabelText('Editar'));
    await fireEvent.changeText(getByLabelText('Editando a mensagem'), 'Olá');
    await act(async () => {
      fireEvent.press(getByText('Enviar edição'));
    });
    expect(queryByLabelText('Editando a mensagem')).toBeNull();
    expect(getByText('Olá')).toBeTruthy();
    expect(getByText('Parar')).toBeTruthy();
  });
});
