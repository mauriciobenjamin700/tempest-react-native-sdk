const {
  hookFileToName,
  parseExportedNames,
  resolveItem,
  findMissing,
  summarize,
  renderMarkdown,
} = require('../parity-lib.cjs');

describe('hookFileToName', () => {
  it('converts kebab-case hook files to camelCase hook names', () => {
    expect(hookFileToName('use-foo-bar.ts')).toBe('useFooBar');
    expect(hookFileToName('use-is-first-render.ts')).toBe('useIsFirstRender');
  });

  it('skips tests, non-hook helpers and non-ts files', () => {
    expect(hookFileToName('use-foo.test.tsx')).toBeNull();
    expect(hookFileToName('use-foo.full.test.tsx')).toBeNull();
    expect(hookFileToName('format-shortcut.ts')).toBeNull();
    expect(hookFileToName('index.ts')).toBeNull();
    expect(hookFileToName('use-foo.md')).toBeNull();
  });
});

describe('parseExportedNames', () => {
  it('collects value and type re-exports, aliases and declarations', () => {
    const source = [
      "export {",
      "  Avatar,",
      "  type AvatarProps,",
      "  Inner as Outer,",
      "} from '@/shared/components/ui';",
      "export { useCamera, type UseCameraResult } from '@/shared/hooks';",
      'export const createThing = () => null;',
      'export function helper() {}',
    ].join('\n');

    const names = parseExportedNames(source);

    expect(names).toEqual(
      new Set(['Avatar', 'AvatarProps', 'Outer', 'useCamera', 'UseCameraResult', 'createThing', 'helper']),
    );
  });

  it('ignores comments inside export braces', () => {
    const source = [
      'export {',
      '  // Media, Chat',
      '  Avatar,',
      '  /* layout */ Badge,',
      '  Card, // see {@link Drawer}',
      '  Input,',
      "} from './ui';",
    ].join('\n');

    expect(parseExportedNames(source)).toEqual(new Set(['Avatar', 'Badge', 'Card', 'Input']));
  });

  it('ignores commented-out exports', () => {
    const source = ["// export { Chat } from './chat';", '/*', 'export const Drawer = 1;', '*/'].join('\n');

    expect(parseExportedNames(source)).toEqual(new Set());
  });

  it('does not treat comment markers inside strings as comments', () => {
    const source = [
      "export const DOCS_URL = 'https://example.com'; export const A = 1;",
      'export const GLOB = "src/*"; export const B = 1;',
      '/* end */ export const C = 1;',
    ].join('\n');

    expect(parseExportedNames(source)).toEqual(new Set(['DOCS_URL', 'A', 'GLOB', 'B', 'C']));
  });
});

describe('resolveItem', () => {
  const exported = new Set(['Button']);

  it('auto-detects ported items exported by the native SDK', () => {
    expect(resolveItem('Button', undefined, exported)).toEqual({ name: 'Button', status: 'ported', auto: true });
    expect(resolveItem('Button', { status: 'pending' }, exported).status).toBe('ported');
  });

  it('uses the status file entry otherwise', () => {
    expect(resolveItem('ListTile', { status: 'native-equivalent', as: 'ListTile' }, exported)).toEqual({
      name: 'ListTile',
      status: 'native-equivalent',
      as: 'ListTile',
      auto: false,
    });
  });

  it('marks items without entry as missing', () => {
    expect(resolveItem('Chat', undefined, exported).status).toBe('missing');
  });

  it('rejects unknown statuses', () => {
    expect(() => resolveItem('Chat', { status: 'done' }, exported)).toThrow(/Chat/);
  });
});

describe('findMissing and summarize', () => {
  const resolved = {
    components: [
      { name: 'Button', status: 'ported' },
      { name: 'Chat', status: 'missing' },
      { name: 'Portal', status: 'not-applicable' },
    ],
    hooks: [{ name: 'useFoo', status: 'pending' }],
    modules: [],
  };

  it('lists items without status grouped by category', () => {
    expect(findMissing(resolved)).toEqual(['components/Chat']);
  });

  it('counts statuses per category', () => {
    const summary = summarize(resolved);
    expect(summary.components).toMatchObject({ total: 3, ported: 1, missing: 1, 'not-applicable': 1 });
    expect(summary.hooks).toMatchObject({ total: 1, pending: 1 });
    expect(summary.modules.total).toBe(0);
  });
});

describe('renderMarkdown', () => {
  it('renders PT-BR sections with tables and the equivalent name', () => {
    const md = renderMarkdown({
      components: [{ name: 'ListTile', status: 'native-equivalent', as: 'ListTile', note: 'linha de lista' }],
      hooks: [{ name: 'useHover', status: 'not-applicable', reason: 'sem hover no toque' }],
      modules: [],
    });

    expect(md).toContain('## Componentes');
    expect(md).toContain('## Hooks');
    expect(md).toContain('## Módulos');
    expect(md).toContain('| ListTile | 🔁 equivalente nativo | `ListTile` — linha de lista |');
    expect(md).toContain('| useHover | ⛔ não se aplica | sem hover no toque |');
  });
});
