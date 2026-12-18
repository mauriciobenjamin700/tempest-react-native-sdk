import * as Haptics from 'expo-haptics';

import { HAPTIC_PRESETS, type HapticPreset, triggerHaptic } from '../haptics';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: {
    Light: 'Light',
    Medium: 'Medium',
    Heavy: 'Heavy',
    Soft: 'Soft',
    Rigid: 'Rigid',
  },
}));

const MOCKS = {
  selectionAsync: Haptics.selectionAsync as jest.Mock,
  notificationAsync: Haptics.notificationAsync as jest.Mock,
  impactAsync: Haptics.impactAsync as jest.Mock,
};

describe('triggerHaptic on iOS', () => {
  beforeEach(() => jest.clearAllMocks());

  test.each<[HapticPreset, 'selectionAsync' | 'notificationAsync' | 'impactAsync', string | undefined]>([
    ['selection', 'selectionAsync', undefined],
    ['success', 'notificationAsync', 'success'],
    ['warning', 'notificationAsync', 'warning'],
    ['error', 'notificationAsync', 'error'],
    ['light', 'impactAsync', 'Light'],
    ['medium', 'impactAsync', 'Medium'],
    ['heavy', 'impactAsync', 'Heavy'],
    ['soft', 'impactAsync', 'Soft'],
    ['rigid', 'impactAsync', 'Rigid'],
  ])('%s calls %s(%s)', async (preset, method, arg) => {
    await triggerHaptic(preset);

    const fn = MOCKS[method];
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn.mock.calls[0][0]).toBe(arg);
  });

  test('defaults to the selection preset', async () => {
    await triggerHaptic();

    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  test('never rejects when the engine fails', async () => {
    (Haptics.impactAsync as jest.Mock).mockRejectedValueOnce(new Error('engine off'));

    await expect(triggerHaptic('heavy')).resolves.toBeUndefined();
  });

  test('documents every preset', () => {
    expect(Object.keys(HAPTIC_PRESETS)).toHaveLength(9);
  });
});
