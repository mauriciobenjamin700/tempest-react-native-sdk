import { render, screen } from '@testing-library/react-native';

import { ShareActions } from '../ShareActions';
import { ShareButton, type ShareButtonProps } from '../ShareButton';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

const button = (props: Partial<ShareButtonProps> = {}) => <ShareButton url="https://x.example" {...props} />;

describe('ShareButton and ShareActions i18n', () => {
  it('speak pt-BR with no provider', async () => {
    await render(button());
    expect(screen.getByText('Compartilhar')).toBeTruthy();
    await render(<ShareActions url="https://x.example" actions={['copy']} />);
    expect(screen.getByText('Copiar link')).toBeTruthy();
  });

  it('read the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', button()));
    expect(screen.getByText('Share')).toBeTruthy();
    await render(withLocale('en', <ShareActions url="https://x.example" actions={['whatsapp', 'copy']} />));
    expect(screen.getByText('Share on WhatsApp')).toBeTruthy();
    expect(screen.getByText('Copy link')).toBeTruthy();
  });

  it('let the app catalog override the tempest key', async () => {
    await render(withLocale('es', button(), { es: { 'tempest.share.native': 'Compartir' } }));
    expect(screen.getByText('Compartir')).toBeTruthy();
  });

  it('give the locale prop and the labels precedence', async () => {
    await render(withLocale('pt-BR', button({ locale: 'en' })));
    expect(screen.getByText('Share')).toBeTruthy();
    await render(withLocale('en', button({ labels: { native: 'Enviar' } })));
    expect(screen.getByText('Enviar')).toBeTruthy();
    await render(withLocale('en', <ShareActions url="https://x.example" actions={['copy']} labels={{ copy: 'Copiar' }} />));
    expect(screen.getByText('Copiar')).toBeTruthy();
  });
});
