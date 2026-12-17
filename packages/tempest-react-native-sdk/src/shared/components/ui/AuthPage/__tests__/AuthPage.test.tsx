import { act, fireEvent, render } from '@testing-library/react-native';
import { Text, useWindowDimensions } from 'react-native';

import { AuthPage } from '../index';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({ width: 390, height: 800, scale: 2, fontScale: 1 })),
}));

const mockedDimensions = useWindowDimensions as jest.Mock;

describe('AuthPage', () => {
  test('stacks on narrow windows with brand, heading, subtitle, form and footer', async () => {
    const { getByTestId, getByText, getByRole } = await render(
      <AuthPage testID="page" brand="Acme" title="Bem-vindo!" subtitle="Entre para continuar" footer="Termos">
        <Text>form</Text>
      </AuthPage>
    );
    const root = getByTestId('page');
    expect(root.props['data-layout']).toBe('stacked');
    expect(root.props.role).toBe('main');
    expect(getByText('Acme')).toBeTruthy();
    expect(getByRole('heading')).toBeTruthy();
    expect(getByText('Entre para continuar')).toBeTruthy();
    expect(getByText('form')).toBeTruthy();
    expect(getByText('Termos')).toBeTruthy();
  });

  test('splits at the breakpoint and renders a card on request', async () => {
    mockedDimensions.mockReturnValue({ width: 1024, height: 768, scale: 1, fontScale: 1 });
    const { getByTestId, rerender } = await render(<AuthPage testID="page" title="Oi" />);
    expect(getByTestId('page').props['data-layout']).toBe('split');
    await rerender(<AuthPage testID="page" title="Oi" variant="card" as="div" />);
    expect(getByTestId('page').props['data-layout']).toBe('card');
    expect(getByTestId('page').props.role).toBeUndefined();
  });

  test('back navigates to a safe route, calls onClick and drops unsafe routes', async () => {
    const onClick = jest.fn();
    const { getByLabelText, rerender, queryByLabelText } = await render(
      <AuthPage back={{ to: '/', label: 'Início', onClick }} />
    );
    await act(async () => {
      fireEvent.press(getByLabelText('Início'));
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/');
    await rerender(<AuthPage back="javascript:alert(1)" locale="en" />);
    expect(queryByLabelText('Back')).toBeNull();
  });

  test('wraps string children in Text so they render on native', async () => {
    const { getByText } = await render(<AuthPage title="Entrar">Conteúdo</AuthPage>);
    expect(getByText('Conteúdo').type).toBe('Text');
  });
});
