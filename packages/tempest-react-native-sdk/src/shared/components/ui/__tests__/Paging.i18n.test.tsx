import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Carousel, type CarouselProps } from '../Carousel';
import { Pagination, type PaginationProps } from '../Pagination';
import { Wizard, type WizardProps } from '../Wizard';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const HIDDEN = { includeHiddenElements: true };
const pagination = (props: Partial<PaginationProps> = {}) => (
  <Pagination page={2} totalPages={5} onPageChange={jest.fn()} {...props} />
);
const carousel = (props: Partial<CarouselProps> = {}) => (
  <Carousel {...props}>{[<Text key="a">A</Text>, <Text key="b">B</Text>]}</Carousel>
);
const steps = [
  { id: 'a', label: 'Dados', content: <Text>Um</Text> },
  { id: 'b', label: 'Fim', content: <Text>Dois</Text>, optional: true },
];
const wizard = (props: Partial<WizardProps> = {}) => <Wizard steps={steps} {...props} />;

describe('Pagination i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(pagination({ totalItems: 1 }));
    expect(screen.getByText('1 resultado')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Página 3' })).toBeTruthy();
    await render(withLocale('en', pagination({ totalItems: 7 })));
    expect(screen.getByText('7 results')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest.pagination keys', async () => {
    const es = {
      'tempest.pagination.pageOf': 'Página {page} de {total} (es)',
      'tempest.pagination.next': 'Página siguiente',
      'tempest.pagination.goTo': 'Ir a la página {page}',
    };
    await render(withLocale('es', pagination(), { es }));
    expect(screen.getByText('Página 2 de 5 (es)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ir a la página 3' })).toBeTruthy();
  });

  it('pluralizes the results through the catalog', async () => {
    const es = { 'tempest.pagination.results_one': '{count} resultado (es)', 'tempest.pagination.results_other': '{count} resultados (es)' };
    await render(withLocale('es', pagination({ totalItems: 3 }), { es }));
    expect(screen.getByText('3 resultados (es)')).toBeTruthy();
  });

  it('gives the locale prop precedence over the catalog', async () => {
    await render(withLocale('es', pagination({ locale: 'en' }), { es: { 'tempest.pagination.pageOf': 'x' } }));
    expect(screen.getByText('Page 2 of 5')).toBeTruthy();
  });
});

describe('Carousel i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(carousel());
    expect(screen.getByLabelText('Carrossel')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Próximo slide' })).toBeTruthy();
    await render(withLocale('en', carousel()));
    expect(screen.getByLabelText('Carousel')).toBeTruthy();
    expect(screen.getByLabelText('Go to slide 2')).toBeTruthy();
  });

  it('lets the app catalog override the tempest.carousel keys', async () => {
    const es = { 'tempest.carousel.label': 'Carrusel', 'tempest.carousel.goTo': 'Ir a la diapositiva {index}' };
    await render(withLocale('es', carousel(), { es }));
    expect(screen.getByLabelText('Carrusel')).toBeTruthy();
    expect(screen.getByLabelText('Ir a la diapositiva 2')).toBeTruthy();
  });

  it('gives the locale prop precedence over the catalog', async () => {
    await render(withLocale('es', carousel({ locale: 'en' }), { es: { 'tempest.carousel.label': 'x' } }));
    expect(screen.getByLabelText('Carousel')).toBeTruthy();
  });
});

describe('Wizard i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(wizard());
    expect(screen.getByText('Avançar', HIDDEN)).toBeTruthy();
    await render(withLocale('en', wizard()));
    expect(screen.getByText('Next', HIDDEN)).toBeTruthy();
    expect(screen.getByText('(optional)', HIDDEN)).toBeTruthy();
  });

  it('lets the app catalog override the tempest.wizard keys', async () => {
    const es = { 'tempest.wizard.next': 'Siguiente', 'tempest.wizard.optional': '(opcional es)' };
    await render(withLocale('es', wizard(), { es }));
    expect(screen.getByText('Siguiente', HIDDEN)).toBeTruthy();
    expect(screen.getByText('(opcional es)', HIDDEN)).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('es', wizard({ locale: 'en' }), { es: { 'tempest.wizard.next': 'x' } }));
    expect(screen.getByText('Next', HIDDEN)).toBeTruthy();
    await render(withLocale('en', wizard({ nextLabel: 'Seguir' })));
    expect(screen.getByText('Seguir', HIDDEN)).toBeTruthy();
  });
});
