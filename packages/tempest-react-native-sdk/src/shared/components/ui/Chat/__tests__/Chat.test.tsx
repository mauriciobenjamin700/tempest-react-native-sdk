import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { ChatActionsMenu } from '../ChatActionsMenu';
import { Chat, type ChatMessage } from '../index';

const now = new Date(2026, 4, 10, 12, 0).getTime();

const messages: ChatMessage[] = [
  { id: 'm1', authorId: 'ana', authorName: 'Ana', body: 'Oi!', sentAt: now - 60_000 },
  {
    id: 'm2',
    authorId: 'me',
    body: 'Tudo bem?',
    sentAt: now - 30_000,
    status: 'failed',
    reactions: [{ emoji: '👍', count: 2, reacted: true }],
    quote: { messageId: 'm1', senderName: 'Ana', excerpt: 'Oi!' },
  },
  { id: 'm3', authorId: 'ana', body: 'secret', sentAt: now, deleted: true },
];

describe('Chat', () => {
  test('renders runs, own label, day heading, tombstone and typing indicator', async () => {
    const { getByText, getAllByText, queryByText, getByLabelText } = await render(
      <Chat messages={messages} currentUserId="me" now={now} typing={['Ana']} />
    );
    expect(getByText('Hoje')).toBeTruthy();
    expect(getAllByText('Ana')).toHaveLength(2);
    expect(getByText('ana')).toBeTruthy();
    expect(getByText('Você')).toBeTruthy();
    expect(getByText('Tudo bem?')).toBeTruthy();
    expect(queryByText('secret')).toBeNull();
    expect(getByText(/Esta mensagem foi apagada/)).toBeTruthy();
    expect(getByText('Ana está digitando…')).toBeTruthy();
    expect(getByLabelText('Falhou ao enviar')).toBeTruthy();
  });

  test('labels a quote without senderName neutrally instead of with the message id', async () => {
    const quoted: ChatMessage[] = [
      { id: 'q1', authorId: 'me', body: 'Certo', sentAt: now, quote: { messageId: 'm-42', excerpt: 'Oi!' } },
    ];
    const { getByText, queryByText, getByLabelText, rerender } = await render(
      <Chat messages={quoted} currentUserId="me" now={now} />
    );
    expect(getByText('Em resposta a uma mensagem')).toBeTruthy();
    expect(getByLabelText('Em resposta a uma mensagem: Oi!')).toBeTruthy();
    expect(queryByText(/m-42/)).toBeNull();
    await rerender(<Chat messages={quoted} currentUserId="me" now={now} locale="en" />);
    expect(getByText('Replying to a message')).toBeTruthy();
  });

  test('shows the empty state when there are no messages', async () => {
    const { getByText } = await render(<Chat messages={[]} locale="en" />);
    expect(getByText('No messages yet')).toBeTruthy();
  });

  test('emits retry, reaction and quote intents with the message', async () => {
    const onRetry = jest.fn();
    const onReact = jest.fn();
    const onQuoteClick = jest.fn();
    const { getByText, getByLabelText } = await render(
      <Chat
        messages={messages}
        currentUserId="me"
        onRetry={onRetry}
        onReact={onReact}
        onQuoteClick={onQuoteClick}
      />
    );
    await fireEvent.press(getByText('Tentar de novo'));
    expect(onRetry).toHaveBeenCalledWith(messages[1]);
    const chip = getByLabelText('👍, 2 pessoas');
    expect(chip.props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(chip);
    expect(onReact).toHaveBeenCalledWith(messages[1], '👍');
    await fireEvent.press(getByLabelText('Ana: Oi!'));
    expect(onQuoteClick).toHaveBeenCalledWith(messages[1]);
  });

  test('opens the message actions and runs the selected one', async () => {
    const onSelect = jest.fn();
    const { getAllByLabelText, getByText } = await render(
      <Chat
        messages={messages.slice(0, 1)}
        messageActions={() => [{ label: 'Responder', onSelect }, { separator: true }]}
      />
    );
    await fireEvent.press(getAllByLabelText('Ações da mensagem')[0]);
    await fireEvent.press(getByText('Responder'));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('sends the trimmed draft and clears it on success', async () => {
    const onSend = jest.fn().mockResolvedValue(undefined);
    const { getByPlaceholderText, getByText } = await render(<Chat messages={[]} onSend={onSend} />);
    const field = getByPlaceholderText('Escreva uma mensagem');
    await fireEvent.changeText(field, '  olá  ');
    await act(async () => {
      fireEvent.press(getByText('Enviar'));
    });
    expect(onSend).toHaveBeenCalledWith('olá');
    await waitFor(() => expect(field.props.value).toBe(''));
  });

  test('keeps the draft and reports a rejected send', async () => {
    const failure = new Error('offline');
    const onSend = jest.fn().mockRejectedValue(failure);
    const onSendError = jest.fn();
    const { getByPlaceholderText, getByText } = await render(
      <Chat messages={[]} onSend={onSend} onSendError={onSendError} />
    );
    const field = getByPlaceholderText('Escreva uma mensagem');
    await fireEvent.changeText(field, 'olá');
    await act(async () => {
      fireEvent.press(getByText('Enviar'));
    });
    expect(onSendError).toHaveBeenCalledWith(failure);
    expect(field.props.value).toBe('olá');
  });

  test('wraps string slots in Text so they render on native', async () => {
    const { getByText } = await render(
      <Chat messages={[]} emptyState="Nenhuma mensagem" onSend={jest.fn()} composerActions="Anexar" />
    );
    expect(getByText('Nenhuma mensagem').type).toBe('Text');
    expect(getByText('Anexar').type).toBe('Text');
  });

  test('wraps a string avatar in Text', async () => {
    const { getAllByText } = await render(
      <Chat messages={messages} currentUserId="me" now={now} renderAvatar={(message) => (message.authorName ?? message.authorId)[0]} />
    );
    expect(getAllByText('A', { includeHiddenElements: true })[0].type).toBe('Text');
  });

  test('the actions menu claims touches on its padding so the backdrop does not close it', async () => {
    const onClose = jest.fn();
    const onSelect = jest.fn();
    const { getAllByLabelText, getByText } = await render(
      <ChatActionsMenu visible title="Ações" onClose={onClose} items={[{ label: 'Copiar', onSelect }, { separator: true }]} />
    );
    const menu = getAllByLabelText('Ações')[1];
    expect(menu.props.role).toBe('menu');
    expect(menu.props.onStartShouldSetResponder?.()).toBe(true);
    await fireEvent.press(getByText('Copiar'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
