import { render, screen } from '@testing-library/react-native';

import { Banner, type BannerProps } from '../Banner';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const banner = (props: Partial<BannerProps> = {}) => (
  <Banner dismissible {...props}>
    Notice
  </Banner>
);

describe('Banner i18n', () => {
  it('names the dismiss button in pt-BR with no provider', async () => {
    await render(banner());
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', banner()));
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.common.close', async () => {
    await render(withLocale('es', banner(), { es: { 'tempest.common.close': 'Cerrar' } }));
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
  });

  it('gives the locale prop and the closeLabel prop precedence', async () => {
    await render(withLocale('pt-BR', banner({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    await render(withLocale('en', banner({ closeLabel: 'Dispensar' })));
    expect(screen.getByRole('button', { name: 'Dispensar' })).toBeTruthy();
  });
});
