import { Platform } from 'react-native';

import { resetSystemBarsCache, syncSystemBars } from '../systemBars';

const mockSetStyle = jest.fn();
const mockSetBackgroundColorAsync = jest.fn();

jest.mock('expo-navigation-bar', () => ({
  NavigationBar: {
    setStyle: (...args: unknown[]) => mockSetStyle(...args),
  },
}));

jest.mock('expo-system-ui', () => ({
  setBackgroundColorAsync: (...args: unknown[]) => mockSetBackgroundColorAsync(...args),
}));

describe('syncSystemBars', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    resetSystemBarsCache();
    mockSetStyle.mockReset();
    mockSetBackgroundColorAsync.mockReset();
    mockSetBackgroundColorAsync.mockResolvedValue(undefined);
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
  });

  it('syncs light navigation bar buttons and background color in dark mode on Android', () => {
    syncSystemBars('dark', '#0B0F19');

    expect(mockSetBackgroundColorAsync).toHaveBeenCalledWith('#0B0F19');
    expect(mockSetStyle).toHaveBeenCalledWith('light');
  });

  it('syncs dark navigation bar buttons and background color in light mode on Android', () => {
    syncSystemBars('light', '#FFFFFF');

    expect(mockSetBackgroundColorAsync).toHaveBeenCalledWith('#FFFFFF');
    expect(mockSetStyle).toHaveBeenCalledWith('dark');
  });

  it('skips NavigationBar.setStyle on non-Android platforms while still syncing SystemUI', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });

    syncSystemBars('dark', '#0B0F19');

    expect(mockSetBackgroundColorAsync).toHaveBeenCalledWith('#0B0F19');
    expect(mockSetStyle).not.toHaveBeenCalled();
  });

  it('swallows synchronous errors from NavigationBar.setStyle and rejections from SystemUI', async () => {
    mockSetStyle.mockImplementation(() => {
      throw new Error('unsupported');
    });
    mockSetBackgroundColorAsync.mockRejectedValue(new Error('unavailable'));

    expect(() => syncSystemBars('dark', '#0B0F19')).not.toThrow();
    await Promise.resolve();
  });
});
