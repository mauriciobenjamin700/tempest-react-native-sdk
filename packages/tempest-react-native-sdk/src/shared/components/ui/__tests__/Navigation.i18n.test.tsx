import { render, screen } from '@testing-library/react-native';

import { AppBar, type AppBarProps } from '../AppBar';
import { NavigationRail, type NavigationRailProps } from '../NavigationRail';
import { Sidebar, type SidebarProps } from '../Sidebar';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const appBar = (props: Partial<AppBarProps> = {}) => (
  <AppBar title="T" showBack onBack={jest.fn()} safeArea={false} {...props} />
);
const rail = (props: Partial<NavigationRailProps> = {}) => (
  <NavigationRail items={[{ key: 'a', label: 'A' }]} value="a" onChange={jest.fn()} {...props} />
);
const sidebar = (props: Partial<SidebarProps> = {}) => (
  <Sidebar items={[{ key: 'a', label: 'A' }]} value="a" {...props} />
);

describe('AppBar i18n', () => {
  it('names the back button in pt-BR with no provider', async () => {
    await render(appBar());
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', appBar()));
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.appBar.back', async () => {
    await render(withLocale('es', appBar(), { es: { 'tempest.appBar.back': 'Atrás' } }));
    expect(screen.getByRole('button', { name: 'Atrás' })).toBeTruthy();
  });

  it('gives the locale prop and the backLabel prop precedence', async () => {
    await render(withLocale('pt-BR', appBar({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
    await render(withLocale('en', appBar({ backLabel: 'Sair' })));
    expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();
  });
});

describe.each([
  ['Sidebar', sidebar, 'tempest.sidebar.label'],
  ['NavigationRail', rail, 'tempest.navigationRail.label'],
] as const)('%s i18n', (_name, ui, key) => {
  const landmark = (name: string) => screen.getByLabelText(name);

  it('names the landmark in pt-BR with no provider', async () => {
    await render(ui());
    expect(landmark('Navegação lateral')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', ui()));
    expect(landmark('Side navigation')).toBeTruthy();
  });

  it(`lets the app catalog override ${key}`, async () => {
    await render(withLocale('es', ui(), { es: { [key]: 'Navegación' } }));
    expect(landmark('Navegación')).toBeTruthy();
  });

  it('gives the locale prop and the accessibilityLabel prop precedence', async () => {
    await render(withLocale('pt-BR', ui({ locale: 'en' })));
    expect(landmark('Side navigation')).toBeTruthy();
    await render(withLocale('en', ui({ accessibilityLabel: 'Menu' })));
    expect(landmark('Menu')).toBeTruthy();
  });
});
