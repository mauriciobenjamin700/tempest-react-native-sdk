import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithTempestProviders } from '../../../services/testing';
import { ProfilePage } from '../index';

describe('ProfilePage', () => {
  it('renders user details with initials fallback when avatarUrl is omitted', async () => {
    await renderWithTempestProviders(
      <ProfilePage
        user={{ name: 'Maria Silva', email: 'maria@example.com', subtitle: 'Admin' }}
        sections={[
          {
            title: 'Conta',
            items: [{ id: 'plan', label: 'Plano', value: 'Pro' }],
          },
        ]}
      />,
    );

    expect(screen.getByText('MS')).toBeOnTheScreen();
    expect(screen.getByText('Maria Silva')).toBeOnTheScreen();
    expect(screen.getByText('maria@example.com')).toBeOnTheScreen();
    expect(screen.getByText('Admin')).toBeOnTheScreen();
    expect(screen.getByText('Conta')).toBeOnTheScreen();
    expect(screen.getByText('Plano')).toBeOnTheScreen();
    expect(screen.getByText('Pro')).toBeOnTheScreen();
  });

  it('calls onEdit and opens ConfirmDialog before signing out by default', async () => {
    const onEdit = jest.fn();
    const onSignOut = jest.fn();

    await renderWithTempestProviders(
      <ProfilePage
        user={{ name: 'Ana', avatarUrl: 'https://example.com/ana.png' }}
        onEdit={onEdit}
        onSignOut={onSignOut}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Editar perfil' }));
    expect(onEdit).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));
    expect(onSignOut).not.toHaveBeenCalled();
    expect(screen.getByText('Sair da conta?')).toBeOnTheScreen();

    const buttons = screen.getAllByRole('button', { name: 'Sair' });
    await fireEvent.press(buttons[buttons.length - 1]);
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('signs out immediately when confirmSignOut is false', async () => {
    const onSignOut = jest.fn();
    await renderWithTempestProviders(
      <ProfilePage user={{ name: 'João' }} onSignOut={onSignOut} confirmSignOut={false} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
