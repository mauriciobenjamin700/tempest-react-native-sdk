import { fireEvent, render, screen } from '@testing-library/react-native';

import { Combobox } from '../Combobox';
import type { ComboboxProps } from '../Combobox/types';
import { MultiSelect } from '../MultiSelect';
import type { MultiSelectProps } from '../MultiSelect/types';
import { SearchBar, type SearchBarProps } from '../SearchBar';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const CITIES = [
  { value: 'sp', label: 'São Paulo' },
  { value: 'rj', label: 'Rio de Janeiro' },
];

const combo = (props: Partial<ComboboxProps> = {}) => (
  <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} {...props} />
);
const multi = (props: Partial<MultiSelectProps> = {}) => (
  <MultiSelect label="Cidade" options={CITIES} value={['sp']} onChange={jest.fn()} {...props} />
);
const search = (props: Partial<SearchBarProps> = {}) => (
  <SearchBar value="x" onChange={jest.fn()} {...props} />
);

async function openSheet(): Promise<void> {
  await fireEvent.press(screen.getByRole('combobox'));
}

describe('Combobox i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(combo());
    expect(screen.getByText('Selecione')).toBeTruthy();
    await openSheet();
    await fireEvent.changeText(screen.getByRole('searchbox', { name: 'Buscar em Cidade' }), 'zzz');
    expect(screen.getByText('Nenhuma opção encontrada')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeTruthy();
    expect(screen.getByLabelText('Fechar lista', { includeHiddenElements: true })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', combo()));
    expect(screen.getByText('Select')).toBeTruthy();
    await openSheet();
    await fireEvent.changeText(screen.getByRole('searchbox', { name: 'Search Cidade' }), 'zzz');
    expect(screen.getByText('No options found')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    expect(screen.getByLabelText('Close list', { includeHiddenElements: true })).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys', async () => {
    await render(withLocale('es', combo(), { es: { 'tempest.picker.placeholder': 'Seleccione' } }));
    expect(screen.getByText('Seleccione')).toBeTruthy();
  });

  it('gives the locale prop and the text props precedence', async () => {
    await render(withLocale('pt-BR', combo({ locale: 'en' })));
    expect(screen.getByText('Select')).toBeTruthy();
    await openSheet();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    await render(withLocale('en', combo({ placeholder: 'Escolha' })));
    expect(screen.getByText('Escolha')).toBeTruthy();
  });
});

describe('MultiSelect i18n', () => {
  it('names the chip remove button in pt-BR with no provider', async () => {
    await render(multi());
    expect(screen.getByRole('button', { name: 'Remover São Paulo' })).toBeTruthy();
  });

  it('reads the English table under an en provider', async () => {
    await render(withLocale('en', multi()));
    expect(screen.getByRole('button', { name: 'Remove São Paulo' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.picker.remove', async () => {
    await render(withLocale('es', multi(), { es: { 'tempest.picker.remove': 'Quitar {label}' } }));
    expect(screen.getByRole('button', { name: 'Quitar São Paulo' })).toBeTruthy();
  });

  it('gives the locale prop precedence over the provider', async () => {
    await render(withLocale('pt-BR', multi({ locale: 'en', value: [] })));
    expect(screen.getByText('Select')).toBeTruthy();
  });
});

describe('SearchBar i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(search());
    expect(screen.getByRole('searchbox').props.placeholder).toBe('Buscar...');
    expect(screen.getByRole('button', { name: 'Limpar busca' })).toBeTruthy();
  });

  it('reads the English table under an en provider', async () => {
    await render(withLocale('en', search()));
    expect(screen.getByRole('searchbox').props.placeholder).toBe('Search...');
    expect(screen.getByRole('searchbox').props.accessibilityLabel).toBe('Search');
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.searchBar.clear', async () => {
    await render(withLocale('es', search(), { es: { 'tempest.searchBar.clear': 'Borrar' } }));
    expect(screen.getByRole('button', { name: 'Borrar' })).toBeTruthy();
  });

  it('gives the locale prop and clearLabel precedence', async () => {
    await render(withLocale('pt-BR', search({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeTruthy();
    await render(withLocale('en', search({ clearLabel: 'Apagar' })));
    expect(screen.getByRole('button', { name: 'Apagar' })).toBeTruthy();
  });
});
