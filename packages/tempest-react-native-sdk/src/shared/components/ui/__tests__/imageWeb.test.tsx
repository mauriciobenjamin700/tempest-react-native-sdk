import { render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { Image } from '../Image';

jest.mock('expo-image', () => ({ Image: jest.requireActual('react-native').View }));

describe('Image on web', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('sends alt through accessibilityLabel and leaves the wrapper without a role', async () => {
    const { getByTestId } = await render(
      <Image testID="img" src="https://example.com/a.png" alt="Foto" />
    );

    expect(getByTestId('img').props.accessibilityLabel).toBe('Foto');
    expect(getByTestId('img').props.accessibilityRole).toBeUndefined();
  });
});
