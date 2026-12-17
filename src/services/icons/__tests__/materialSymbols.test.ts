import { BUILT_IN_ICONS, fromMaterialSymbol, iconNames, materialToLucide } from '..';

const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: 'utf8') => string;
}>('fs');

const ICONS_DIR = 'src/services/icons';
const SOLAR_LINEAR = 'node_modules/@solar-icons/react-native/dist/icons/linear';

/**
 * Reads the static Solar imports of a built-in table and checks each glyph
 * module on disk, so a typo in a subpath fails here instead of in Metro.
 */
function solarRequires(file: string): { path: string; exportName: string }[] {
  const source = readFileSync(`${ICONS_DIR}/${file}`, 'utf8');
  return [
    ...source.matchAll(/^import \{ (\w+) \} from '@solar-icons\/react-native\/linear\/([a-z0-9-]+)';$/gm),
  ].map((match) => ({ path: match[2], exportName: match[1] }));
}

describe('materialToLucide', () => {
  it('only targets slugs that render without registration', () => {
    const notBuiltIn = Object.entries(materialToLucide).filter(
      ([, slug]) => !(iconNames as readonly string[]).includes(slug)
    );
    expect(notBuiltIn).toEqual([]);
  });

  it('resolves the showcase codes to built-in slugs', () => {
    for (const code of ['build', 'format_paint', 'electrical_services', 'ac_unit']) {
      expect(BUILT_IN_ICONS).toHaveProperty([fromMaterialSymbol(code)]);
    }
  });

  it('points every built-in loader at a Solar module that exports the named glyph', () => {
    const loaders = [
      ...solarRequires('builtInIcons.ts'),
      ...solarRequires('builtInIconsMaterial.ts'),
    ];
    expect(loaders.length).toBe(Object.keys(BUILT_IN_ICONS).length);
    const broken = loaders.filter(({ path, exportName }) => {
      try {
        return !readFileSync(`${SOLAR_LINEAR}/${path}.mjs`, 'utf8').includes(exportName);
      } catch {
        return true;
      }
    });
    expect(broken).toEqual([]);
  });
});
