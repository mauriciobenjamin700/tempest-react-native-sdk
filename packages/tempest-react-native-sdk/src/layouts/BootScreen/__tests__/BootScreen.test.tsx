import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightTheme } from '../../../styles/theme';

import { withLocale } from '../../../shared/components/ui/__testUtils__/i18n';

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

describe('BootScreen i18n', () => {
  test('follows the provider, the catalog, the locale prop and the label', async () => {
    const en = await render(withLocale('en', <BootScreen />));
    expect(en.getByRole('status', { name: 'Loading' })).toBeTruthy();
    const es = await render(withLocale('es', <BootScreen />, { es: { 'tempest.bootScreen.label': 'Cargando' } }));
    expect(es.getByRole('status', { name: 'Cargando' })).toBeTruthy();
    const prop = await render(withLocale('pt-BR', <BootScreen locale="en" />));
    expect(prop.getByRole('status', { name: 'Loading' })).toBeTruthy();
    const label = await render(withLocale('en', <BootScreen label="Booting" />));
    expect(label.getByRole('status', { name: 'Booting' })).toBeTruthy();
  });
});
