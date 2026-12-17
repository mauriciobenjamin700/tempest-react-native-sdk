/**
 * Pure helpers behind `scripts/check-parity.mjs`.
 *
 * Kept free of filesystem access so jest can exercise name conversion,
 * status resolution and Markdown rendering without the web SDK checkout.
 * CommonJS (`.cjs`) so both jest (CJS) and the ESM CLI can load it.
 */

const STATUSES = {
  ported: { icon: '✅', label: 'portado' },
  'native-equivalent': { icon: '🔁', label: 'equivalente nativo' },
  ios: { icon: '🍎', label: 'só iOS' },
  android: { icon: '🤖', label: 'só Android' },
  'not-applicable': { icon: '⛔', label: 'não se aplica' },
  pending: { icon: '⏳', label: 'pendente' },
};

const CATEGORIES = [
  { key: 'components', title: 'Componentes' },
  { key: 'hooks', title: 'Hooks' },
  { key: 'modules', title: 'Módulos' },
];

/**
 * Converts a web SDK hook file name into the exported hook name.
 *
 * @param {string} fileName File inside `src/hooks/`, e.g. `use-foo-bar.ts`.
 * @returns {string | null} `useFooBar`, or `null` for tests, helpers that are
 *   not `use-*` hooks and non-TypeScript files.
 */
function hookFileToName(fileName) {
  const match = /^use-([a-z0-9-]+)\.tsx?$/.exec(fileName);
  if (!match) {
    return null;
  }
  return 'use' + match[1].split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('');
}

/**
 * Strips line (`//`) and block (`/* ... *\/`) comments while preserving string literals.
 *
 * @param {string} source TypeScript source text.
 * @returns {string} Source text with comments replaced by spaces.
 */
function stripComments(source) {
  return source.replace(/'[^'\n]*'|"[^"\n]*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) => (m[0] === '/' ? ' ' : m));
}

/**
 * Extracts every name exported by a TypeScript barrel file.
 *
 * Regex-based on purpose: the SDK entry is a flat list of `export { ... } from`
 * blocks plus occasional declarations, so a TypeScript parser would be a
 * dependency with no extra precision. Comments are ignored before matching, and
 * type-only exports are included because a ported `FooProps` is still public surface.
 *
 * @param {string} source Contents of a subpath entry (`src/sdk/*.ts`).
 * @returns {Set<string>} Exported identifiers (aliases resolve to the alias).
 */
function parseExportedNames(source) {
  const cleanSource = stripComments(source);
  const names = new Set();
  for (const block of cleanSource.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const raw of block[1].split(',')) {
      const spec = raw.trim().replace(/^type\s+/, '');
      if (!spec) continue;
      const alias = /\bas\s+(\w+)$/.exec(spec);
      names.add(alias ? alias[1] : spec.split(/\s+/)[0]);
    }
  }
  for (const decl of cleanSource.matchAll(
    /export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|type|interface|enum)\s+(\w+)/g,
  )) {
    names.add(decl[1]);
  }
  return names;
}

/**
 * Resolves the parity status of a single web SDK item.
 *
 * A name exported by the native SDK always counts as `ported`: the export is
 * the ground truth, so the status file never has to be edited when something
 * lands. Otherwise the status file entry is used; no entry yields `missing`,
 * which makes `--check` fail.
 *
 * @param {string} name Web SDK item name.
 * @param {{status: string, as?: string, note?: string, reason?: string} | undefined} entry
 *   Entry from `scripts/parity-status.json`.
 * @param {Set<string>} exported Names exported by the subpath entries.
 * @returns {{name: string, status: string, auto: boolean, as?: string, note?: string, reason?: string}}
 * @throws {Error} When the entry carries an unknown status.
 */
function resolveItem(name, entry, exported) {
  if (exported.has(name)) {
    return { name, status: 'ported', auto: true };
  }
  if (!entry) {
    return { name, status: 'missing', auto: false };
  }
  if (!Object.prototype.hasOwnProperty.call(STATUSES, entry.status)) {
    throw new Error(`Unknown parity status "${entry.status}" for ${name}`);
  }
  return { name, ...entry, auto: false };
}

/**
 * Lists the items that have neither a status entry nor a native export.
 *
 * @param {Record<string, Array<{name: string, status: string}>>} resolved Items per category.
 * @returns {string[]} `category/name` identifiers.
 */
function findMissing(resolved) {
  return CATEGORIES.flatMap(({ key }) =>
    (resolved[key] || []).filter((item) => item.status === 'missing').map((item) => `${key}/${item.name}`),
  );
}

/**
 * Counts items per status for each category.
 *
 * @param {Record<string, Array<{status: string}>>} resolved Items per category.
 * @returns {Record<string, Record<string, number>>} Counts with a `total` key.
 */
function summarize(resolved) {
  const summary = {};
  for (const { key } of CATEGORIES) {
    const counts = { total: 0 };
    for (const status of [...Object.keys(STATUSES), 'missing']) counts[status] = 0;
    for (const item of resolved[key] || []) {
      counts.total += 1;
      counts[item.status] += 1;
    }
    summary[key] = counts;
  }
  return summary;
}

/**
 * Builds the "Observação" cell for an item.
 *
 * @param {{status: string, as?: string, note?: string, reason?: string, auto?: boolean}} item Resolved item.
 * @returns {string} Cell text, escaped for Markdown tables.
 */
function describeItem(item) {
  const parts = [];
  if (item.as) parts.push('`' + item.as + '`');
  if (item.reason) parts.push(item.reason);
  if (item.note) parts.push(item.note);
  if (item.auto) parts.push('exportado por `src/sdk`');
  return parts.join(' — ').replace(/\|/g, '\\|');
}

/**
 * Formats a status as icon plus PT-BR label.
 *
 * @param {string} status Resolved status.
 * @returns {string} e.g. `✅ portado`, or `❓ sem status` for missing items.
 */
function statusLabel(status) {
  const meta = STATUSES[status];
  return meta ? `${meta.icon} ${meta.label}` : '❓ sem status';
}

/**
 * Renders `docs/parity.md` from the resolved items.
 *
 * @param {Record<string, Array<object>>} resolved Items per category.
 * @returns {string} Markdown document ending with a newline.
 */
function renderMarkdown(resolved) {
  const summary = summarize(resolved);
  const statusKeys = Object.keys(STATUSES);
  const lines = [
    '# Matriz de paridade com o tempest-react-sdk',
    '',
    '> Arquivo gerado por `npm run parity:write` (`scripts/check-parity.mjs`). Não edite à mão:',
    '> altere `scripts/parity-status.json` ou exporte o item num entry de `packages/tempest-react-native-sdk/src/sdk/`.',
    '',
    'Legenda: ' + statusKeys.map(statusLabel).join(' · ') + '.',
    '',
    '## Resumo',
    '',
    '| Categoria | Total | ' + statusKeys.map((s) => STATUSES[s].icon).join(' | ') + ' |',
    '| --- | ---: | ' + statusKeys.map(() => '---:').join(' | ') + ' |',
  ];
  for (const { key, title } of CATEGORIES) {
    lines.push(`| ${title} | ${summary[key].total} | ` + statusKeys.map((s) => summary[key][s]).join(' | ') + ' |');
  }
  for (const { key, title } of CATEGORIES) {
    lines.push('', `## ${title}`, '');
    const items = [...(resolved[key] || [])].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    if (!items.length) {
      lines.push('_Nenhum item._');
      continue;
    }
    lines.push('| Item | Status | Observação |', '| --- | --- | --- |');
    for (const item of items) {
      lines.push(`| ${item.name} | ${statusLabel(item.status)} | ${describeItem(item)} |`);
    }
  }
  return lines.join('\n') + '\n';
}

module.exports = {
  CATEGORIES,
  STATUSES,
  findMissing,
  hookFileToName,
  parseExportedNames,
  renderMarkdown,
  resolveItem,
  summarize,
};
