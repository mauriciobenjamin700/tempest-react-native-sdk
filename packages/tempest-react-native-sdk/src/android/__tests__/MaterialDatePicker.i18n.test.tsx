import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { withLocale } from '../../shared/components/ui/__testUtils__/i18n';
import { MaterialDatePicker, type MaterialDatePickerProps } from '../components/MaterialDatePicker';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../__mocks__/jetpackCompose'));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const originalOS = Platform.OS;

beforeEach(() => Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true }));
afterEach(() => Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true }));

const picker = (props: Partial<MaterialDatePickerProps> = {}) => (
  <MaterialDatePicker value="" onChange={jest.fn()} {...props} />
);

describe('MaterialDatePicker i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(picker());
    expect(screen.getByRole('button', { name: 'Selecionar data' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', picker({ mode: 'time' })));
    expect(screen.getByRole('button', { name: 'Select time' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', picker(), { es: { 'tempest.materialDatePicker.selectDate': 'Elegir fecha' } }));
    expect(screen.getByRole('button', { name: 'Elegir fecha' })).toBeTruthy();
  });

  it('gives the locale prop and the placeholder prop precedence', async () => {
    await render(withLocale('pt-BR', picker({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Select date' })).toBeTruthy();
    await render(withLocale('en', picker({ placeholder: 'Quando?' })));
    expect(screen.getByRole('button', { name: 'Quando?' })).toBeTruthy();
  });
});
