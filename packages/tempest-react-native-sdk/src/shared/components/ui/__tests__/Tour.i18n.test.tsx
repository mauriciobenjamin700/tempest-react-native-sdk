import { render, screen } from '@testing-library/react-native';

import { Tour, type TourProps } from '../Tour';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const steps = [{ body: 'Primeiro' }, { body: 'Segundo' }];
const tour = (props: Partial<TourProps> = {}) => <Tour open steps={steps} onClose={jest.fn()} {...props} />;
const HIDDEN = { includeHiddenElements: true };
const text = (value: string) => screen.getByText(value, HIDDEN);

describe('Tour i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(tour());
    expect(text('Passo 1 de 2')).toBeTruthy();
    expect(text('Próximo')).toBeTruthy();
    expect(text('Pular')).toBeTruthy();
    expect(screen.getByLabelText('Fechar tour', HIDDEN)).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', tour({ index: 1 })));
    expect(text('Step 2 of 2')).toBeTruthy();
    expect(text('Back')).toBeTruthy();
    expect(text('Done')).toBeTruthy();
  });

  it('lets the app catalog override the tempest.tour keys', async () => {
    const es = { 'tempest.tour.next': 'Siguiente', 'tempest.tour.progress': 'Paso {current} de {total}' };
    await render(withLocale('es', tour(), { es }));
    expect(text('Siguiente')).toBeTruthy();
    expect(text('Paso 1 de 2')).toBeTruthy();
  });

  it('gives the locale prop and the labels prop precedence', async () => {
    await render(withLocale('pt-BR', tour({ locale: 'en' })));
    expect(text('Next')).toBeTruthy();
    await render(withLocale('en', tour({ labels: { next: 'Seguir', progress: '{current}/{total}' } })));
    expect(text('Seguir')).toBeTruthy();
    expect(text('1/2')).toBeTruthy();
    expect(text('Skip')).toBeTruthy();
  });
});
