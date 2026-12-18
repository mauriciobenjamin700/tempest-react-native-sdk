import { render } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { androidOnly, assertAndroidPlatform } from '../platform';

jest.setTimeout(20_000);

const originalOS = Platform.OS;
const globals = globalThis as unknown as { __DEV__: boolean };

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

afterEach(() => {
  setOS(originalOS);
  globals.__DEV__ = true;
});

describe('assertAndroidPlatform', () => {
  test('passes on Android', () => {
    setOS('android');
    expect(assertAndroidPlatform('Thing')).toBe(true);
  });

  test.each(['ios', 'web'])('throws a clear error on %s in development', (os) => {
    setOS(os);
    expect(() => assertAndroidPlatform('Thing')).toThrow(
      `Thing is Android-only (imported from "tempest-react-native-sdk/android") but rendered on "${os}"`
    );
  });

  test('returns false instead of throwing in production', () => {
    setOS('ios');
    globals.__DEV__ = false;
    expect(assertAndroidPlatform('Thing')).toBe(false);
  });
});

describe('androidOnly', () => {
  const Guarded = androidOnly('Guarded', ({ text }: { text: string }) => <Text>{text}</Text>);

  test('renders the component on Android', async () => {
    setOS('android');
    const { getByText } = await render(<Guarded text="oi" />);
    expect(getByText('oi')).toBeTruthy();
  });

  test('throws when rendered on iOS in development', async () => {
    setOS('ios');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<Guarded text="oi" />)).rejects.toThrow('Guarded is Android-only');
  });

  test('renders nothing on the web in production', async () => {
    setOS('web');
    globals.__DEV__ = false;
    const { toJSON } = await render(<Guarded text="oi" />);
    expect(toJSON()).toBeNull();
  });
});
