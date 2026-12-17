# Ajustes do build iOS de simulador (PR #26) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o build de simulador funcionar: hoje o `expo prebuild`, primeira etapa do build na EAS, falha porque a imagem do splash é um SVG. Corrigir também o perfil `production`, que o README manda usar e não existe.

**Architecture:** O SVG do splash só embrulha um PNG de 447×447; esse PNG é extraído e passa a ser a imagem. Um teste leve trava as duas condições que quebraram.

**Tech Stack:** Expo 58, `expo-splash-screen` 58, EAS CLI, Jest 30.

**Spec:** [PR #26](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/26) e [issue #9](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/9).

## Global Constraints

- Trabalhar no branch `feat/eas-simulator-build-v2`, já ativo. Sem commit, push, merge, stash, troca de branch ou alteração de PR.
- Alterar somente: `app.json` (só o caminho da imagem do splash), `eas.json`, `README.md` (só a seção "iOS Without a Mac, an iPhone, or an Apple ID").
- Criar somente: `src/assets/images/splash-logo.png`, `scripts/__tests__/native-config.test.js`. Remover somente: `src/assets/images/image1.svg`.
- Nenhuma dependência nova. Não rodar `eas`, `expo prebuild`, `expo run` nem login.
- Máquina modesta: rodar só os comandos deste plano, um por vez, sem a suíte completa.
- README, código e nomes de teste em inglês.

## Decisões

| Situação | Comportamento |
| --- | --- |
| Splash em SVG | O `expo-splash-screen` recusa (`Invalid mimeType for image`). Usar o PNG que já está dentro do SVG: mesmo desenho e mesmo tamanho. O `splash-icon.png` não serve: é o ícone do template |
| Perfil `production` | Criar vazio (`{}`), o mínimo que a documentação indica. `eas submit` não precisa de perfil próprio |
| `cli.appVersionSource` | `local`: é o comportamento atual. Sem o campo, o EAS CLI avisa que ele será obrigatório |
| `eas init` | Grava `extra.eas.projectId` no `app.json`; o README passa a dizer que essa mudança deve ser commitada |

## Fora de escopo

- Rodar o primeiro build e validar no Appetize (pendências da issue #9): exige a conta Expo do dono do projeto.

---

### Task 1: Splash em PNG, perfis da EAS e README

**Files:**
- Create: `src/assets/images/splash-logo.png`, `scripts/__tests__/native-config.test.js`
- Modify: `app.json`, `eas.json`, `README.md`
- Delete: `src/assets/images/image1.svg`

- [ ] **Step 1: Escrever o teste que falha.** Criar `scripts/__tests__/native-config.test.js`:

```js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const PNG_SIGNATURE = '89504e470d0a1a0a';

describe('native build config', () => {
  test('the splash image is a PNG, since prebuild rejects SVG', () => {
    const { plugins } = JSON.parse(read('app.json')).expo;
    const [, splash] = plugins.find((plugin) => plugin[0] === 'expo-splash-screen');
    const header = fs.readFileSync(path.join(ROOT, splash.image)).subarray(0, 8);
    expect(header.toString('hex')).toBe(PNG_SIGNATURE);
  });

  test('every EAS profile used in the scripts and the README exists', () => {
    const profiles = Object.keys(JSON.parse(read('eas.json')).build);
    const sources = read('package.json') + read('README.md');
    const used = [...sources.matchAll(/--profile ([\w-]+)/g)].map((match) => match[1]);
    expect(used).toContain('simulator');
    expect(used.filter((profile) => !profiles.includes(profile))).toEqual([]);
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest scripts/__tests__/native-config.test.js`
Expected: 2 FAIL (assinatura do arquivo e perfil `production`).

- [ ] **Step 3: Extrair o PNG e remover o SVG**

Run: `node -e "const fs=require('fs');const d='src/assets/images/';const m=fs.readFileSync(d+'image1.svg','utf8').match(/data:image\/png;base64,([^\"]+)/);fs.writeFileSync(d+'splash-logo.png',Buffer.from(m[1],'base64'))"`

Depois: `rm src/assets/images/image1.svg`. Em `app.json`, trocar `./src/assets/images/image1.svg` por `./src/assets/images/splash-logo.png`.

- [ ] **Step 4: `eas.json`**

```json
{
  "cli": {
    "appVersionSource": "local"
  },
  "build": {
    "simulator": {
      "ios": {
        "simulator": true
      }
    },
    "production": {}
  }
}
```

- [ ] **Step 5: README**, só na seção citada:
  - Comentário do `eas init`: `# first time only: links the project to EAS (commit the app.json change)`.
  - Item do Appetize: dizer que ele aceita o arquivo `.zip` ou `.tar.gz`, sem descompactar.
  - Nota final: trocar `eas build …` e `eas submit` por `npx eas-cli@latest build …` e `npx eas-cli@latest submit`, como no resto da seção.

- [ ] **Step 6: Verificar**

Run: `npx jest scripts/__tests__/native-config.test.js`
Expected: 2 PASS.

O `npm run lint` não cobre `scripts/`, então não há lint a rodar aqui.

Mensagem sugerida: `fix: use a PNG splash so prebuild works and add the production EAS profile`
