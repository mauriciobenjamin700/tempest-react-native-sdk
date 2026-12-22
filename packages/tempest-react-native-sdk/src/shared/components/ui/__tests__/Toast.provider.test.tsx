import { renderHook } from '@testing-library/react-native';

import { MissingProviderError, useToast } from '../../../../sdk/ui';

describe('useToast outside a ToastProvider', () => {
  it('throws MissingProviderError naming the hook and the provider', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    let thrown: unknown;
    try {
      await renderHook(() => useToast());
    } catch (caught) {
      thrown = caught;
    }
    error.mockRestore();
    expect(thrown).toBeInstanceOf(MissingProviderError);
    expect(thrown).toMatchObject({
      name: 'MissingProviderError',
      hook: 'useToast',
      provider: 'ToastProvider',
      message: 'useToast must be used inside a <ToastProvider>',
    });
  });
});
