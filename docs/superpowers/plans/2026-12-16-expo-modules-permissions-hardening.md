# Permissões dos módulos Expo (PR #27) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Impedir que os plugins novos, adicionados sem opções, declarem permissões que o app não usa.

**Architecture:** Só configuração: opções do `expo-audio` e do `expo-secure-store` no `app.json`. Nenhum código muda.

**Tech Stack:** Expo 58, `expo-audio` 58, `expo-secure-store` 58.

**Spec:** [PR #27](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/27). Referência: documentação v58 de [expo-audio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/) e [expo-secure-store](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/).

## Global Constraints

- Trabalhar no branch `chore/expo-modules-for-ports`, já ativo. Sem commit, push, merge, stash, troca de branch ou alteração de PR.
- Alterar somente o `app.json`. Nenhuma dependência nova ou atualizada; `package.json` e `package-lock.json` não mudam.
- Máquina modesta: rodar só os comandos deste plano. Não rodar `expo prebuild`, `expo run`, `eas` nem a suíte de testes.

## Decisões

| Situação | Comportamento |
| --- | --- |
| Áudio em segundo plano | `enableBackgroundPlayback: false`. O padrão é `true`: declara o modo `audio` no iOS e um serviço em primeiro plano no Android, que as lojas cobram justificar. Nenhum PR da stack toca áudio em segundo plano |
| Texto do microfone | "ao gravar vídeos e áudios", igual no `expo-camera` e no `expo-audio`: o gravador de áudio usa a mesma permissão |
| `RECORD_AUDIO` no Android | Continua: o `AudioRecorder` (#39) precisa |
| Face ID | `faceIDPermission: false`. Nenhum PR usa `requireAuthentication`, e o texto padrão é em inglês |

## Fora de escopo

- Textos de localização em inglês: o Expo aplica o plugin `expo-location` mesmo fora do `app.json`. O #43 já configura esse plugin; os textos restantes se resolvem lá.
- Versões que o `expo install --check` aponta como desatualizadas: já vinham da base, como a descrição do PR informa.

---

### Task 1: Opções dos plugins

**Files:**
- Modify: `app.json`

- [ ] **Step 1: Ver o estado atual**

Run:

```bash
npx expo config --type introspect --json 2>/dev/null | node -e "const c=JSON.parse(require('fs').readFileSync(0));const i=c.ios.infoPlist;console.log({background:i.UIBackgroundModes,faceId:i.NSFaceIDUsageDescription,mic:i.NSMicrophoneUsageDescription,foreground:c.android.permissions.filter(p=>/FOREGROUND/.test(p)),record:c.android.permissions.includes('android.permission.RECORD_AUDIO')})"
```

Expected: `background: ['audio']`, `faceId` em inglês, `mic` só com "vídeos" e duas permissões `FOREGROUND_SERVICE*`.

- [ ] **Step 2: Editar `plugins` no `app.json`.** Em `expo-camera`, o `microphonePermission` passa a `"Permita que $(PRODUCT_NAME) acesse seu microfone ao gravar vídeos e áudios."`. Trocar `"expo-audio"` e `"expo-secure-store"` por:

```json
[
  "expo-audio",
  {
    "microphonePermission": "Permita que $(PRODUCT_NAME) acesse seu microfone ao gravar vídeos e áudios.",
    "enableBackgroundPlayback": false
  }
],
```

```json
[
  "expo-secure-store",
  {
    "faceIDPermission": false
  }
],
```

A ordem dos plugins não muda.

- [ ] **Step 3: Verificar.** Mesmo comando do Step 1.

Expected: `background` e `faceId` `undefined`, `mic` com "vídeos e áudios", `foreground: []` e `record: true`.

Mensagem sugerida: `fix: drop unused background audio and Face ID permissions`

---

## Integração com a stack (feita pelo revisor)

- O #43 insere `expo-location` e `expo-notifications` logo antes de `"expo-audio"`, então há um conflito no `app.json` ao levar esta mudança até ele. Resolução: manter os dois blocos do #43 e as versões com opções de `expo-audio` e `expo-secure-store`.
- Continua valendo: merge commit, nunca squash.
