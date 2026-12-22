import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Platform, Text } from 'react-native';

import { ContextMenu } from '../ContextMenu';
import { DatePicker } from '../DatePicker';
import { GlassSurface } from '../GlassSurface';
import { NativeSheet } from '../NativeSheet';
import { Select } from '../Select';
import { SFSymbol } from '../SFSymbol';
import { Switch } from '../Switch';
import { triggerHaptic } from '../haptics';
import { assertIOSPlatform } from '../index';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
}));

const CASES: [string, ReactElement][] = [
  ['DatePicker', <DatePicker key="d" value="" onChange={jest.fn()} />],
  ['Select', <Select key="s" options={[]} />],
  ['Switch', <Switch key="w" />],
  [
    'ContextMenu',
    <ContextMenu key="c" items={[]}>
      <Text>x</Text>
    </ContextMenu>,
  ],
  ['GlassSurface', <GlassSurface key="g" />],
  ['SFSymbol', <SFSymbol key="f" name="heart" />],
  [
    'NativeSheet',
    <NativeSheet key="n" visible onClose={jest.fn()}>
      <Text>x</Text>
    </NativeSheet>,
  ],
];

describe('iOS-only platform contract', () => {
  const realDev = __DEV__;

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(globalThis, '__DEV__', { value: realDev, writable: true });
  });

  describe.each(['android', 'web'] as const)('on %s', (os) => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', os);
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    test.each(CASES)('<%s> throws a clear error in development', async (name, element) => {
      await expect(render(element)).rejects.toThrow(
        `[tempest-react-native-sdk/ios] <${name}> is iOS-only and was rendered on "${os}"`
      );
    });

    test.each(CASES)('<%s> renders nothing in production', async (_name, element) => {
      Object.defineProperty(globalThis, '__DEV__', { value: false, writable: true });

      const { toJSON } = await render(element);

      expect(toJSON()).toBeNull();
    });

    test('triggerHaptic is a no-op in development and in production', async () => {
      const haptics = jest.requireMock('expo-haptics');

      await expect(triggerHaptic('selection')).resolves.toBeUndefined();
      Object.defineProperty(globalThis, '__DEV__', { value: false, writable: true });
      await expect(triggerHaptic('selection')).resolves.toBeUndefined();
      expect(haptics.selectionAsync).not.toHaveBeenCalled();
    });

    test('assertIOSPlatform throws in development and returns false in production', () => {
      expect(() => assertIOSPlatform('useThing')).toThrow(
        `useThing is iOS-only (imported from "tempest-react-native-sdk/ios") but rendered on "${os}"`
      );
      Object.defineProperty(globalThis, '__DEV__', { value: false, writable: true });
      expect(assertIOSPlatform('useThing')).toBe(false);
    });
  });
});
