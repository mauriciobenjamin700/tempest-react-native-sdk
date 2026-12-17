import { fromMaterialSymbol } from '../materialSymbols';
import { iconNames, isIconName, normalizeIconName, validateIconName } from '../names';
import { iconStatus, preloadIcons, registerIcons , resetRegisteredIcons } from '../registry';

jest.mock(
  '@solar-icons/react-native/linear/home-2',
  () => ({ Home2Icon: () => null }),
  { virtual: true }
);

describe('icon names', () => {
  afterEach(() => resetRegisteredIcons());

  it('normalizes dirty and deprecated slugs', () => {
    expect(normalizeIconName(' Shopping_Cart ')).toBe('shopping-cart');
    expect(normalizeIconName('alert-circle')).toBe('circle-exclamation-point');
  });

  it('knows the built-in slugs and the registered ones', async () => {
    expect(iconNames).toContain('house');
    expect(isIconName('house')).toBe(true);
    expect(iconStatus('rocket')).toBe('missing');
    registerIcons({ rocket: () => null });
    expect(iconStatus('rocket')).toBe('ready');
    await expect(preloadIcons(['rocket'])).resolves.toBeUndefined();
  });

  it('validates typed values', () => {
    expect(validateIconName('')).toBeUndefined();
    expect(validateIconName('House')).toBeUndefined();
    expect(validateIconName('nope', 'inválido')).toBe('inválido');
  });

  it('bridges Material Symbols codes', () => {
    expect(fromMaterialSymbol('build')).toBe('wrench');
    expect(fromMaterialSymbol('unknown-code')).toBe('circle-question-mark');
    expect(fromMaterialSymbol(null, 'house')).toBe('house');
  });
});
