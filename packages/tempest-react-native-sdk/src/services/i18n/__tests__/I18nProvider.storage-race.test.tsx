import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { I18nProvider, useI18n } from '../I18nProvider';
import type { StorageAdapter } from '../../../storage/types';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'en-US', languageCode: 'en' }] }));

function deferredStorage(stored: string) {
  const reads: ((value: string) => void)[] = [];
  const adapter: StorageAdapter = {
    getItem: jest.fn(() => new Promise<string | null>((resolve) => reads.push(resolve))),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  };
  return { adapter, resolveAll: () => reads.forEach((resolve) => resolve(stored)) };
}

function Sample() {
  const { locale, setLocale } = useI18n();
  return (
    <Pressable accessibilityRole="button" onPress={() => setLocale('es')}>
      <Text>{`locale:${locale}`}</Text>
    </Pressable>
  );
}

describe('I18nProvider storage', () => {
  it('keeps a setLocale made before the stored value is read', async () => {
    const { adapter, resolveAll } = deferredStorage('pt-BR');
    await render(
      <I18nProvider locale="en" messages={{ en: {}, 'pt-BR': {}, es: {} }} storageKey="loc" storage={adapter}>
        <Sample />
      </I18nProvider>
    );
    await fireEvent.press(screen.getByRole('button'));
    await act(async () => resolveAll());
    expect(screen.getByText('locale:es')).toBeTruthy();
  });

  it('reads storage once even when messages is a new object on every render', async () => {
    const { adapter, resolveAll } = deferredStorage('pt-BR');
    const tree = () => (
      <I18nProvider locale="en" messages={{ en: {}, 'pt-BR': {} }} storageKey="loc" storage={adapter}>
        <Sample />
      </I18nProvider>
    );
    const view = await render(tree());
    await view.rerender(tree());
    await view.rerender(tree());
    await act(async () => resolveAll());
    expect(adapter.getItem).toHaveBeenCalledTimes(1);
    expect(screen.getByText('locale:pt-BR')).toBeTruthy();
  });

  it('applies the stored locale of a new storageKey after an earlier setLocale', async () => {
    const values: Record<string, string> = { 'loc:ana': 'en', 'loc:bia': 'pt-BR' };
    const adapter: StorageAdapter = {
      getItem: jest.fn(async (key: string) => values[key] ?? null),
      setItem: jest.fn(async () => undefined),
      removeItem: jest.fn(async () => undefined),
    };
    const tree = (storageKey: string) => (
      <I18nProvider locale="en" messages={{ en: {}, 'pt-BR': {}, es: {} }} storageKey={storageKey} storage={adapter}>
        <Sample />
      </I18nProvider>
    );
    const view = await render(tree('loc:ana'));
    await fireEvent.press(screen.getByRole('button'));
    expect(screen.getByText('locale:es')).toBeTruthy();
    await act(async () => view.rerender(tree('loc:bia')));
    expect(screen.getByText('locale:pt-BR')).toBeTruthy();
  });
});
