import { screen } from '@testing-library/react-native';

import { Button } from '../../../shared/components/ui/Button';
import { ThemedText } from '../../../shared/components/ui/ThemedText';
import { renderWithTempestProviders } from '../../../services/testing';
import { StatusPage } from '../index';

describe('StatusPage', () => {
  it('renders header title, description, meta pill, actions and extra children', async () => {
    await renderWithTempestProviders(
      <StatusPage
        title="Sem conexão"
        description="Verifique sua internet e tente de novo."
        meta={<ThemedText type="caption">offline</ThemedText>}
        actions={<Button label="Tentar de novo" onPress={jest.fn()} />}
        testID="status-root"
      >
        <ThemedText type="caption">Detalhes extras</ThemedText>
      </StatusPage>,
    );

    expect(screen.getByRole('header', { name: 'Sem conexão' })).toBeOnTheScreen();
    expect(screen.getByText('Verifique sua internet e tente de novo.')).toBeOnTheScreen();
    expect(screen.getByText('offline')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeOnTheScreen();
    expect(screen.getByText('Detalhes extras')).toBeOnTheScreen();
    expect(screen.getByTestId('status-root').props.accessibilityRole).toBeUndefined();
  });

  it('sets alert accessibility role and assertive live region when alert is true', async () => {
    await renderWithTempestProviders(
      <StatusPage title="Falha" tone="danger" alert testID="status-alert" />,
    );

    const node = screen.getByTestId('status-alert');
    expect(node.props.accessibilityRole).toBe('alert');
    expect(node.props.accessibilityLiveRegion).toBe('assertive');
  });

  it('renders optional icon bubble with neutral, warning and danger tones', async () => {
    for (const tone of ['neutral', 'warning', 'danger'] as const) {
      await renderWithTempestProviders(
        <StatusPage
          tone={tone}
          icon={<ThemedText type="caption">{`icon-${tone}`}</ThemedText>}
          title={`Title ${tone}`}
        />,
      );
      expect(screen.getByRole('header', { name: `Title ${tone}` })).toBeOnTheScreen();
    }
  });
});
