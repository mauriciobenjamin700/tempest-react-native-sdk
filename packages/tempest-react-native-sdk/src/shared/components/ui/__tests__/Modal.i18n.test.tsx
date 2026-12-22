import { render, screen } from '@testing-library/react-native';

import { Modal } from '../Modal';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const modal = (props: { closeLabel?: string; locale?: string } = {}) => (
  <Modal open onClose={jest.fn()} title="T" {...props} />
);

describe('Modal i18n', () => {
  it('names the close button in pt-BR with no provider', async () => {
    await render(modal());
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', modal()));
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.common.close', async () => {
    await render(withLocale('es', modal(), { es: { 'tempest.common.close': 'Cerrar' } }));
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
  });

  it('gives the locale prop and the closeLabel prop precedence', async () => {
    await render(withLocale('pt-BR', modal({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    await render(withLocale('en', modal({ closeLabel: 'Sair' })));
    expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();
  });
});
