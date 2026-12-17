import { BUILT_IN_ICONS } from '../builtInIcons';
import { fromMaterialSymbol, materialToLucide } from '../materialSymbols';
import { iconNames } from '../names';

const { existsSync, readFileSync } = jest.requireActual<{
  existsSync: (path: string) => boolean;
  readFileSync: (path: string, encoding: 'utf8') => string;
}>('fs');
const { dirname, join } = jest.requireActual<{
  dirname: (path: string) => string;
  join: (...parts: string[]) => string;
}>('path');

const ICONS_DIR = join(__dirname, '..');
const SOLAR_LINEAR = findSolarLinear(__dirname);

/**
 * Walks up from `start` to the `node_modules` that holds Solar, which is the
 * workspace root under npm workspaces and the package itself otherwise.
 */
function findSolarLinear(start: string): string {
  const candidate = join(start, 'node_modules/@solar-icons/react-native/dist/icons/linear');
  if (existsSync(candidate) || dirname(start) === start) return candidate;
  return findSolarLinear(dirname(start));
}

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
