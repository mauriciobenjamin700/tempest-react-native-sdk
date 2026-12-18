import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { renderWithTempestProviders } from '../renderWithTempestProviders';

function Probe() {
  const insets = useSafeAreaInsets();
  return <Text>{`top:${insets.top}`}</Text>;
}

describe('renderWithTempestProviders without a safe-area mock', () => {
  it('renders the tree, as a consumer app test would see it', async () => {
    await renderWithTempestProviders(<Probe />);
    expect(screen.getByText('top:0')).toBeTruthy();
  });
});
