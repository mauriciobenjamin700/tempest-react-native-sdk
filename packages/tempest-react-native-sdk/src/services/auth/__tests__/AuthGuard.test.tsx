import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AuthGuard } from '../AuthGuard';

describe('AuthGuard', () => {
  it('renders children when authenticated', async () => {
    await render(
      <AuthGuard isAuthenticated fallback={<Text>login</Text>}>
        <Text>dashboard</Text>
      </AuthGuard>
    );
    expect(screen.getByText('dashboard')).toBeTruthy();
    expect(screen.queryByText('login')).toBeNull();
  });

  it('renders the fallback when not authenticated', async () => {
    await render(
      <AuthGuard isAuthenticated={false} fallback={<Text>login</Text>}>
        <Text>dashboard</Text>
      </AuthGuard>
    );
    expect(screen.getByText('login')).toBeTruthy();
    expect(screen.queryByText('dashboard')).toBeNull();
  });
});
