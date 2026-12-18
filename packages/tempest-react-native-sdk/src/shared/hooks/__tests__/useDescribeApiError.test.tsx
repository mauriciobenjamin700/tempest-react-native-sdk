import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { TempestApiError } from '../../../services/http/errors';
import { I18nProvider } from '../../../services/i18n/I18nProvider';
import { useDescribeApiError } from '../useDescribeApiError';

jest.mock('expo-localization', () => ({ getLocales: () => [] }));

const offline = new TempestApiError({ status: 0, detail: '' });

describe('useDescribeApiError', () => {
  it('uses the pt-BR sentences without a provider', async () => {
    const { result } = await renderHook(() => useDescribeApiError());
    expect(result.current(offline, 'x')).toMatch(/^Sem conexão/);
  });

  it('uses the catalog text, then the built-in sentence of the active locale', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider
        locale="en"
        storageKey={null}
        messages={{ en: { 'tempest.error.validation': 'Fix the fields' } }}>
        {children}
      </I18nProvider>
    );
    const { result } = await renderHook(() => useDescribeApiError(), { wrapper });
    const invalid = new TempestApiError({ status: 422, detail: 'Erro 422', fields: { a: 'x', b: 'y' } });
    expect(result.current(invalid, 'x')).toBe('Fix the fields');
    expect(result.current(offline, 'x')).toMatch(/^Can't reach the server/);
    expect(result.current(offline, 'x', { offline: 'Custom' })).toBe('Custom');
  });
});
