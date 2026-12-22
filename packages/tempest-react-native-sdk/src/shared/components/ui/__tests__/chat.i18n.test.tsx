import { render, screen } from '@testing-library/react-native';

import { AIChat, aiChatStrings, type AIChatMessage } from '../AIChat';
import { Chat, type ChatMessage } from '../Chat';
import { dayLabel } from '../Chat/chatGroups';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

const now = new Date(2026, 4, 10, 12, 0).getTime();
const messages: ChatMessage[] = [{ id: 'm1', authorId: 'me', body: 'Oi', sentAt: now }];
const turns: AIChatMessage[] = [{ id: 'u1', role: 'user', content: 'Oi' }];

const chat = (props: Partial<React.ComponentProps<typeof Chat>> = {}) => (
  <Chat messages={messages} currentUserId="me" now={now} onSend={jest.fn()} {...props} />
);
const aiChat = (props: Partial<React.ComponentProps<typeof AIChat>> = {}) => (
  <AIChat messages={turns} onSend={jest.fn()} {...props} />
);

describe('Chat i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(chat());
    expect(screen.getByText('Hoje')).toBeTruthy();
    expect(screen.getByPlaceholderText('Escreva uma mensagem')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', chat()));
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('You')).toBeTruthy();
    expect(screen.getByPlaceholderText('Write a message')).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys', async () => {
    await render(withLocale('es', chat(), { es: { 'tempest.chat.today': 'Hoy', 'tempest.chat.you': 'Tú' } }));
    expect(screen.getByText('Hoy')).toBeTruthy();
    expect(screen.getByText('Tú')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', chat({ locale: 'en' })));
    expect(screen.getByText('Today')).toBeTruthy();
    await render(withLocale('en', chat({ placeholder: 'Diga algo' })));
    expect(screen.getByPlaceholderText('Diga algo')).toBeTruthy();
  });

  it('keeps dayLabel pt-BR by default and accepts any tag', () => {
    expect(dayLabel(new Date(2026, 4, 10).getTime(), { now })).toBe('Hoje');
    expect(dayLabel(new Date(2026, 4, 10).getTime(), { now, locale: 'en-GB' })).toBe('Today');
  });
});

describe('AIChat i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(aiChat());
    expect(screen.getByLabelText('Pergunte alguma coisa…')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', aiChat()));
    expect(screen.getByLabelText('Ask anything…')).toBeTruthy();
    expect(screen.getByLabelText('You')).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys', async () => {
    await render(withLocale('es', aiChat(), { es: { 'tempest.aiChat.placeholder': 'Pregunta lo que sea' } }));
    expect(screen.getByLabelText('Pregunta lo que sea')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', aiChat({ locale: 'en' })));
    expect(screen.getByLabelText('Ask anything…')).toBeTruthy();
    await render(withLocale('en', aiChat({ placeholder: 'Pergunte' })));
    expect(screen.getByLabelText('Pergunte')).toBeTruthy();
  });

  it('keeps aiChatStrings as the built-in table, pt-BR by default', () => {
    expect(aiChatStrings('pt-BR').send).toBe('Enviar');
    expect(aiChatStrings('en-US').send).toBe('Send');
  });
});
