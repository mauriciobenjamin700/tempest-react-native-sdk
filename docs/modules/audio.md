# Áudio e fala

Esta página cobre dois subpaths:

- `tempest-react-native-sdk/audio`: tocar sons, pedir o microfone e gravar, sobre o
  `expo-audio`. 🎙️
- `tempest-react-native-sdk/speech`: ler texto em voz alta (text-to-speech), sobre o
  `expo-speech`. 🗣️

```tsx
import { playAudio, useAudioRecorder, useMicrophone } from 'tempest-react-native-sdk/audio';
import { useTextToSpeech } from 'tempest-react-native-sdk/speech';
```

Se você quer **componentes prontos** (player com barra de progresso, gravador com medidor),
veja [`AudioPlayer` e `AudioRecorder` em `/media`](media.md). Esta página é a camada de
baixo: funções e hooks.

## Instale as peers

```bash
npx expo install expo-audio
npx expo install expo-speech
```

Instale só a do subpath que você usa: `/audio` precisa de `expo-audio`, `/speech` de
`expo-speech`.

Para gravar, declare o texto da permissão de microfone no plugin do `expo-audio` em
`app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": "Permita que $(PRODUCT_NAME) acesse seu microfone ao gravar áudios."
        }
      ]
    ]
  }
}
```

!!! note "Expo Go ou development build"
    `expo-audio` e `expo-speech` são módulos do Expo SDK e rodam no Expo Go que os traz.
    O texto de permissão do `app.json` só entra num *development build* ou build de loja
    (`npx expo run:android|ios` ou `npx eas-cli@latest build --profile development`); no
    Expo Go aparece o texto do próprio Expo Go.

## Tocar sons

### `playAudio` e `stopAudio`

Para um som avulso (bip, alerta), use o player compartilhado:

```tsx
import { playAudio, stopAudio } from 'tempest-react-native-sdk/audio';
import { Button } from 'tempest-react-native-sdk/ui';

export function NotifyButtons() {
  return (
    <>
      <Button
        label="Tocar alerta"
        onPress={() =>
          void playAudio('https://cdn.example.com/sounds/alert.mp3', {
            volume: 0.8,
            stopPrevious: true,
            onEnded: () => console.log('acabou'),
          })
        }
      />
      <Button label="Parar" variant="secondary" onPress={stopAudio} />
    </>
  );
}
```

A fonte (`AudioSource` do `expo-audio`) pode ser uma URL, uma URI local `file://` (uma
gravação, por exemplo) ou um asset `require('./beep.mp3')`. `playAudio` resolve com o
`AudioPlayer` do `expo-audio`, ou `null` se falhou.

`PlayAudioOptions`:

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `volume` | `number` | `1` | De `0` a `1` (valores fora são limitados). |
| `loop` | `boolean` | `false` | Repete o clipe. |
| `autoplay` | `boolean` | `true` | Começa a tocar na hora. |
| `stopPrevious` | `boolean` | `false` | Para e libera o clipe anterior deste player. |
| `onEnded` | `() => void` | — | Fim natural (não chamado em loop). |
| `onError` | `(error: unknown) => void` | — | Erro ao criar ou iniciar. |
| `sinkId` | `string` | — | Aceito por paridade e **ignorado**. |

!!! info "Diferença do web"
    No web `play` devolve um `HTMLAudioElement` e `sinkId` escolhe a saída. No Android e no
    iOS o sistema roteia o áudio (alto-falante, fone, Bluetooth), então `sinkId` não tem
    efeito, e o retorno é o `AudioPlayer` do `expo-audio`.

### `createAudioPlayer`: canais separados

Quando dois sons precisam coexistir (música de fundo e efeitos), crie um player por canal.
Cada player acompanha um clipe "atual":

```tsx
import { createAudioPlayer } from 'tempest-react-native-sdk/audio';

export const music = createAudioPlayer();
export const effects = createAudioPlayer();

export async function startGame(): Promise<void> {
  await music.play('https://cdn.example.com/music/theme.mp3', { loop: true, volume: 0.4 });
  await effects.play('https://cdn.example.com/sounds/start.mp3');
}

export function leaveGame(): void {
  music.dispose();
  effects.dispose();
}
```

| Método | Descrição |
| --- | --- |
| `play(src, options?)` | Toca e resolve com o `AudioPlayer` (ou `null`). |
| `stop()` | Pausa e volta ao início o clipe atual. |
| `current()` | O player atual, ou `null`. |
| `dispose()` | Para e libera **todos** os clipes deste handle. O handle continua usável. Adição do native. |

!!! warning "Libere o que você cria"
    Players criados assim não são coletados pelo `expo-audio`. O SDK libera um clipe quando
    ele termina (sem loop) ou quando `stopPrevious` o substitui; um clipe em **loop** vive
    até `stopPrevious` ou `dispose()`. Chame `dispose()` ao sair da tela. Não toque de novo
    um player devolvido por `play` depois que ele terminou: ele já foi liberado.

### `useAudio`

Em componente, prefira o hook: cada componente ganha o próprio player e tudo é liberado ao
desmontar.

```tsx
import { useAudio } from 'tempest-react-native-sdk/audio';
import { Button } from 'tempest-react-native-sdk/ui';

export function ScanFeedback() {
  const { play } = useAudio();
  return (
    <Button
      label="Simular leitura"
      onPress={() => void play('https://cdn.example.com/sounds/beep.mp3', { stopPrevious: true })}
    />
  );
}
```

Retorna `play(src, options?)`, `stop()` e `unlocked` (`true` depois do primeiro `play` bem
sucedido; no native não há política de autoplay, o campo só espelha o web).

!!! note "Modo silencioso do iOS"
    Com a chave lateral no silencioso, o iOS não toca áudio de app por padrão. O
    `useMicrophone` liga `playsInSilentMode` ao abrir a sessão de gravação; para tocar no
    silencioso sem gravar, configure `setAudioModeAsync({ playsInSilentMode: true })` do
    `expo-audio` no início do app.

## Gravar

A gravação é dividida em dois hooks, como no web: `useMicrophone` cuida da permissão e
`useAudioRecorder` grava.

```tsx
import { View } from 'react-native';

import { formatDuration, useAudioRecorder, useMicrophone } from 'tempest-react-native-sdk/audio';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function VoiceNote() {
  const mic = useMicrophone({
    messages: { 'permission-denied': 'Libere o microfone nas configurações.' },
  });
  const recorder = useAudioRecorder(mic.stream, {
    maxDurationMs: 60_000,
    onRecorded: (recording) => {
      console.log('arquivo', recording.uri, recording.mimeType, recording.durationMs);
      mic.stop();
    },
  });

  if (mic.status !== 'ready') {
    return (
      <View>
        {mic.error ? <ThemedText>{mic.error.message}</ThemedText> : null}
        <Button
          label={mic.status === 'requesting' ? 'Pedindo acesso…' : 'Usar microfone'}
          disabled={mic.status === 'requesting'}
          onPress={mic.start}
        />
      </View>
    );
  }

  const recording = recorder.status === 'recording' || recorder.status === 'paused';

  return (
    <View>
      <ThemedText>
        {formatDuration(recorder.durationMs)} · nível {Math.round(recorder.level * 100)}%
      </ThemedText>
      {recording ? (
        <>
          <Button label="Parar" onPress={() => void recorder.stop()} />
          <Button
            label={recorder.status === 'paused' ? 'Continuar' : 'Pausar'}
            variant="secondary"
            onPress={recorder.status === 'paused' ? recorder.resume : recorder.pause}
          />
          <Button label="Descartar" variant="ghost" onPress={recorder.cancel} />
        </>
      ) : (
        <Button label="Gravar" onPress={recorder.start} />
      )}
    </View>
  );
}
```

### `useMicrophone`

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `autoStart` | `boolean` | `false` | Pede a permissão ao montar. |
| `messages` | `Partial<Record<MediaAccessErrorKind, string>>` | — | Troca a mensagem de cada tipo de erro. |

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `status` | `'idle' \| 'requesting' \| 'ready' \| 'error'` | Ciclo da permissão. |
| `stream` | `MicrophoneStream \| null` | Token de acesso quando `ready`. Passe para `useAudioRecorder`. |
| `error` | `MediaAccessError \| null` | `{ kind, message }`. |
| `start()` | `() => void` | Pede a permissão e liga o modo de gravação. |
| `stop()` | `() => void` | Descarta o token e desliga o modo de gravação. |

!!! warning "Chame `mic.stop()` quando terminar de gravar"
    No iOS, uma sessão de áudio em modo gravação manda **todo o áudio seguinte para o
    alto-falante de ouvido**, bem baixo. `stop()` desliga esse modo
    (`allowsRecording: false`). Desmontar o componente também desliga.

!!! info "Diferença do web"
    `stream` não é um `MediaStream`: o React Native não tem esse objeto, e o gravador abre o
    dispositivo sozinho. O token mantém a chamada `useAudioRecorder(mic.stream, ...)` igual à
    do web. As restrições de captura do web (`deviceId`, `echoCancellation`,
    `noiseSuppression`, `autoGainControl`) não existem: o sistema aplica o próprio
    processamento de voz.

### `useAudioRecorder`

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `maxDurationMs` | `number` | — | Para sozinho depois desse tempo (pausa não conta). |
| `audioBitsPerSecond` | `number` | `128000` | Bitrate alvo (preset `HIGH_QUALITY`). |
| `onRecorded` | `(recording: AudioRecording) => void` | — | Gravação pronta, por `stop()` ou `maxDurationMs`. |
| `onError` | `(error: unknown) => void` | — | Falha do gravador. |
| `tickMs` | `number` | `100` | Frequência de atualização do relógio e do nível. |
| `disableLevelMeter` | `boolean` | `false` | Desliga a medição de nível. |

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `status` | `'idle' \| 'recording' \| 'paused' \| 'stopped'` | Máquina de estados do web. |
| `durationMs` | `number` | Tempo gravado (sem pausas). |
| `level` | `number` | Volume de `0` a `1`; `0` sem medição ou parado. |
| `recording` | `AudioRecording \| null` | `{ uri, mimeType, durationMs }`. |
| `error` | `unknown` | Último erro. |
| `ready` | `boolean` | `false` até receber um token de microfone. |
| `start` / `pause` / `resume` / `cancel` | `() => void` | Controles. |
| `stop` | `() => Promise<AudioRecording \| null>` | Termina e devolve a gravação. |

Se `stream` volta a `null` (você chamou `mic.stop()`) durante uma gravação, ela é
**cancelada**.

!!! info "Diferença do web"
    A gravação é um **arquivo** (`uri`), não um `Blob`: `.m4a` (`audio/mp4`) no Android e
    no iOS, `audio/webm` no web. `mimeType` (opção), `timesliceMs` e `onChunk` não existem,
    porque o `expo-audio` grava um arquivo único e não entrega pedaços. Para enviar, passe a
    gravação direto ao `createUploadFormData([recording])` de [`/media`](media.md): o
    nome sai da `uri`.

### `requestMicrophoneAccess` e `isMediaCaptureSupported`

Fora de componente, use as funções:

```tsx
import { isMediaCaptureSupported, requestMicrophoneAccess } from 'tempest-react-native-sdk/audio';

export async function ensureMicrophone(): Promise<string | null> {
  if (!isMediaCaptureSupported()) return 'Sem microfone neste ambiente.';
  const failure = await requestMicrophoneAccess();
  if (failure === null) return null;
  return failure.kind === 'permission-denied' ? 'Permissão negada.' : failure.message;
}
```

`requestMicrophoneAccess({ enableRecording = true })` resolve `null` quando concedido (e já
liga o modo de gravação, exigido pelo iOS antes de gravar) ou um `MediaAccessError`. Os
`kind` possíveis são `'unsupported'`, `'insecure'`, `'permission-denied'`, `'not-found'`,
`'in-use'` e `'unknown'`; no native, na prática, aparecem `'unsupported'`,
`'permission-denied'` e `'unknown'`.

`isMediaCaptureSupported()` é sempre `true` no Android e no iOS; no web exige
`navigator.mediaDevices` num contexto seguro (HTTPS).

### `formatDuration` e `meteringToLevel`

```tsx
import { formatDuration, meteringToLevel } from 'tempest-react-native-sdk/audio';

export const labels = [formatDuration(7_000), formatDuration(161_000), formatDuration(3_792_000), formatDuration(Number.NaN)];
export const level = meteringToLevel(-20);
```

- `formatDuration(ms)` → `"0:07"`, `"2:41"`, `"1:03:12"`; `"--:--"` para duração
  desconhecida (não finita ou negativa).
- `meteringToLevel(db)` converte a medição do `expo-audio` (dBFS, `-160` a `0`) em
  amplitude linear de `0` a `1` (`-20` dB ≈ `0.1`).

## Ler texto em voz alta (`/speech`)

### `useTextToSpeech`

```tsx
import { View } from 'react-native';

import { useTextToSpeech } from 'tempest-react-native-sdk/speech';
import { Button } from 'tempest-react-native-sdk/ui';

export function ReadAloud({ text }: { text: string }) {
  const tts = useTextToSpeech({ language: 'pt-BR', rate: 1 });

  return (
    <View>
      <Button
        label={tts.speaking ? 'Parar leitura' : 'Ouvir'}
        onPress={() => (tts.speaking ? void tts.stop() : tts.speak(text))}
      />
      {tts.canPause && tts.speaking ? (
        <Button
          label={tts.status === 'paused' ? 'Continuar' : 'Pausar'}
          variant="secondary"
          onPress={() => void (tts.status === 'paused' ? tts.resume() : tts.pause())}
        />
      ) : null}
    </View>
  );
}
```

O argumento são as `SpeakOptions` padrão de toda chamada (cada `speak` pode sobrescrever).
`speak` interrompe o que estiver tocando antes de falar. A fala para ao desmontar.

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `status` | `'idle' \| 'speaking' \| 'paused'` | Estado da fala. |
| `speaking` | `boolean` | `true` falando ou pausado. |
| `canPause` | `boolean` | Se `pause`/`resume` funcionam (não no Android). |
| `error` | `Error \| null` | Último erro do motor. |
| `speak` | `(text, options?) => void` | Fala `text`. |
| `stop` / `pause` / `resume` | `() => Promise<void>` | Controles. |

### Funções

```tsx
import { getSpeechVoices, isSpeaking, speak, stopSpeaking } from 'tempest-react-native-sdk/speech';

export async function announce(message: string): Promise<void> {
  if (await isSpeaking()) await stopSpeaking();
  const [voice] = await getSpeechVoices('pt-BR');
  speak(message, {
    language: 'pt-BR',
    voice: voice?.identifier,
    onDone: () => console.log('falou'),
    onError: (error) => console.warn(error.message),
  });
}
```

| Função | Descrição |
| --- | --- |
| `speak(text, options?)` | Fala `text`, **enfileirado** depois do que já está tocando. |
| `stopSpeaking()` | Interrompe e limpa a fila. |
| `pauseSpeaking()` / `resumeSpeaking()` | Pausa e retoma (iOS e web; no Android resolvem sem efeito). |
| `canPauseSpeech()` | `false` no Android. |
| `isSpeaking()` | `true` falando (também quando pausado). |
| `getSpeechVoices(language?)` | Vozes instaladas, filtradas por prefixo de idioma (`"pt"`, `"pt-BR"`). |

`SpeakOptions`:

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `language` | `string` | BCP 47, ex.: `"pt-BR"`. |
| `voice` | `string` | `identifier` de uma voz de `getSpeechVoices`. |
| `pitch` | `number` | Tom; `1` é normal. |
| `rate` | `number` | Velocidade; `1` é normal. |
| `volume` | `number` | `0` a `1` (web e iOS). |
| `onStart` / `onDone` / `onStopped` | `() => void` | Ciclo de vida. |
| `onError` | `(error: Error) => void` | Erro do motor. |

!!! warning "Limites da plataforma"
    No iOS, nada toca com a chave no silencioso. Texto maior que
    `Speech.maxSpeechInputLength` é cortado nesse limite.

!!! info "Diferença do web"
    O `speech` do `tempest-react-sdk` é **fala para texto** (Whisper no ONNX Runtime). Aqui
    o subpath é **texto para fala**, o que o `expo-speech` oferece em todas as plataformas.
    Não há reconhecimento de voz no SDK native.

## Recapitulando

- `playAudio` para som avulso, `createAudioPlayer` para canais, `useAudio` em componente;
  `dispose()` libera tudo.
- `useMicrophone` + `useAudioRecorder` gravam um arquivo `.m4a`; chame `mic.stop()` no fim.
- `formatDuration` e `meteringToLevel` para a interface.
- `/speech` lê texto em voz alta; `pause`/`resume` não funcionam no Android.
- Componentes prontos em [`/media`](media.md).
