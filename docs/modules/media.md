# Componentes de mídia

O subpath `tempest-react-native-sdk/media` traz os componentes prontos de mídia: tocar
áudio e vídeo, gravar voz, escolher arquivos, recortar imagem e compartilhar link. 🎬

```tsx
import { AudioPlayer, FileUpload, VideoPlayer } from 'tempest-react-native-sdk/media';
```

| Componente | Para quê | Peer |
| --- | --- | --- |
| `AudioPlayer` | Tocar um clipe com barra de progresso. | `expo-audio` |
| `AudioRecorder` | Gravar uma nota de voz com medidor e revisão. | `expo-audio` |
| `VideoPlayer` | Tocar vídeo com play, busca, mudo, velocidade e tela cheia. | `expo-video` |
| `FileUpload` + `createUploadFormData` | Escolher arquivos e montar o `FormData` do upload. | `expo-document-picker` |
| `ImageCropper` | Recortar uma imagem em proporção fixa. | `expo-image-manipulator` |
| `ShareButton` / `ShareActions` | Botões de compartilhar (folha do sistema, WhatsApp, copiar). | `expo-clipboard` (já obrigatória) |

As funções e hooks por baixo (tocar som avulso, gravar sem UI, compartilhar sem botão)
ficam em [`/audio`](audio.md) e [`/share`](share.md).

## Instale as peers

Instale **só as dos componentes que você usa**:

```bash
npx expo install expo-audio expo-video expo-document-picker expo-image-manipulator
```

Cada componente carrega o módulo nativo dele **na primeira renderização**, não no import:
uma tela que nunca toca vídeo não precisa do `expo-video`. Sem a peer instalada, o
componente lança erro ao renderizar.

Para o `AudioRecorder` gravar, declare a permissão de microfone no `app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": "Permita que $(PRODUCT_NAME) acesse seu microfone ao gravar áudios."
        }
      ],
      "expo-video"
    ]
  }
}
```

!!! note "Expo Go ou development build"
    Todas as peers são módulos do Expo SDK e rodam no Expo Go que as traz. Os textos de
    permissão e os config plugins do `app.json` só entram num *development build* ou build
    de loja (`npx expo run:android|ios` ou
    `npx eas-cli@latest build --profile development`).

!!! info "Idioma dos rótulos"
    `AudioPlayer`, `AudioRecorder`, `VideoPlayer`, `ShareButton` e `ShareActions` seguem o
    `I18nProvider` (veja [i18n](i18n.md)) e aceitam `locale` (qualquer tag; inglês para
    `en`/`en-*`, pt-BR para o resto) e `labels`, que vencem o catálogo. `FileUpload` e
    `ImageCropper` têm textos padrão em PT-BR e props de texto (`title`, `label`) para
    trocar.

## `AudioPlayer`

```tsx
import { AudioPlayer } from 'tempest-react-native-sdk/media';

export function EpisodePlayer() {
  return (
    <AudioPlayer
      src="https://cdn.example.com/podcast/ep-12.mp3"
      locale="pt-BR"
      onEnded={() => console.log('fim do episódio')}
      onError={(error) => console.warn(error)}
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `src` | `string \| number \| null` | — | URL, URI `file://` (uma gravação) ou `require()`. `null` desabilita. |
| `durationMs` | `number` | — | Duração conhecida; vence a do player. |
| `autoPlay` | `boolean` | `false` | Toca assim que carregar. |
| `loop` | `boolean` | `false` | Repete. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `labels` | `Partial<AudioPlayerLabels>` | — | Rótulos que vencem o catálogo (`tempest.audioPlayer.*`): `play`, `pause`, `seek`. |
| `actions` | `ReactNode` | — | Depois dos tempos (baixar, apagar). Texto vira `Text`. |
| `onEnded` | `() => void` | — | Fim (não em loop). |
| `onError` | `(error: unknown) => void` | — | `play` ou `seek` lançou. |
| `disabled` | `boolean` | `false` | Bloqueia os controles. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Aceita também as demais `ViewProps`.

!!! info "Diferença do web"
    `src` não aceita `Blob` (no web um `blob:` em string funciona). `sinkId` não existe:
    o `expo-audio` não escolhe a saída. `onError` só dispara quando `play`/`seek` lança,
    porque o `expo-audio` não tem evento de erro de decodificação.

## `AudioRecorder`

Um botão para gravar, medidor de nível, relógio e revisão antes de entregar a gravação. A
permissão do microfone é pedida no primeiro toque em **Gravar**.

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { type AudioRecording } from 'tempest-react-native-sdk/audio';
import { AudioRecorder } from 'tempest-react-native-sdk/media';
import { Button } from 'tempest-react-native-sdk/ui';

export function VoiceMessageComposer({ onSend }: { onSend: (recording: AudioRecording) => void }) {
  const [recording, setRecording] = useState<AudioRecording | null>(null);

  return (
    <View>
      <AudioRecorder
        maxDurationMs={120_000}
        onRecorded={setRecording}
        onError={(error) => console.warn(error)}
        footer="Máximo de 2 minutos."
      />
      <Button
        label="Enviar áudio"
        disabled={recording === null}
        onPress={() => recording && onSend(recording)}
      />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `onRecorded` | `(recording: AudioRecording) => void` | — | Gravação pronta (`{ uri, mimeType, durationMs }`), ao parar ou em `maxDurationMs`. |
| `maxDurationMs` | `number` | — | Para sozinho depois desse tempo. |
| `audioBitsPerSecond` | `number` | — | Bitrate alvo. |
| `review` | `boolean` | `true` | Mostra um `AudioPlayer` para ouvir antes de enviar. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `labels` | `Partial<AudioRecorderLabels>` | — | Rótulos que vencem o catálogo (`tempest.audioRecorder.*`): `record`, `stop`, `pause`, `resume`, `retake`, `level`, `asking`, `denied`, `idleHint`, `recording`, `paused`. |
| `footer` | `ReactNode` | — | Abaixo dos controles. |
| `onError` | `(error: unknown) => void` | — | Falha ao preparar, gravar ou parar. |
| `disabled` | `boolean` | `false` | Bloqueia o botão de gravar. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Diferença do web"
    A gravação é um arquivo (`uri`), não um `Blob`. `deviceId`, `format` e `wavOptions`
    não existem: não há codificador WAV, a saída é sempre AAC/M4A (WebM no web). O
    `mimeType` é deduzido da extensão do arquivo gravado.

!!! tip "Gravar sem esse layout"
    Para uma interface própria, use `useMicrophone` + `useAudioRecorder` de
    [`/audio`](audio.md).

## `VideoPlayer`

```tsx
import { useState } from 'react';

import { VideoPlayer } from 'tempest-react-native-sdk/media';

export function LessonVideo() {
  const [rate, setRate] = useState(1);
  return (
    <VideoPlayer
      src="https://cdn.example.com/lessons/intro.mp4"
      poster="https://cdn.example.com/lessons/intro.jpg"
      rate={rate}
      onRateChange={setRate}
      rates={[1, 1.5, 2]}
      onEnded={() => console.log('aula concluída')}
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `src` | `string \| number \| null` | — | URL, URI local ou `require()`. `null` desabilita. |
| `durationMs` | `number` | — | Duração conhecida. |
| `poster` | `string` | — | Imagem mostrada até o vídeo começar. |
| `aspectRatio` | `number` | `16 / 9` | Proporção do quadro. |
| `rate` | `number` | — | Velocidade; controlada com `onRateChange`. |
| `rates` | `readonly number[]` | `DEFAULT_PLAYBACK_RATES` | Velocidades do botão (`[0.5, 0.75, 1, 1.25, 1.5, 2]`). `[]` esconde. |
| `onRateChange` | `(rate: number) => void` | — | Velocidade escolhida. |
| `shiftPitch` | `boolean` | `false` | Deixa o tom subir com a velocidade. |
| `fullscreen` | `boolean` | `true` | Mostra o botão de tela cheia (player nativo do `VideoView`). |
| `autoPlay` / `loop` | `boolean` | `false` | Tocar ao carregar / repetir. |
| `muted` | `boolean` | `false` | Começa mudo. **Só o valor inicial**. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `labels` | `Partial<VideoPlayerLabels>` | — | Rótulos que vencem o catálogo (`tempest.videoPlayer.*`): `play`, `pause`, `seek`, `mute`, `unmute`, `rate`, `enterFullscreen`. |
| `actions` | `ReactNode` | — | No fim da barra de controles. |
| `onEnded` / `onError` | — | — | Fim e erro reportado pelo player. |
| `disabled` | `boolean` | `false` | Bloqueia os controles. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Diferença do web"
    `tracks` (legendas WebVTT externas) não existe: o `expo-video` só expõe legendas
    embutidas no stream (HLS). Não há slider de volume, só mudo, porque o celular usa as
    teclas físicas. O botão de velocidade alterna entre `rates` a cada toque em vez de abrir
    um `<select>`.

## `FileUpload` e `createUploadFormData`

O componente abre o seletor de documentos do sistema e lista os arquivos escolhidos, cada
um removível. É controlado (`value` + `onChange`). `createUploadFormData` monta o
`FormData` no formato que a plataforma entende:

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { createUploadFormData, FileUpload, type FileUploadFile } from 'tempest-react-native-sdk/media';
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function AttachmentsForm() {
  const toast = useToast();
  const [files, setFiles] = useState<FileUploadFile[]>([]);

  async function send() {
    const body = createUploadFormData(files, 'files', { ticketId: '42' });
    const response = await fetch('https://api.example.com/uploads', { method: 'POST', body });
    if (response.ok) setFiles([]);
  }

  return (
    <View>
      <FileUpload
        label="Anexos"
        value={files}
        onChange={setFiles}
        accept="image/*,application/pdf"
        multiple
        maxSize={5 * 1024 * 1024}
        subtitle="PDF ou imagem, até 5 MB"
        onReject={(rejected) =>
          toast.error(
            rejected
              .map(({ file, reason }) => `${file.name}: ${reason === 'size' ? 'grande demais' : 'tipo não aceito'}`)
              .join('\n'),
          )
        }
        onError={(error) => console.warn(error)}
      />
      <Button label="Enviar" disabled={files.length === 0} onPress={() => void send()} />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `value` | `FileUploadFile[]` | — | Arquivos selecionados (controlado). |
| `onChange` | `(files: FileUploadFile[]) => void` | — | Nova lista ao adicionar ou remover. |
| `label` | `string` | — | Rótulo acima da área. |
| `accept` | `string` | — | Lista no estilo HTML: `"image/*,application/pdf,.csv"`. |
| `multiple` | `boolean` | `false` | Vários arquivos (somam à lista). Sem ele, a escolha substitui. |
| `maxSize` | `number` | — | Tamanho máximo em bytes. |
| `onReject` | `(rejected: FileUploadRejection[]) => void` | — | Recusados por `accept` (`'type'`) ou `maxSize` (`'size'`). |
| `onError` | `(error: unknown) => void` | — | O seletor rejeitou. Adição do native. |
| `disabled` | `boolean` | `false` | Bloqueia. |
| `title` | `string` | `tempest.upload.title` (`"Toque para selecionar arquivos"`) | Título da área. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma do título e dos botões de remover (`tempest.upload.remove`). Adição do native. Veja [i18n](i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `subtitle` | `string` | — | Linha de ajuda. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`FileUploadFile` é `{ uri, name, size?, mimeType?, file? }` (`file` é o `File` do browser,
só no web).

`createUploadFormData(files, fieldName = 'file', fields = {})` anexa os campos de texto e
depois cada arquivo: no Android/iOS como `{ uri, name, type }`, no web como o `File` real.

Cada item é um `UploadFileInput` (`{ uri, name?, mimeType?, file? }`), então além dos
arquivos do `FileUpload` ele aceita direto uma gravação (`AudioRecording`), uma foto
(`CameraPicture`) ou um asset do `expo-image-picker`:

```tsx
import type { AudioRecording } from 'tempest-react-native-sdk/audio';
import type { CameraPicture } from 'tempest-react-native-sdk/camera';
import { createUploadFormData } from 'tempest-react-native-sdk/media';

export async function sendEvidence(recording: AudioRecording, photo: CameraPicture) {
  const body = createUploadFormData([recording, photo], 'files', { ticketId: '42' });
  await fetch('https://api.example.com/uploads', { method: 'POST', body });
}
```

Sem `name`, o nome sai do último trecho da `uri` (`rec-123.m4a`, `ABC.jpg`), com a
extensão do tipo quando a `uri` não tem uma (`content://…/42` + `image/png` → `42.png`);
`blob:` e `data:` viram `upload-<n>.<ext>`. Sem `mimeType`, o tipo vem da extensão
(`.jpg` → `image/jpeg`, `.m4a` → `audio/mp4`, …) e, sem extensão conhecida,
`application/octet-stream`.

!!! warning "`accept` é conferido depois da escolha"
    O seletor nativo só entende tipos MIME, e a opção "procurar" do Android/iOS deixa
    passar qualquer arquivo. Por isso cada arquivo é conferido de novo contra `accept`.
    Um token de extensão (`.pdf`) abre o seletor para **todos** os tipos. E se a
    plataforma não informar `size`, `maxSize` não é aplicado a esse arquivo: valide o
    tamanho também no servidor.

!!! info "Diferença do web"
    Não há arrastar e soltar: a área abre o seletor ao toque. `capture` não existe; para a
    câmera use `useCamera` (veja [Câmera](camera.md)).

## `ImageCropper`

O quadro fica parado e a imagem se move e dá zoom por trás dele, sempre cobrindo o quadro.
`crop()` (pela `ref`) grava um arquivo com os pixels originais:

```tsx
import { useRef } from 'react';
import { View } from 'react-native';

import { ImageCropper, type ImageCropperHandle } from 'tempest-react-native-sdk/media';
import { Button } from 'tempest-react-native-sdk/ui';

export function AvatarCropper({ photoUri, onDone }: { photoUri: string; onDone: (uri: string) => void }) {
  const cropper = useRef<ImageCropperHandle>(null);

  async function save() {
    const result = await cropper.current?.crop();
    if (result) onDone(result.uri);
  }

  return (
    <View>
      <ImageCropper
        ref={cropper}
        src={photoUri}
        shape="circle"
        maxSize={512}
        outputType="image/jpeg"
        outputQuality={0.85}
      />
      <Button label="Salvar foto" onPress={() => void save()} />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `src` | `string` | — | URI local ou remota da imagem. |
| `aspect` | `number` | `1` | Proporção `largura / altura` do recorte. |
| `maxZoom` | `number` | `4` | Zoom máximo sobre a escala que cobre o quadro. |
| `maxSize` | `number` | — | Limite do maior lado exportado, em px. |
| `outputType` | `string` | `"image/png"` | `image/png`, `image/jpeg` ou `image/webp`. |
| `outputQuality` | `number` | `0.92` | Qualidade de tipos com perda, `0`–`1`. |
| `shape` | `'rect' \| 'circle'` | `'rect'` | Formato da máscara (o arquivo é sempre retangular). |
| `onCropChange` | `(state: { zoom, offset }) => void` | — | A cada mudança. |
| `label` | `string` | `tempest.imageCropper.label` (`"Área de recorte"`) | Nome acessível da área. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos (`tempest.imageCropper.*`: zoom −/+, centralizar). Adição do native. Veja [i18n](i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `ref` | `Ref<ImageCropperHandle>` | — | `crop()` e `reset()`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`crop()` resolve `{ uri, width, height }`, ou `null` se a imagem ainda não carregou ou a
exportação falhou. `reset()` volta ao centro em 100%.

!!! note "Gestos e acessibilidade"
    O arrasto é um gesto do `react-native-gesture-handler`, então o app precisa estar
    dentro de `GestureHandlerRootView`; o `TempestProvider` já faz isso. O zoom é pelos
    botões − / + e pelas ações de incremento/decremento do leitor de tela (não há pinça).

## `ShareButton` e `ShareActions`

`ShareButton` é um botão só, que escolhe o caminho pela capacidade da plataforma: a folha
do sistema (Android, iOS, browsers com `navigator.share`) ou um link `wa.me`.
`ShareActions` mostra vários botões: WhatsApp, folha do sistema e copiar link.

```tsx
import { ShareActions, ShareButton } from 'tempest-react-native-sdk/media';

export function RideShare() {
  return (
    <>
      <ShareButton
        iconOnly
        title="Carona Picos → Teresina"
        text="Sexta, 07:05"
        url="https://app.example.com/rides/42"
        onShare={(outcome) => console.log(outcome)}
      />
      <ShareActions
        title="Carona"
        text="Sexta, 07:05"
        url="https://app.example.com/rides/42"
        actions={['whatsapp', 'copy']}
        labels={{ copy: 'Copiar convite' }}
        onCopy={(copied) => console.log('copiado?', copied)}
      />
    </>
  );
}
```

`ShareButton`:

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `url` | `string` | — | Link compartilhado. |
| `title` | `string` | — | Título da folha (Android) / assunto (iOS). |
| `text` | `string` | — | Mensagem; `url` é anexado se o texto não o contém. |
| `labels` | `Partial<{ native, whatsapp }>` | "Compartilhar" / "Compartilhar no WhatsApp" (`tempest.share.*`) | Textos. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `variant` | `ButtonVariant` | `'secondary'` | Variante do `Button` (as oito, de `primary` a `link`). |
| `size` | `ButtonSize` | `'md'` | Tamanho do `Button` (`xs` a `xl`). |
| `iconOnly` | `boolean` | `false` | Só o ícone, no quadrado do `Button` `iconOnly` (alvo de toque de no mínimo 44×44); o rótulo vira nome acessível. |
| `fullWidth` | `boolean` | `false` | Ocupa a largura toda. |
| `onShare` | `(outcome: ShareOutcome) => void` | — | Resultado da folha (nunca no caminho `wa.me`). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo. |

`ShareActions`:

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `url` | `string` | — | O que "copiar" copia e o fim do texto do WhatsApp. |
| `title` / `text` | `string` | — | Como no `ShareButton`. |
| `actions` | `readonly ('whatsapp' \| 'native' \| 'copy')[]` | `['whatsapp', 'native', 'copy']` | Quais botões, em ordem. `native` some onde não há folha. |
| `labels` | `Partial<ShareActionsLabels>` | `tempest.share.*` | `whatsapp`, `native`, `copy`, `copied`, `manual`, `field`. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `variant` / `size` | — | `'secondary'` / `'md'` | Como no `ShareButton`. |
| `aria-label` | `string` | rótulo `native` | Nome acessível do grupo. |
| `onShare` | `(outcome: ShareOutcome) => void` | — | Resultado da folha do sistema. |
| `onCopy` | `(copied: boolean) => void` | — | Depois de "copiar". |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do grupo. |

O sucesso da cópia é anunciado numa região viva. Se a área de transferência recusar (só
alguns browsers), aparece um campo com o link para copiar segurando.

!!! info "Diferença do web"
    `imageUrl` e `imageFileName` não existem: o `Share` do React Native só leva texto, e
    anexar imagem remota exigiria um módulo de arquivos. O WhatsApp monta o cartão de
    prévia pelas tags Open Graph do link. O `variant` padrão é `'secondary'`, onde o web
    usa `'outline'`.

!!! warning "No Android, `'shared'` quer dizer: a folha abriu"
    O Android não informa se o usuário desistiu, então `onShare` recebe `'shared'` mesmo
    assim. Detalhes em [`/share`](share.md).

## `AudioRecorder` com pré-pedido

`<AudioRecorder permissionPrompt />` (com um `ModalsProvider`) mostra o modal estilizado
do SDK no primeiro toque em Gravar, antes do diálogo do sistema. "Agora não" não chama o
sistema e o gravador volta ao estado inicial; um objeto aceita as opções do prompt. Sem a
prop, nada muda. Detalhes em [Pedir permissão com contexto](../tutorial/permission-prompt.md).

## Recapitulando

- Instale só a peer de cada componente que usar; o módulo é carregado na renderização.
- `AudioPlayer` / `AudioRecorder` / `VideoPlayer` trabalham com URI de arquivo, não `Blob`,
  e têm `locale`.
- `FileUpload` é controlado e revalida `accept`; envie com `createUploadFormData`.
- `ImageCropper` exporta pela `ref` com `crop()`.
- `ShareButton` escolhe sozinho entre folha do sistema e WhatsApp; `ShareActions` dá os
  três botões.
