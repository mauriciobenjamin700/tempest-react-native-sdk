import { renderHook } from '@testing-library/react-native';

import { setDevBuild } from '../../utils/devMode';

jest.mock('expo-network', () => {
  throw new Error("Cannot find module 'expo-network'");
});

type OnlineModule = typeof import('../../../shared/hooks/useOnline');
type NetworkOnlineModule = typeof import('../../../shared/components/ui/internal/useNetworkOnline');
type OfflineNetworkModule = typeof import('../network');

let warn: jest.SpyInstance;

beforeEach(() => {
  setDevBuild(true);
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  setDevBuild(undefined);
  warn.mockRestore();
});

describe('connectivity readers without expo-network', () => {
  it('useOnline reads online and warns once', async () => {
    const { useOnline } = require('../../../shared/hooks/useOnline') as OnlineModule;
    const first = await renderHook(() => useOnline());
    const second = await renderHook(() => useOnline());
    expect(first.result.current).toBe(true);
    expect(second.result.current).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/useOnline.*expo-network/));
  });

  it('useNetworkOnline (OfflineIndicator) reads online and warns once', async () => {
    const { useNetworkOnline } = require('../../../shared/components/ui/internal/useNetworkOnline') as NetworkOnlineModule;
    const first = await renderHook(() => useNetworkOnline());
    await renderHook(() => useNetworkOnline());
    expect(first.result.current).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/OfflineIndicator.*expo-network/));
  });

  it('watchNetwork reads online, never fires onOnline and warns once', () => {
    const { watchNetwork } = require('../network') as OfflineNetworkModule;
    const onOnline = jest.fn();
    const watcher = watchNetwork(onOnline);
    const other = watchNetwork();
    expect(watcher.isOnline()).toBe(true);
    expect(() => watcher.dispose()).not.toThrow();
    other.dispose();
    expect(onOnline).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/\[offline\].*expo-network/));
  });
});
