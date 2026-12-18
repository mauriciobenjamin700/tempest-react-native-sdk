import { SHOWCASE_REGISTRY } from '../data/registry';

const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: 'utf8') => string;
}>('fs');
const { join } = jest.requireActual<{ join: (...parts: string[]) => string }>('path');

const SDK_ENTRIES = join(
  jest.requireActual<{ cwd: () => string }>('process').cwd(),
  '../../packages/tempest-react-native-sdk/src/sdk'
);

/**
 * Reads the names a subpath entry exports, from its source text.
 *
 * @param subpath Import specifier, e.g. `tempest-react-native-sdk/ui`.
 * @returns Exported identifiers.
 */
function exportedNames(subpath: string): Set<string> {
  const entry = subpath === 'tempest-react-native-sdk' ? 'index' : subpath.split('/')[1];
  const source = readFileSync(join(SDK_ENTRIES, `${entry}.ts`), 'utf8');
  const names = new Set<string>();
  for (const block of source.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const part of block[1].split(',')) {
      const name = part.replace(/^\s*type\s+/, '').split(/\s+as\s+/).pop()?.trim();
      if (name) names.add(name);
    }
  }
  return names;
}

describe('showcase registry imports', () => {
  /**
   * The badge names the subpath of the snippet's first import, and when the
   * snippet imports any component that first import must be one, so the badge
   * points at the demo's component rather than at a helper hook.
   */
  it.each(SHOWCASE_REGISTRY.map((item) => [item.slug, item] as const))(
    '%s shows the subpath its snippet imports, and that subpath exports the names',
    (_slug, item) => {
      const imports = [...item.snippet.matchAll(/import\s+\{([^}]*)\}\s+from\s+'(tempest-react-native-sdk[^']*)'/g)];
      expect(imports.length).toBeGreaterThan(0);
      expect(item.importPath).toBe(imports[0][2]);
      const hasComponent = (names: string): boolean => /(^|[\s,{])[A-Z][A-Za-z0-9]*[a-z]/.test(names);
      if (imports.some(([, names]) => hasComponent(names))) {
        expect([item.slug, hasComponent(imports[0][1])]).toEqual([item.slug, true]);
      }
      for (const [, names, subpath] of imports) {
        const exported = exportedNames(subpath);
        for (const name of names.split(',').map((part) => part.replace(/^\s*type\s+/, '').trim()).filter(Boolean)) {
          expect([subpath, name, exported.has(name)]).toEqual([subpath, name, true]);
        }
      }
    }
  );
});
