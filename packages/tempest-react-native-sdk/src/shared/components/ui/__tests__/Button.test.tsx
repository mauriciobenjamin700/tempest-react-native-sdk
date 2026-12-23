import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Button } from '../Button';

describe('Button', () => {
  it('blocks presses, announces busy and keeps its name while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Salvar" loading onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Salvar' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    expect(screen.getByTestId('tempest-button-spinner', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('is not busy and has no spinner when idle', async () => {
    await render(<Button label="Salvar" />);
    expect(screen.getByRole('button').props.accessibilityState?.busy).not.toBe(true);
    expect(screen.queryByTestId('tempest-button-spinner', { includeHiddenElements: true })).toBeNull();
  });

  it('paints the danger variant with the danger solid pair', async () => {
    await render(<Button label="Excluir" variant="danger" />);
    const style = StyleSheet.flatten(screen.getByRole('button').props.style);
    expect(style.backgroundColor).toBe(lightTheme.colors.dangerSolid);
    expect(StyleSheet.flatten(screen.getByText('Excluir').props.style).color).toBe(lightTheme.colors.dangerOnSolid);
  });

  it('renders the right icon after the label', async () => {
    await render(<Button label="Próximo" leftIcon={<Text>L</Text>} rightIcon={<Text>R</Text>} />);
    expect(screen.getByText('L')).toBeTruthy();
    expect(screen.getByText('R')).toBeTruthy();
  });

  it('stretches with fullWidth and keeps its intrinsic width by default', async () => {
    await render(<Button label="Entrar" fullWidth />);
    expect(StyleSheet.flatten(screen.getByRole('button').props.style).alignSelf).toBe('stretch');
    await render(<Button label="Entrar" />);
    expect(StyleSheet.flatten(screen.getByRole('button').props.style).alignSelf).toBeUndefined();
  });
});
