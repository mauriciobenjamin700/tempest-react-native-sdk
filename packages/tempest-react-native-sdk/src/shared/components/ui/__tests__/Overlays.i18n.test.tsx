import { render, screen } from '@testing-library/react-native';

import { Alert, type AlertProps } from '../Alert';
import { Drawer, type DrawerProps } from '../Drawer';
import { Lightbox, type LightboxProps } from '../Lightbox';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const HIDDEN = { includeHiddenElements: true };
const drawer = (props: Partial<DrawerProps> = {}) => (
  <Drawer open onClose={jest.fn()} title="T" {...props} />
);
const alert = (props: Partial<AlertProps> = {}) => <Alert title="T" onClose={jest.fn()} {...props} />;
const items = [
  { src: 'https://example.com/1.jpg', alt: 'Foto 1' },
  { src: 'https://example.com/2.jpg', alt: 'Foto 2' },
];
const lightbox = (props: Partial<LightboxProps> = {}) => (
  <Lightbox open items={items} onClose={jest.fn()} {...props} />
);
const button = (name: string) => screen.getByRole('button', { name, ...HIDDEN });

describe.each([
  ['Drawer', drawer],
  ['Alert', alert],
] as const)('%s i18n', (_name, ui) => {
  it('names the close button in pt-BR with no provider', async () => {
    await render(ui());
    expect(button('Fechar')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', ui()));
    expect(button('Close')).toBeTruthy();
  });

  it('lets the app catalog override tempest.common.close', async () => {
    await render(withLocale('es', ui(), { es: { 'tempest.common.close': 'Cerrar' } }));
    expect(button('Cerrar')).toBeTruthy();
  });

  it('gives the locale prop and the closeLabel prop precedence', async () => {
    await render(withLocale('pt-BR', ui({ locale: 'en' })));
    expect(button('Close')).toBeTruthy();
    await render(withLocale('en', ui({ closeLabel: 'Sair' })));
    expect(button('Sair')).toBeTruthy();
  });
});

describe('Lightbox i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(lightbox());
    expect(button('Fechar')).toBeTruthy();
    expect(button('Imagem anterior')).toBeTruthy();
    expect(button('Próxima imagem')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', lightbox()));
    expect(button('Close')).toBeTruthy();
    expect(button('Previous image')).toBeTruthy();
    expect(button('Next image')).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys', async () => {
    const es = { 'tempest.common.close': 'Cerrar', 'tempest.lightbox.next': 'Siguiente imagen' };
    await render(withLocale('es', lightbox(), { es }));
    expect(button('Cerrar')).toBeTruthy();
    expect(button('Siguiente imagen')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', lightbox({ locale: 'en' })));
    expect(button('Previous image')).toBeTruthy();
    await render(withLocale('en', lightbox({ closeLabel: 'Sair', previousLabel: 'Antes' })));
    expect(button('Sair')).toBeTruthy();
    expect(button('Antes')).toBeTruthy();
  });
});
