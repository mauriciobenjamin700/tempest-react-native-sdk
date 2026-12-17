# Endurecimento do check:parity (PR #20) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar os três follow-ups declarados no PR #20, para que `npm run check:parity` nunca passe com uma matriz errada.

**Architecture:** A leitura de exports continua pura em `scripts/parity-lib.cjs`; ela passa a descartar comentários antes das regex. As regras de exit code ficam em `scripts/check-parity.mjs` e ganham testes que executam o CLI real dentro de um repositório temporário.

**Tech Stack:** Node (ESM + CJS), Jest 30 (`jest-expo`), sem dependências novas.

**Spec:** [PR #20](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/20) (seção "Pontos menores conhecidos") e [issue #7](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/7).

## Global Constraints

- Trabalhar no branch `feat/parity-matrix`. Não criar outro branch, não fazer push, não mexer no PR.
- Alterar somente: `scripts/parity-lib.cjs`, `scripts/check-parity.mjs`, `scripts/__tests__/*`, `README.md` (só a linha "Parity Check").
- `docs/parity.md` e `scripts/parity-status.json` não mudam: a matriz atual já está correta.
- Nenhuma dependência nova.
- JSDoc, mensagens do CLI e commits em inglês (padrão `fix: ...`); `docs/parity.md` segue em PT-BR.
- Sem `TEMPEST_REACT_SDK_DIR` e sem `../tempest-react-sdk`, `--check` continua avisando e saindo com 0.

## Pré-requisito

O `node_modules` local está sem o `eslint` declarado no `package.json`, e `npm run lint` falha antes de analisar qualquer arquivo. Rodar `npm ci` uma vez antes da Task 1 e confirmar que `npm run lint` executa e que `git status` não mostra mudança em `package-lock.json`. Se o lint acusar erros já existentes fora dos arquivos deste plano, reportar sem corrigir.

## Fora de escopo

Renomes da issue #7 (`ListTile` → `ListTile`, `BottomSheet` → `BottomSheet`, `AppTabs` × `BottomNavigation`): mudam a API pública e afetam os 25 PRs empilhados. Dependem de decisão dos mantenedores.

## Review Focus

- Export comentado (`// export { Chat }`): não pode contar como portado. Teste na Task 1.
- `//` ou `/*` dentro de string (`'https://x'`): não é comentário e não pode engolir os exports seguintes. Teste na Task 1.
- `TEMPEST_REACT_SDK_DIR=""`: equivale a não definida, portanto exit 0. Teste na Task 2.
- `TEMPEST_REACT_SDK_DIR` apontando para uma pasta que existe mas não é o SDK web: exit 1. Teste na Task 2.
- `docs/parity.md` inexistente: tratado como desatualizado, exit 1. Teste na Task 2.

---

### Task 1: Ignorar comentários ao ler os exports

Hoje `export { // Media, Chat⏎ Avatar }` perde `Avatar` e inventa `Chat`; `// export { Chat }` marca `Chat` como ✅.

**Files:**
- Modify: `scripts/parity-lib.cjs` (`parseExportedNames`, linhas 39-66)
- Test: `scripts/__tests__/parity-lib.test.js`

**Interfaces:**
- Produces: `parseExportedNames(source: string): Set<string>`, assinatura inalterada. O helper novo `stripComments(source: string): string` é interno, não exportado.

- [ ] **Step 1: Escrever os testes que falham**, dentro de `describe('parseExportedNames')`:

```js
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
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest scripts/__tests__/parity-lib.test.js`
Expected: FAIL em `ignores comments inside export braces` e `ignores commented-out exports`. O terceiro já passa: é proteção contra regressão.

- [ ] **Step 3: Implementar `stripComments`** e aplicá-lo a `source` no início de `parseExportedNames`. Uma só varredura, em que strings são casadas primeiro e devolvidas intactas:

```js
source.replace(/'[^'\n]*'|"[^"\n]*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) => (m[0] === '/' ? ' ' : m))
```

Acrescentar JSDoc no estilo do arquivo e citar, no JSDoc de `parseExportedNames`, que comentários são ignorados.

- [ ] **Step 4: Confirmar que passa**

Run: `npx jest scripts`
Expected: PASS, 13 testes.

- [ ] **Step 5: Commit**

```bash
git add scripts/parity-lib.cjs scripts/__tests__/parity-lib.test.js
git commit -m "fix: ignore comments when reading SDK exports for the parity matrix"
```

---

### Task 2: Falhar com caminho explícito inválido e matriz desatualizada

**Files:**
- Modify: `scripts/check-parity.mjs` (cabeçalho, linhas 86-99 e 144-148)
- Modify: `README.md:196`
- Create: `scripts/__tests__/check-parity.test.js`

**Interfaces:**
- Consumes: nada da Task 1.
- Produces: contrato de saída do CLI:

| Situação | `--check` | `--write` |
| --- | --- | --- |
| env ausente ou vazia, SDK irmão ausente | 0, `Skipping.` em stdout | 1 |
| env definida, caminho não contém `src/components` | 1, `not found at` em stderr | 1 |
| item sem status | 1 (como hoje) | 0, com aviso (como hoje) |
| `docs/parity.md` ausente ou desatualizado | 1, `out of date` em stderr | regenera, 0 |
| tudo em dia | 0, `Parity check passed.` | 0 |

- [ ] **Step 1: Escrever os testes que falham.** O script deriva a raiz da própria localização, então o teste copia os scripts para um repositório temporário e não depende da máquina:

```js
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPTS = path.resolve(__dirname, '..');
let tmp;
let repo;
let webSdk;

function run(mode, sdkDir) {
  const env = { ...process.env };
  delete env.TEMPEST_REACT_SDK_DIR;
  if (sdkDir !== undefined) env.TEMPEST_REACT_SDK_DIR = sdkDir;
  return spawnSync(process.execPath, [path.join(repo, 'scripts', 'check-parity.mjs'), mode], {
    env,
    encoding: 'utf8',
  });
}

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parity-'));
  repo = path.join(tmp, 'native');
  webSdk = path.join(tmp, 'web-sdk');
  for (const dir of ['scripts', 'docs', 'src/sdk']) fs.mkdirSync(path.join(repo, dir), { recursive: true });
  for (const file of ['check-parity.mjs', 'parity-lib.cjs']) {
    fs.copyFileSync(path.join(SCRIPTS, file), path.join(repo, 'scripts', file));
  }
  fs.writeFileSync(path.join(repo, 'scripts', 'parity-status.json'), '{}');
  fs.writeFileSync(path.join(repo, 'src/sdk/index.ts'), "export { Button } from './button';\n");
  fs.mkdirSync(path.join(webSdk, 'src/components/Button'), { recursive: true });
});

afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe('check-parity CLI', () => {
  it.each([undefined, ''])('skips when the default web SDK is absent (env: %p)', (sdkDir) => {
    const result = run('--check', sdkDir);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Skipping.');
  });

  it('fails when TEMPEST_REACT_SDK_DIR does not exist', () => {
    const result = run('--check', path.join(tmp, 'typo'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('not found at');
  });

  it('fails when TEMPEST_REACT_SDK_DIR is not the web SDK', () => {
    const result = run('--check', repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('not found at');
  });

  it('fails when docs/parity.md is missing or out of date and passes after --write', () => {
    const missing = run('--check', webSdk);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('out of date');

    expect(run('--write', webSdk).status).toBe(0);
    const fresh = run('--check', webSdk);
    expect(fresh.status).toBe(0);
    expect(fresh.stdout).toContain('Parity check passed.');

    fs.appendFileSync(path.join(repo, 'docs/parity.md'), 'manual edit\n');
    const stale = run('--check', webSdk);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('out of date');
  });

  it('fails when a web item has no status', () => {
    fs.mkdirSync(path.join(webSdk, 'src/components/Chat'));
    const result = run('--check', webSdk);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('components/Chat');
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest scripts/__tests__/check-parity.test.js`
Expected: FAIL nos dois testes de `TEMPEST_REACT_SDK_DIR` inválida e no de `docs/parity.md`; os demais passam.

- [ ] **Step 3: Implementar em `main()`** conforme a tabela acima. O skip com exit 0 passa a valer só em modo check **e** com a env ausente ou vazia. O ramo `out of date` usa `console.error` e `return 1`, sem imprimir `Parity check passed.`

- [ ] **Step 4: Atualizar a documentação do contrato**: comentário de cabeçalho do script (linhas 12-21) e `README.md:196`, dizendo que `--check` só é pulado quando a env não está definida e o SDK irmão não existe, e que falha também com caminho inválido ou `docs/parity.md` desatualizado.

- [ ] **Step 5: Verificar tudo**

Run: `npx jest scripts && npm run lint && npm run typecheck && npm run check:parity`
Expected: 19 testes de `scripts` passando; lint e typecheck sem erros; `check:parity` sai com 0.

Run: `TEMPEST_REACT_SDK_DIR=/nao/existe npm run check:parity; echo $?`
Expected: `1`

Run: `git diff --stat af4f6e7 -- docs/parity.md scripts/parity-status.json`
Expected: saída vazia.

- [ ] **Step 6: Commit**

```bash
git add scripts/check-parity.mjs scripts/__tests__/check-parity.test.js README.md
git commit -m "fix: fail check:parity on an invalid SDK path or an outdated matrix"
```

---

## Verificação do orquestrador

Depois do agy, o orquestrador lê o diff, repete os comandos do Step 5 da Task 2 e roda `--check` contra um clone real do `tempest-react-sdk` (esperado: 140 componentes, 56 hooks, 42 módulos, exit 0). Push e atualização do PR só com autorização.
