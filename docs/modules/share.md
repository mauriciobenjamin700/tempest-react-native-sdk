# Compartilhar e copiar

O subpath `tempest-react-native-sdk/share` abre a folha de compartilhamento do sistema e
escreve na área de transferência, com o **mesmo resultado uniforme** em Android, iOS e web. 🔗

```tsx
import { share, useClipboard, useShare } from 'tempest-react-native-sdk/share';
```

| Símbolo | Para quê |
| --- | --- |
| `share(payload)` | Abre a folha com texto, link ou **um** arquivo. Nunca rejeita. |
| `useShare(options)` | Hook com a API do web: `share`, `copyLink`, `canShare`. |
| `useClipboard(options)` | Copiar com um `copied` temporário para feedback. |
| `isShareSupported()` | Se existe folha de compartilhamento aqui. |
| `shareText(text, url)` | Junta mensagem e link numa string só. |
| `writeToClipboard(text)` | Copia e devolve `true`/`false`. |

!!! tip "Quer botões prontos?"
    `ShareButton` e `ShareActions` (WhatsApp, folha do sistema, copiar link) ficam em
    [`/media`](media.md).

## Instale as peers

```bash
npx expo install expo-sharing expo-clipboard
```

`expo-sharing` só é usado para compartilhar **arquivos**; texto e links vão pelo `Share` do
próprio React Native. `expo-clipboard` já é peer obrigatória do SDK (você provavelmente já o
tem).

!!! note "Expo Go ou development build"
    Os dois são módulos do Expo SDK e funcionam no Expo Go que traz esses módulos. Se o
    seu não trouxer, gere um *development build*
    (`npx expo run:android|ios` ou `npx eas-cli@latest build --profile development`).

## `share`

```tsx
import { share } from 'tempest-react-native-sdk/share';
import { Button } from 'tempest-react-native-sdk/ui';

export function ShareRideButton() {
  async function onPress() {
    const result = await share({
      title: 'Carona',
      text: 'Sexta, 07:05, Picos → Teresina',
      url: 'https://app.example.com/rides/42',
    });
    if (result.cancelled) return;
    if (result.unsupported) console.log('Sem folha de compartilhamento aqui');
    if (result.error) console.warn('Falhou', result.error);
  }

  return <Button label="Compartilhar" onPress={() => void onPress()} />;
}
```

`SharePayload`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `title` | `string` | Título da folha (Android) e assunto (e-mail). |
| `text` | `string` | Mensagem. |
| `url` | `string` | Link. No iOS vai separado; no Android é anexado ao texto. |
| `files` | `ShareFile[]` | Arquivos locais. **Só um por vez**; vai sem `text`/`url`. |

`ShareResult`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `shared` | `boolean` | A folha completou (no Android: abriu). |
| `cancelled` | `boolean` | O usuário fechou a folha (só o iOS informa). |
| `unsupported` | `boolean` | A plataforma não compartilha esse payload. |
| `error` | `unknown` | O erro, quando falhou de outro jeito. |

!!! warning "O Android não conta que o usuário desistiu"
    No Android, `shared: true` quer dizer "a folha abriu", não "foi compartilhado". O
    `expo-sharing` também não informa cancelamento. Não use `shared` para dar recompensa
    ou contar conversões.

### Arquivos

Um arquivo é uma URI local (`file://...`) de uma foto, uma imagem manipulada ou um
download, com `mimeType` (Android) e `uti` (iOS) opcionais:

```tsx
import { share } from 'tempest-react-native-sdk/share';

export async function sharePdf(uri: string): Promise<boolean> {
  const result = await share({
    title: 'Recibo',
    files: [{ uri, mimeType: 'application/pdf', uti: 'com.adobe.pdf' }],
  });
  return result.shared;
}
```

Mais de um arquivo devolve `unsupported: true`.

!!! info "Diferença do web"
    O web recebe objetos `File` do browser e aceita vários. Aqui um arquivo é uma URI
    local compartilhada pelo `expo-sharing`, que aceita um por vez.

## `useShare`

O hook tem a mesma API do `tempest-react-sdk`. `share` devolve um `ShareOutcome`
(`'shared' | 'cancelled' | 'unsupported' | 'failed'`), nunca rejeita, e `cancelled` não é
erro. `copyLink` é o fallback natural:

```tsx
import { View } from 'react-native';

import { useShare } from 'tempest-react-native-sdk/share';
import { Button } from 'tempest-react-native-sdk/ui';

export function InviteActions({ url }: { url: string }) {
  const { canShare, share, copyLink } = useShare({
    onError: (error) => console.warn('share falhou', error),
  });

  async function invite() {
    const outcome = await share({ title: 'Convite', text: 'Entre no meu grupo', url });
    if (outcome === 'unsupported' || outcome === 'failed') await copyLink(url);
  }

  return (
    <View>
      {canShare ? <Button label="Convidar" onPress={() => void invite()} /> : null}
      <Button label="Copiar link" variant="secondary" onPress={() => void copyLink(url)} />
    </View>
  );
}
```

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `canShare` | `boolean` | Existe folha de compartilhamento (sempre no Android/iOS). |
| `canShareFiles` | `boolean` | Sempre `false` no native (veja abaixo). |
| `share` | `(content: ShareContent) => Promise<ShareOutcome>` | Abre a folha com `title`, `text`, `url`. |
| `copyLink` | `(url: string) => Promise<boolean>` | Copia com `expo-clipboard`. |
| `prefetchImage` | `(imageUrl: string) => void` | Sem efeito no native, mantido por paridade. |

Opções: `onError(error)` é chamado em todo `'failed'`; `imageTimeoutMs` é aceito por
paridade e ignorado.

!!! info "Diferença do web"
    `ShareContent.imageUrl` e `imageFileName` são aceitos mas **ignorados**: anexar uma
    imagem remota junto do texto exigiria baixar o arquivo, e o SDK não depende de um
    módulo de arquivos. Para mandar um arquivo, baixe-o você e use `share({ files })`.

## `useClipboard`

Cópia com um `copied` que volta a `false` sozinho, para trocar o rótulo do botão:

```tsx
import { useClipboard } from 'tempest-react-native-sdk/share';
import { Button } from 'tempest-react-native-sdk/ui';

export function CopyPixCode({ code }: { code: string }) {
  const { copied, copy } = useClipboard({ resetAfter: 2000 });
  return (
    <Button
      label={copied ? 'Copiado!' : 'Copiar código Pix'}
      variant="secondary"
      onPress={() => void copy(code)}
    />
  );
}
```

| Opção / retorno | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `resetAfter` | `number` | `1500` | Tempo (ms) até `copied` voltar a `false`. |
| `copied` | `boolean` | — | `true` logo após uma cópia bem-sucedida. |
| `copy` | `(text: string) => Promise<boolean>` | — | Copia; copiar de novo reinicia a contagem. |
| `reset` | `() => void` | — | Zera `copied` agora. |

!!! note "Android e iOS sempre aceitam"
    No Android e no iOS, `setStringAsync` resolve `true`. Só o browser pode recusar a
    escrita, e então `copy` resolve `false` e `copied` não acende.

## Utilitários

```tsx
import { isShareSupported, shareText, writeToClipboard } from 'tempest-react-native-sdk/share';

export async function fallbackShare(text: string, url: string): Promise<void> {
  if (!isShareSupported()) {
    await writeToClipboard(shareText(text, url));
  }
}
```

- `isShareSupported()`: `true` no Android/iOS; no web, só onde existe `navigator.share`.
- `shareText(text, url)`: junta com quebra de linha, sem duplicar o link se o texto já o
  contém.
- `writeToClipboard(text)`: copia e resolve `false` em vez de rejeitar.

## Recapitulando

- `share` nunca rejeita e devolve `shared` / `cancelled` / `unsupported` / `error`.
- Arquivo: um só, por URI local, via `expo-sharing`.
- No Android, "compartilhado" significa "a folha abriu".
- `useShare` para a API do web; `useClipboard` para feedback de cópia.
- Botões prontos em [`/media`](media.md).
