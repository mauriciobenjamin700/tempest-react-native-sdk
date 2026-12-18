import { createI18n } from '../createI18n';
import { TEMPEST_MESSAGES } from '../tempestMessages';

describe('TEMPEST_MESSAGES', () => {
  test('ships pt-BR and en with the same keys', () => {
    const ptKeys = Object.keys(TEMPEST_MESSAGES['pt-BR']).sort();
    expect(ptKeys.length).toBeGreaterThan(200);
    expect(Object.keys(TEMPEST_MESSAGES.en).sort()).toEqual(ptKeys);
    expect(TEMPEST_MESSAGES['pt-BR']['tempest.spinner.label']).toBe('Carregando');
  });

  test('works as a catalog seed for createI18n', () => {
    const i18n = createI18n({ locale: 'es', messages: { es: { ...TEMPEST_MESSAGES.en, 'tempest.spinner.label': 'Cargando' } } });
    expect(i18n.t('tempest.spinner.label')).toBe('Cargando');
    expect(i18n.t('tempest.common.close')).toBe('Close');
  });
});
