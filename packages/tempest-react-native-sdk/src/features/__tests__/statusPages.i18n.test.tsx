import { act, screen } from '@testing-library/react-native';

import { renderWithTempestProviders } from '../../services/testing';
import { withLocale } from '../../shared/components/ui/__testUtils__/i18n';
import { MaintenancePage } from '../appStatus';
import { ErrorPage } from '../errorPage';
import { NotFoundPage } from '../notFound';
import { PermissionPage } from '../permissionPage';
import { ProfilePage } from '../profilePage';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0' }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useCanGoBack: () => true,
  usePathname: () => '/x',
}));
jest.mock('expo-camera', () => ({
  Camera: {
    getCameraPermissionsAsync: () => Promise.resolve({ status: 'undetermined', canAskAgain: true }),
    requestCameraPermissionsAsync: () => Promise.resolve({ status: 'undetermined', canAskAgain: true }),
  },
}));

const render = (ui: Parameters<typeof renderWithTempestProviders>[0]) => renderWithTempestProviders(ui);
const button = (name: string) => screen.getByRole('button', { name });

describe('NotFoundPage i18n', () => {
  it('follows no provider, an en provider, the catalog, the locale prop and the label props', async () => {
    await render(<NotFoundPage />);
    expect(button('Voltar ao início')).toBeTruthy();
    await render(withLocale('en', <NotFoundPage showPath />));
    expect(screen.getByText('Page not found')).toBeTruthy();
    expect(screen.getByLabelText('Path: /x')).toBeTruthy();
    await render(withLocale('es', <NotFoundPage />, { es: { 'tempest.notFound.back': 'Atrás' } }));
    expect(button('Atrás')).toBeTruthy();
    await render(withLocale('pt-BR', <NotFoundPage locale="en" />));
    expect(button('Back to home')).toBeTruthy();
    await render(withLocale('en', <NotFoundPage homeLabel="Início" />));
    expect(button('Início')).toBeTruthy();
  });
});

describe('ErrorPage i18n', () => {
  it('follows no provider, an en provider, the catalog, the locale prop and the label props', async () => {
    await render(<ErrorPage status={503} onRetry={jest.fn()} />);
    expect(screen.getByText('Serviço indisponível')).toBeTruthy();
    await render(withLocale('en', <ErrorPage status={500} onRetry={jest.fn()} />));
    expect(screen.getByText('Server error')).toBeTruthy();
    expect(button('Try again')).toBeTruthy();
    await render(withLocale('es', <ErrorPage />, { es: { 'tempest.errorPage.title': 'Algo salió mal' } }));
    expect(screen.getByText('Algo salió mal')).toBeTruthy();
    await render(withLocale('pt-BR', <ErrorPage locale="en" />));
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    await render(withLocale('en', <ErrorPage onRetry={jest.fn()} retryLabel="Retry" />));
    expect(button('Retry')).toBeTruthy();
  });
});

describe('MaintenancePage i18n', () => {
  it('follows no provider, an en provider, the catalog, the locale prop and the label props', async () => {
    await render(<MaintenancePage until="2026-01-02T10:00:00Z" />);
    expect(screen.getByText(/^Previsão de retorno: /)).toBeTruthy();
    await render(withLocale('en', <MaintenancePage until="2026-01-02T10:00:00Z" />));
    expect(screen.getByText('Under maintenance')).toBeTruthy();
    expect(screen.getByText(/^Expected back: /)).toBeTruthy();
    await render(withLocale('es', <MaintenancePage />, { es: { 'tempest.maintenance.title': 'En mantenimiento' } }));
    expect(screen.getByText('En mantenimiento')).toBeTruthy();
    await render(withLocale('pt-BR', <MaintenancePage locale="en" onRetry={jest.fn()} />));
    expect(button('Try again')).toBeTruthy();
    await render(withLocale('en', <MaintenancePage onRetry={jest.fn()} retryLabel="Recarregar" />));
    expect(button('Recarregar')).toBeTruthy();
  });
});

describe('ProfilePage i18n', () => {
  const user = { name: 'Ana' };
  it('follows no provider, an en provider, the catalog, the locale prop and the label props', async () => {
    await render(<ProfilePage user={user} onEdit={jest.fn()} />);
    expect(button('Editar perfil')).toBeTruthy();
    await render(withLocale('en', <ProfilePage user={user} onEdit={jest.fn()} onSignOut={jest.fn()} />));
    expect(button('Edit profile')).toBeTruthy();
    expect(button('Sign out')).toBeTruthy();
    await render(withLocale('es', <ProfilePage user={user} onEdit={jest.fn()} />, { es: { 'tempest.profilePage.edit': 'Editar' } }));
    expect(button('Editar')).toBeTruthy();
    await render(withLocale('pt-BR', <ProfilePage user={user} onSignOut={jest.fn()} locale="en" />));
    expect(button('Sign out')).toBeTruthy();
    await render(withLocale('en', <ProfilePage user={user} onSignOut={jest.fn()} signOutLabel="Logout" />));
    expect(button('Logout')).toBeTruthy();
  });
});

describe('PermissionPage i18n', () => {
  const page = async (ui: Parameters<typeof render>[0]) => {
    await render(ui);
    await act(async () => undefined);
  };
  it('follows no provider, an en provider, the catalog, the locale prop and the label props', async () => {
    await page(<PermissionPage permission="camera" />);
    expect(screen.getByText('Acesso à câmera')).toBeTruthy();
    await page(withLocale('en', <PermissionPage permission="camera" />));
    expect(screen.getByText('Camera access')).toBeTruthy();
    expect(button('Allow')).toBeTruthy();
    await page(withLocale('es', <PermissionPage permission="camera" />, { es: { 'tempest.permission.camera.title': 'Cámara' } }));
    expect(screen.getByText('Cámara')).toBeTruthy();
    await page(withLocale('pt-BR', <PermissionPage permission="camera" locale="en" />));
    expect(screen.getByText('Camera access')).toBeTruthy();
    await page(withLocale('en', <PermissionPage permission="camera" allowLabel="Liberar" />));
    expect(button('Liberar')).toBeTruthy();
  });
});
