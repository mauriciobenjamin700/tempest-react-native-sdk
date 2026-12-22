import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { Catalog } from '../createI18n';
import { I18nProvider } from '../I18nProvider';
import type { MessageTable } from '../tempestLocale';
import { useTempestLocale, useTempestText } from '../useTempestText';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const TABLE = {
  'pt-BR': {
    'tempest.sample.close': 'Fechar',
    'tempest.sample.hello': 'Olá, {name}',
    'tempest.sample.items_one': '{count} item',
    'tempest.sample.items_other': '{count} itens',
  },
  en: {
    'tempest.sample.close': 'Close',
    'tempest.sample.hello': 'Hi, {name}',
    'tempest.sample.items_one': '{count} item',
    'tempest.sample.items_other': '{count} items',
  },
} as const satisfies MessageTable<string>;

function withProvider(locale: string, messages: Catalog = {}) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nProvider locale={locale} messages={messages} storageKey={null}>
        {children}
      </I18nProvider>
    );
  };
}

describe('useTempestText', () => {
  it('reads pt-BR with no provider and no prop', async () => {
    const { result } = await renderHook(() => useTempestText(TABLE));
    expect(result.current.locale).toBe('pt-BR');
    expect(result.current.t('tempest.sample.close')).toBe('Fechar');
    expect(result.current.t('tempest.sample.hello', { name: 'Ana' })).toBe('Olá, Ana');
    expect(result.current.plural('tempest.sample.items', 2)).toBe('2 itens');
  });

  it('reads the English table under an en-* provider without tempest keys', async () => {
    const { result } = await renderHook(() => useTempestText(TABLE), {
      wrapper: withProvider('en-US'),
    });
    expect(result.current.locale).toBe('en-US');
    expect(result.current.t('tempest.sample.close')).toBe('Close');
    expect(result.current.plural('tempest.sample.items', 1)).toBe('1 item');
    expect(result.current.plural('tempest.sample.items', 3)).toBe('3 items');
  });

  it('lets the app catalog override a tempest key, in any language', async () => {
    const messages: Catalog = {
      es: { 'tempest.sample.close': 'Cerrar', 'tempest.sample.items_other': '{count} cosas' },
    };
    const { result } = await renderHook(() => useTempestText(TABLE), {
      wrapper: withProvider('es', messages),
    });
    expect(result.current.t('tempest.sample.close')).toBe('Cerrar');
    expect(result.current.t('tempest.sample.hello', { name: 'Ana' })).toBe('Olá, Ana');
    expect(result.current.plural('tempest.sample.items', 4)).toBe('4 cosas');
  });

  it('gives the explicit locale prop the SDK table, skipping the catalog', async () => {
    const messages: Catalog = { 'pt-BR': { 'tempest.sample.close': 'Sair' } };
    const { result } = await renderHook(() => useTempestText(TABLE, 'en'), {
      wrapper: withProvider('pt-BR', messages),
    });
    expect(result.current.locale).toBe('en');
    expect(result.current.t('tempest.sample.close')).toBe('Close');
  });

  it('treats any non-English tag, including the legacy pt, as pt-BR', async () => {
    const { result } = await renderHook(() => useTempestText(TABLE, 'pt'));
    expect(result.current.t('tempest.sample.close')).toBe('Fechar');
  });
});

describe('useTempestLocale', () => {
  it('prefers the prop, then the provider, then pt-BR', async () => {
    const none = await renderHook(() => useTempestLocale());
    expect(none.result.current).toBe('pt-BR');
    const provided = await renderHook(() => useTempestLocale(), { wrapper: withProvider('en-GB') });
    expect(provided.result.current).toBe('en-GB');
    const explicit = await renderHook(() => useTempestLocale('es'), { wrapper: withProvider('en-GB') });
    expect(explicit.result.current).toBe('es');
  });
});
