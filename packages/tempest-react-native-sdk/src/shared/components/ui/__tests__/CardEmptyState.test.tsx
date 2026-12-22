import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Button } from '../Button';
import { Card } from '../Card';
import { EmptyState } from '../EmptyState';

describe('Card header and footer', () => {
  it('renders a text title as a heading next to the actions, and a footer', async () => {
    await render(
      <Card title="Pedidos" actions={<Button label="Ver todos" />} footer={<Text>Rodapé</Text>}>
        <Text>Corpo</Text>
      </Card>
    );
    expect(screen.getByRole('header', { name: 'Pedidos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver todos' })).toBeTruthy();
    expect(screen.getByText('Corpo')).toBeTruthy();
    expect(screen.getByText('Rodapé')).toBeTruthy();
  });

  it('moves the padding into the sections when there is a header', async () => {
    await render(
      <Card testID="card" title="Pedidos" padding="lg">
        <Text>Corpo</Text>
      </Card>
    );
    expect(StyleSheet.flatten(screen.getByTestId('card').props.style).padding).toBe(0);
    expect(StyleSheet.flatten(screen.getByTestId('card-body').props.style).padding).toBe(lightTheme.spacing.xl);
  });

  it('keeps the plain padded card when there is no header or footer', async () => {
    await render(
      <Card testID="card">
        <Text>Corpo</Text>
      </Card>
    );
    expect(StyleSheet.flatten(screen.getByTestId('card').props.style).padding).toBe(lightTheme.spacing.lg);
    expect(screen.queryByTestId('card-body')).toBeNull();
  });
});

describe('EmptyState action', () => {
  it('renders an action node, as on the web', async () => {
    const onPress = jest.fn();
    await render(<EmptyState title="Nada aqui" action={<Button label="Criar" onPress={onPress} />} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Criar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('prefers the action node over the actionLabel/onAction pair', async () => {
    await render(
      <EmptyState title="Nada" action={<Text>nó</Text>} actionLabel="Par" onAction={jest.fn()} />
    );
    expect(screen.getByText('nó')).toBeTruthy();
    expect(screen.queryByText('Par')).toBeNull();
  });

  it('accepts a node title and description', async () => {
    await render(<EmptyState title={<Text>Título nó</Text>} description={<Text>Descrição nó</Text>} />);
    expect(screen.getByText('Título nó')).toBeTruthy();
    expect(screen.getByText('Descrição nó')).toBeTruthy();
  });
});
