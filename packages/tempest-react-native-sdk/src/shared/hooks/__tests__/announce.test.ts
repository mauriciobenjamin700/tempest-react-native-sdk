import { renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { announce, clearAnnouncer, useAnnounce } from '../useAnnounce';

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('announce / useAnnounce', () => {
  it('announces politely by default and assertively on demand', () => {
    const spy = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    announce('3 resultados');
    announce('Falha ao salvar', 'assertive');
    expect(spy).toHaveBeenNthCalledWith(1, '3 resultados', { queue: true, priority: 'low' });
    expect(spy).toHaveBeenNthCalledWith(2, 'Falha ao salvar', { queue: false, priority: 'high' });
  });

  it('announces the same string twice and ignores empty messages', () => {
    const spy = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    announce('Item removido');
    announce('Item removido');
    announce('');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('returns a stable function that announces', async () => {
    const spy = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    const { result, rerender } = await renderHook(() => useAnnounce());
    const first = result.current;
    await rerender(undefined);
    expect(result.current).toBe(first);
    result.current('ok', 'assertive');
    expect(spy).toHaveBeenCalledWith('ok', { queue: false, priority: 'high' });
  });

  it('clearAnnouncer is a no-op without a document', () => {
    expect(() => clearAnnouncer()).not.toThrow();
  });
});
