import { createI18n } from '../createI18n';
import { TEMPEST_MESSAGES_PT_BR } from '../messages/ptBR';
import { COMPONENT_TABLES, TEMPEST_MESSAGES } from '../tempestMessages';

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

describe('component tables', () => {
  test('ship pt-BR and en with the same keys, under tempest.*', () => {
    for (const table of COMPONENT_TABLES) {
      const ptKeys = Object.keys(table['pt-BR']).sort();
      expect(Object.keys(table.en).sort()).toEqual(ptKeys);
      for (const key of ptKeys) expect(key).toMatch(/^tempest\.\w+(?:\.\w+)+$/);
    }
  });

  test('own their keys: none is also in the flat catalogs or in another table', () => {
    const seen = new Set<string>(Object.keys(TEMPEST_MESSAGES_PT_BR));
    for (const table of COMPONENT_TABLES) {
      for (const key of Object.keys(table['pt-BR'])) {
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });

  test('are merged into TEMPEST_MESSAGES', () => {
    expect(TEMPEST_MESSAGES['pt-BR']['tempest.common.close']).toBe('Fechar');
    expect(TEMPEST_MESSAGES.en['tempest.errorState.retry']).toBe('Try again');
    expect(TEMPEST_MESSAGES.en['tempest.copyButton.copied']).toBe('Copied');
  });
});
