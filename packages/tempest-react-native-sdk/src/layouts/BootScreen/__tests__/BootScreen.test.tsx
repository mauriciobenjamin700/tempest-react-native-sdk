import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightTheme } from '../../../styles/theme';

import { BootScreen } from '../index';

describe('BootScreen', () => {
  test('fills the screen with the theme background and announces loading', async () => {
    const { getByTestId, getByRole } = await render(<BootScreen testID="boot" />);

    const style = StyleSheet.flatten(getByTestId('boot').props.style);
    expect(style.flex).toBe(1);
    expect(style.backgroundColor).toBe(lightTheme.colors.background);
    expect(getByRole('status', { name: 'Carregando' })).toBeTruthy();
  });

  test('accepts a custom accessible label', async () => {
    const { getByRole } = await render(<BootScreen label="Preparando" />);

    expect(getByRole('status', { name: 'Preparando' })).toBeTruthy();
  });
});
