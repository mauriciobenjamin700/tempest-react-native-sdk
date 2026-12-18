import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { getLocales } from 'expo-localization';
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';

import { I18nProvider, useI18n, useTranslate } from '../I18nProvider';
import { resolveDeviceLocale } from '../deviceLocale';
import { createMemoryStorage } from '../../../storage/memoryStorage';

jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));

const mockedGetLocales = getLocales as jest.Mock;

const messages = {
  en: { hello: 'Hi, {name}' },
  'pt-BR': { hello: 'Olá, {name}' },
};

function deviceLocales(...tags: string[]) {
  mockedGetLocales.mockReturnValue(
    tags.map((tag) => ({ languageTag: tag, languageCode: tag.split('-')[0] }))
  );
}

describe('I18nProvider', () => {
  beforeEach(() => deviceLocales('en-US'));

  it('translates and switches locale on press', async () => {
    function Sample() {
      const { t, setLocale } = useI18n();
      return (
        <Pressable accessibilityRole="button" onPress={() => setLocale('en')}>
          <Text>{t('hello', { name: 'Mau' })}</Text>
        </Pressable>
      );
    }
    await render(
      <I18nProvider locale="pt-BR" messages={messages} storageKey={null}>
        <Sample />
      </I18nProvider>
    );
    expect(screen.getByText('Olá, Mau')).toBeTruthy();
    fireEvent.press(screen.getByRole('button'));
    expect(await screen.findByText('Hi, Mau')).toBeTruthy();
  });

  it('defaults to the matching device locale when locale is omitted', async () => {
    deviceLocales('fr-FR', 'pt-PT');
    function Sample() {
      return <Text>{useTranslate()('hello', { name: 'A' })}</Text>;
    }
    await render(
      <I18nProvider messages={messages} storageKey={null}>
        <Sample />
      </I18nProvider>
    );
    expect(screen.getByText('Olá, A')).toBeTruthy();
  });

  it('restores and persists the chosen locale through the storage adapter', async () => {
    const storage = createMemoryStorage({ loc: 'en' });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider locale="pt-BR" messages={messages} storageKey="loc" storage={storage}>
        {children}
      </I18nProvider>
    );
    const { result } = await renderHook(() => useI18n(), { wrapper });
    await waitFor(() => expect(result.current.locale).toBe('en'));
    await act(async () => result.current.setLocale('pt-BR'));
    expect(await storage.getItem('loc')).toBe('pt-BR');
  });

  it('ignores a stored locale missing from the catalog', async () => {
    const storage = createMemoryStorage({ loc: 'ru' });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider locale="pt-BR" messages={messages} storageKey="loc" storage={storage}>
        {children}
      </I18nProvider>
    );
    const { result } = await renderHook(() => useI18n(), { wrapper });
    await act(async () => undefined);
    expect(result.current.locale).toBe('pt-BR');
    expect(result.current.availableLocales).toEqual(['en', 'pt-BR']);
  });

  it('throws outside a provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => useI18n())).rejects.toThrow('useI18n must be used inside');
  });
});

describe('resolveDeviceLocale', () => {
  it('matches exact tags, then language codes, else null', () => {
    deviceLocales('pt-BR');
    expect(resolveDeviceLocale(['en', 'pt-BR'])).toBe('pt-BR');
    deviceLocales('de-DE', 'en-GB');
    expect(resolveDeviceLocale(['pt-BR', 'en'])).toBe('en');
    deviceLocales('ja-JP');
    expect(resolveDeviceLocale(['en'])).toBeNull();
    expect(resolveDeviceLocale()).toBe('ja-JP');
  });

  it('returns null when the native module throws', () => {
    mockedGetLocales.mockImplementation(() => {
      throw new Error('missing');
    });
    expect(resolveDeviceLocale(['en'])).toBeNull();
  });
});
