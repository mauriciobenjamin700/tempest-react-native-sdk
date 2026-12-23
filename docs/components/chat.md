# Conversa: `Chat` e `AIChat`

Dois componentes de conversa, com propósitos diferentes:

- **`Chat`** — thread entre pessoas: suporte, chat interno, comentários de um pedido.
  Agrupa por autor e por dia, mostra ticks de entrega, reações, citações e quem está
  digitando.
- **`AIChat`** — conversa com um modelo: turnos por papel (`user`, `assistant`,
  `system`), bloco de raciocínio, pontinhos de streaming, ações por turno e um composer
  que vira "Parar" enquanto a resposta chega.

Não são variantes um do outro — por isso cada um tem seu próprio tipo de mensagem
(`ChatMessage` × `AIChatMessage`). Os dois são **apresentacionais e controlados**: recebem
a lista de mensagens e emitem intenção (`onSend`, `onRetry`, `onReact`…). O transporte
(HTTP, WebSocket, SSE) fica no app.

```tsx
import { AIChat, Chat } from 'tempest-react-native-sdk/ui';
```

O subpath `/ui` não pede peer opcional: as dependências que a conversa usa
(`expo-image` para fotos e `expo-clipboard` para o "Copiar" do `AIChat`) já são peers
obrigatórias da raiz do pacote. O hook `useAIChatStream`, que alimenta o `AIChat`, vem de
`tempest-react-native-sdk/hooks`.

!!! info "Diferença do web"
    A API é a mesma do `tempest-react-sdk` (mesmos nomes de props e mesmos tipos de
    mensagem), com quatro diferenças de plataforma:

    - A thread é um `ScrollView` (não virtualizado). Para milhares de mensagens, pagine
      no app e mande só a janela visível.
    - O menu de contexto (clique direito no web) vira **toque longo** na bolha ou o botão
      `⋮`, que abrem uma lista de ações num `Modal` transparente.
    - `Enter` envia e `Shift+Enter` quebra linha **só no web**. No Android e no iOS a tecla
      de retorno insere uma nova linha e quem envia é o botão.
    - Assistente responde em **texto puro**; para Markdown, use `renderContent` (veja
      [Markdown nas respostas](#markdown-nas-respostas)).

## `Chat`

> **Quando usar**: uma thread de mensagens entre pessoas — suporte, chat interno,
> comentários de um documento, histórico de atendimento.

O exemplo abaixo faz *insert otimista*: a mensagem aparece como `"sending"` antes do
servidor confirmar e vira `"sent"` ou `"failed"` depois.

```tsx
import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import {
  Avatar,
  Chat,
  DEFAULT_GROUP_WINDOW_MS,
  type ChatMessage,
} from 'tempest-react-native-sdk/ui';

async function postMessage(id: string, text: string): Promise<void> {
  await fetch('https://api.example.com/messages', {
    method: 'POST',
    body: JSON.stringify({ id, text }),
  });
}

export function SupportScreen({ me }: { me: { id: string } }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const send = async (text: string): Promise<void> => {
    const id = `${Date.now()}`;
    setMessages((current) => [
      ...current,
      { id, body: text, authorId: me.id, sentAt: Date.now(), status: 'sending' },
    ]);
    try {
      await postMessage(id, text);
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, status: 'sent' } : m)));
    } catch {
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, status: 'failed' } : m)));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Chat
        style={{ flex: 1 }}
        messages={messages}
        currentUserId={me.id}
        onSend={send}
        onRetry={(message) => {
          setMessages((current) => current.filter((m) => m.id !== message.id));
          if (typeof message.body === 'string') void send(message.body);
        }}
        renderAvatar={(message) => <Avatar name={message.authorName ?? message.authorId} size="sm" />}
        groupWindowMs={DEFAULT_GROUP_WINDOW_MS}
      />
    </KeyboardAvoidingView>
  );
}
```

!!! warning "Envolva a tela em `KeyboardAvoidingView`"
    O `Chat` não sobe sozinho quando o teclado abre. Sem `KeyboardAvoidingView` (com
    `behavior="padding"` no iOS), o composer fica escondido atrás do teclado.

!!! tip "O campo só limpa quando `onSend` resolve"
    Se `onSend` rejeitar, o rascunho fica no campo e o erro vai para `onSendError` — o
    componente nunca relança. No exemplo, `send` captura o erro e marca a mensagem como
    `"failed"`, o que liga o botão "Tentar de novo" (`onRetry`).

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `messages` | `readonly ChatMessage[]` | — | A thread, **mais antiga primeiro**. Nunca reordenada. |
| `currentUserId` | `string` | — | Autor tratado como "você": lado, cor e ticks de entrega. |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Renderiza o composer quando passado. Recebe o texto já sem espaços nas pontas. |
| `onSendError` | `(error: unknown) => void` | — | Chamado quando `onSend` rejeita. O rascunho continua no campo. |
| `onRetry` | `(message: ChatMessage) => void` | — | Liga o "Tentar de novo" em mensagens com `status: 'failed'`. |
| `typing` | `readonly string[]` | `[]` | Nomes de quem está digitando. Um, dois ou a contagem viram uma frase pronta. |
| `renderAvatar` | `(message: ChatMessage) => ReactNode` | — | Avatar da **primeira** mensagem de cada bloco do mesmo autor. |
| `header` | `ReactNode` | — | Barra acima da thread. Uma string vira `Text`. |
| `emptyState` | `ReactNode` | `EmptyState` com "Nenhuma mensagem ainda" | Conteúdo da thread vazia. Uma string vira `Text`. |
| `groupWindowMs` | `number` | `300000` (`DEFAULT_GROUP_WINDOW_MS`) | Intervalo máximo entre duas mensagens do mesmo autor para continuarem no mesmo bloco. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Rótulos ("Hoje", "Você", "Enviando"…). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `now` | `number` | `Date.now()` | Instante de referência para "Hoje"/"Ontem". Útil em teste. |
| `placeholder` | `string` | do locale | Placeholder do composer. |
| `composerActions` | `ReactNode` | — | Conteúdo antes do botão de enviar (anexar, emoji). |
| `composerDisabled` | `boolean` | `false` | Desliga campo e botão: sem permissão, thread arquivada, offline. |
| `onReact` | `(message: ChatMessage, emoji: string) => void` | — | Torna os chips de reação pressionáveis. Sem ele, os chips são só leitura. |
| `messageActions` | `(message: ChatMessage) => ChatMessageAction[]` | — | Ações por mensagem, abertas por toque longo ou pelo botão `⋮`. |
| `onQuoteClick` | `(message: ChatMessage) => void` | — | Toque no trecho citado — role até a mensagem original. |

O `Chat` também aceita as props de `View` (`style`, `testID`…), exceto `children`.

### Como os blocos se formam

Mensagens seguidas do mesmo autor viram um bloco (um *run*) com um único nome e um único
avatar. O bloco quebra quando muda o autor, muda o dia local ou passa mais tempo que
`groupWindowMs` entre uma mensagem e a seguinte. Entre dias aparece um cabeçalho
("Hoje", "Ontem" ou a data).

A thread segue mensagens novas **só enquanto o leitor está no fim** (folga de 48 px): quem
rolou para cima para ler o histórico não é puxado de volta.

### Mensageiro: o que uma bolha carrega além de texto

Uma `ChatMessage` pode ter anexos, citação, reações, recibo por destinatário, edição e
exclusão. Tudo isso é dado — o componente só desenha.

```tsx
import { useState } from 'react';
import { Chat, type ChatMessage, type ChatMessageAction } from 'tempest-react-native-sdk/ui';

const now = Date.now();

const THREAD: ChatMessage[] = [
  {
    id: 'm1',
    authorId: 'ana',
    authorName: 'Ana',
    sentAt: now - 60_000,
    body: 'Segue o contrato e a foto do local.',
    attachments: [
      { kind: 'file', url: 'https://example.com/contrato.pdf', name: 'contrato.pdf', sizeBytes: 240_000 },
      { kind: 'image', url: 'https://example.com/local.jpg', alt: 'Fachada do local' },
    ],
    reactions: [{ emoji: '👍', count: 2, reacted: true, names: ['Você', 'Bruno'] }],
  },
  {
    id: 'm2',
    authorId: 'me',
    sentAt: now - 30_000,
    body: 'Recebido, vou revisar hoje.',
    quote: { messageId: 'm1', senderName: 'Ana', excerpt: 'Segue o contrato…' },
    receipt: { deliveredTo: 3, readBy: 1, totalRecipients: 3 },
    edited: true,
  },
  { id: 'm3', authorId: 'bruno', authorName: 'Bruno', sentAt: now, deleted: true },
];

export function GroupThread() {
  const [messages, setMessages] = useState<ChatMessage[]>(THREAD);

  const toggleReaction = (message: ChatMessage, emoji: string): void => {
    setMessages((current) =>
      current.map((m) => {
        if (m.id !== message.id) return m;
        const reactions = (m.reactions ?? []).map((r) =>
          r.emoji === emoji
            ? { ...r, reacted: !r.reacted, count: r.count + (r.reacted ? -1 : 1) }
            : r
        );
        return { ...m, reactions: reactions.filter((r) => r.count > 0) };
      })
    );
  };

  const actions = (message: ChatMessage): ChatMessageAction[] => [
    { label: 'Responder', onSelect: () => console.log('reply', message.id) },
    { label: 'Copiar', onSelect: () => console.log('copy', message.id) },
    { separator: true },
    {
      label: 'Apagar',
      danger: true,
      disabled: message.authorId !== 'me',
      onSelect: () =>
        setMessages((current) =>
          current.map((m) => (m.id === message.id ? { ...m, deleted: true } : m))
        ),
    },
  ];

  return (
    <Chat
      style={{ flex: 1 }}
      messages={messages}
      currentUserId="me"
      typing={['Ana']}
      header="Equipe de obras"
      onReact={toggleReaction}
      messageActions={actions}
      onQuoteClick={(message) => console.log('scroll to', message.quote?.messageId)}
    />
  );
}
```

O que cada campo faz na bolha:

- **`attachments`** — `kind: 'image'` aparece inline com `Image` (expo-image), usando
  `thumbnailUrl` quando houver. Os demais tipos (`video`, `audio`, `voice`, `file`) viram
  uma linha com nome, duração e tamanho que abre a URL com `Linking`.
- **`quote`** — um trecho da mensagem respondida acima do corpo. Com `revoked: true`, o
  trecho some e aparece "Mensagem apagada": uma mensagem excluída não vaza pelas respostas
  a ela.
- **`reactions`** — chips `👍 2`. `reacted: true` marca o chip como selecionado; `names`
  vira a dica de acessibilidade.
- **`receipt`** — contagem por destinatário, para grupos. Tem prioridade sobre `status`
  nos ticks (veja [Recibos de entrega](#recibos-de-entrega)).
- **`deleted`** — a bolha vira uma "lápide" ("Esta mensagem foi apagada"), sem anexos,
  citação nem ações.
- **`edited`** — mostra "editada" ao lado do horário.

!!! warning "Só URLs seguras abrem"
    A linha de arquivo só abre `http(s):`, `file:`, `content:`, `blob:` ou caminhos
    relativos. Qualquer outro esquema (por exemplo `javascript:`) aparece sem ação.

!!! info "Diferença do web"
    No web, áudio e vídeo tocam dentro da bolha (`AudioPlayer`, `VideoPlayer`) e a foto
    abre num `Lightbox`. No nativo, só a imagem é inline; os outros anexos abrem a URL no
    app do sistema. O `ChatMessageAction` é um alias do `ContextMenuItem` do `/ui`, o mesmo
    formato do web.

!!! tip "Acessibilidade"
    A thread tem `role="log"` e anuncia mensagens novas de forma educada. Os ticks têm a
    frase completa como rótulo ("Lida por 1 de 3"), os chips de reação dizem
    "👍, 2 pessoas" e a bolha com ações avisa o toque longo como dica.

### Tipos de mensagem

`ChatMessage`:

| Campo | Tipo | O que é |
| --- | --- | --- |
| `id` | `string` | Identidade estável. Vira a `key` do React e é o que `onRetry` recebe. |
| `authorId` | `string` | Quem escreveu. Comparado com `currentUserId` para decidir o lado. |
| `authorName` | `string` | Nome exibido no bloco. Sem ele, aparece `authorId`. |
| `sentAt` | `number` | Epoch em milissegundos. |
| `body` | `ReactNode` | Conteúdo. Uma string vira `Text` do tema; um elemento é renderizado como está. |
| `status` | `'sending' \| 'sent' \| 'read' \| 'failed'` | Estado de entrega de uma mensagem sua. |
| `receipt` | `ChatReceipt` | `{ deliveredTo, readBy, totalRecipients }` — entrega por destinatário. |
| `attachments` | `readonly ChatAttachment[]` | Fotos, vídeos, áudios, mensagens de voz e arquivos. |
| `quote` | `ChatQuote` | A mensagem a que esta responde. |
| `reactions` | `readonly ChatReaction[]` | `{ emoji, count, reacted?, names? }`. |
| `deleted` | `boolean` | Renderiza como mensagem apagada. |
| `edited` | `boolean` | Mostra "editada". |
| `data` | `Record<string, unknown>` | Qualquer coisa do app que você queira carregar até seus renderers. |

`ChatAttachment`:

| Campo | Tipo | O que é |
| --- | --- | --- |
| `kind` | `'image' \| 'video' \| 'audio' \| 'voice' \| 'file'` (`ChatAttachmentKind`) | Decide como renderiza. |
| `url` | `string` | Onde estão os bytes. Um `file://` local serve para mensagem ainda enviando. |
| `name` | `string` | Nome do arquivo (para anexos que não são imagem). |
| `mimeType` | `string` | Tipo MIME, quando o app sabe. |
| `sizeBytes` | `number` | Tamanho, exibido como `B`, `KB` ou `MB`. |
| `durationMs` | `number` | Duração de áudio, voz e vídeo, exibida como `m:ss`. |
| `thumbnailUrl` | `string` | Pôster do vídeo ou cópia menor da imagem. |
| `waveform` | `readonly number[]` | Picos normalizados (`0`–`1`) de uma mensagem de voz. Aceito por paridade; o nativo ainda não desenha a onda. |
| `alt` | `string` | Texto alternativo da imagem. |

`ChatQuote`: `{ messageId, senderName?, excerpt?, kind?, revoked? }`. O `excerpt` nunca é
cortado para você — mande um trecho curto. `kind` (`'text'` ou um `ChatAttachmentKind`)
dá o rótulo quando não há `excerpt` ("Foto", "Mensagem de voz"…). Sem `senderName`, a
citação mostra (e anuncia ao leitor de tela) o neutro "Em resposta a uma mensagem" /
"Replying to a message" no lugar do autor — o `messageId` é só para `onQuoteClick` achar a
original e nunca aparece na tela.

`ChatMessageAction` (alias de `ContextMenuItem`): `{ label, onSelect?, disabled?, danger? }` ou `{ separator: true }`.

`ChatLocale`: `'pt-BR' | 'en'` (obsoleto: as props `locale` aceitam qualquer `TempestLocale`).

Os tipos `ChatSection`, `ChatDay` e `ChatRun` descrevem o que a thread desenha depois de
agrupar (cabeçalho de dia e bloco por autor). Você só precisa deles se for montar uma
thread própria com `ChatBubble`.

## `ChatBubble`

Uma bolha só, com tudo que o `Chat` desenha nela: citação, corpo ou lápide, anexos,
"editada", horário e ticks, reações, "Tentar de novo" e o menu de ações. Útil para mostrar
uma mensagem fora da thread — uma mensagem fixada, uma prévia de notificação.

```tsx
import { ChatBubble, type ChatMessage } from 'tempest-react-native-sdk/ui';

export function PinnedMessage({ message }: { message: ChatMessage }) {
  return <ChatBubble message={message} own={false} locale="en" />;
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `message` | `ChatMessage` | — | A mensagem. |
| `own` | `boolean` | — | Se é do usuário atual: lado, cor e ticks. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `onRetry` | `(message: ChatMessage) => void` | — | "Tentar de novo" em mensagem `'failed'`. |
| `onReact` | `(message: ChatMessage, emoji: string) => void` | — | Torna as reações pressionáveis. |
| `messageActions` | `(message: ChatMessage) => ChatMessageAction[]` | — | Ações por toque longo ou `⋮`. Ignorado em mensagem apagada. |
| `onQuoteClick` | `(message: ChatMessage) => void` | — | Toque no trecho citado. |

!!! info "Idioma"
    `Chat`, `ChatBubble`, `ChatComposer` e os componentes do `AIChat` seguem o
    `I18nProvider` (chaves `tempest.chat.*` e `tempest.aiChat.*`, veja
    [i18n](../modules/i18n.md)); `locale` fixa o idioma e ignora o catálogo. Datas e horas
    saem no idioma resolvido.

## `ChatComposer`

A caixa de escrever, sozinha: um campo multilinha que cresce até `maxRows` linhas e um
botão de enviar. É **não controlado** de propósito (o rascunho muda a cada tecla); leia
pelo `onChangeText` ou dirija pelo `ref`.

```tsx
import { useRef } from 'react';
import { View } from 'react-native';
import { Button, ChatComposer, type ChatComposerHandle } from 'tempest-react-native-sdk/ui';

export function CommentBox({ onSubmit }: { onSubmit: (text: string) => Promise<void> }) {
  const composer = useRef<ChatComposerHandle>(null);

  return (
    <View>
      <Button
        label="Usar modelo"
        variant="secondary"
        onPress={() => composer.current?.setValue('Obrigado pelo contato! ')}
      />
      <ChatComposer
        ref={composer}
        onSend={onSubmit}
        maxRows={4}
        sendLabel="Comentar"
        placeholder="Escreva um comentário"
        onError={() => console.warn('falhou; o rascunho continua no campo')}
      />
    </View>
  );
}
```

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Recebe o texto sem espaços nas pontas. O campo só limpa se não rejeitar. |
| `onError` | `(error: unknown) => void` | — | Chamado quando `onSend` rejeita. O rascunho fica. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Placeholder e rótulo do botão. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `actions` | `ReactNode` | — | Antes do botão de enviar: anexar, emoji. |
| `maxRows` | `number` | `6` | Altura máxima do campo, em linhas. |
| `sendLabel` | `string` | do locale ("Enviar") | Rótulo do botão. |
| `disabled` | `boolean` | `false` | Desliga campo e botão. |
| `ref` | `Ref<ChatComposerHandle>` | — | Handle imperativo. |

Aceita também as props de `TextInput`, exceto `value`, `defaultValue` e `multiline`.

`ChatComposerHandle`:

| Método | O que faz |
| --- | --- |
| `focus()` | Foca o campo. |
| `setValue(text)` | Troca o rascunho e foca (ex.: depois de um retry, ou para inserir um modelo). |
| `getValue()` | Lê o rascunho atual. Não existe no `ChatComposerHandle` do web. |

!!! tip "O botão fica desligado enquanto envia"
    Durante o `await onSend(...)` o botão fica desabilitado, então um toque duplo não
    envia a mensagem duas vezes. Campo vazio (só espaços) também não envia.

## Recibos de entrega

Os ticks de uma mensagem sua saem de `resolveReceiptState`, que também está exportada para
você usar fora do `Chat` (numa lista de conversas, por exemplo):

```tsx
import {
  receiptLabel,
  resolveReceiptState,
  ThemedText,
  type ChatMessage,
} from 'tempest-react-native-sdk/ui';

export function DeliveryLine({ message }: { message: ChatMessage }) {
  const state = resolveReceiptState(message);
  const sentence = message.receipt
    ? receiptLabel(message.receipt, {
        deliveredAll: 'Entregue a todos',
        deliveredSome: (delivered, total) => `Entregue a ${delivered} de ${total}`,
        readAll: 'Lida por todos',
        readSome: (read, total) => `Lida por ${read} de ${total}`,
      })
    : null;
  return <ThemedText type="small">{sentence ?? state ?? ''}</ThemedText>;
}
```

- **`resolveReceiptState(message)`** retorna `'sending' | 'sent' | 'delivered' | 'read' |
  'failed'` (`ChatReceiptState`) ou `null` quando não há o que mostrar. `failed` e
  `sending` vêm sempre de `status`. Com `receipt`, a contagem vence: `read` só quando
  **todos** leram, `delivered` só quando todos receberam; senão vale `status` (ou `'sent'`).
- **`receiptLabel(receipt, strings)`** devolve a frase do recibo. As frases parciais são
  funções das contagens, então você controla idioma e plural.

| `ChatReceiptState` | Glifo na bolha |
| --- | --- |
| `sending` | `◌` |
| `sent` | `✓` |
| `delivered` | `✓✓` |
| `read` | `✓✓` (na cor de lido) |
| `failed` | `!` |

## `AIChat`

> **Quando usar**: conversa com um modelo de linguagem — assistente, copiloto, busca
> conversacional.

### Com `useAIChatStream`

O jeito mais curto: o hook `useAIChatStream` (de `/hooks`) guarda o transcript, cria o turno
do usuário e o turno vazio do assistente, acrescenta os pedaços do stream e trata parar,
regenerar, tentar de novo e editar. Cada callback que ele devolve casa com uma prop do
`AIChat`.

```tsx
import { useState } from 'react';
import { useAIChatStream, type AIChatStreamRequest } from 'tempest-react-native-sdk/hooks';
import { AIChat, type AIChatVote } from 'tempest-react-native-sdk/ui';

async function* askModel({ prompt, messages, signal }: AIChatStreamRequest) {
  const response = await fetch('https://api.example.com/chat', {
    method: 'POST',
    body: JSON.stringify({ prompt, history: messages.length }),
    signal,
  });
  const text = await response.text();
  for (const word of text.split(' ')) {
    if (signal.aborted) return;
    yield `${word} `;
  }
}

export function AssistantScreen() {
  const chat = useAIChatStream({ stream: askModel, model: 'demo-model' });
  const [votes, setVotes] = useState<Record<string, AIChatVote>>({});

  return (
    <AIChat
      style={{ flex: 1 }}
      messages={chat.messages}
      onSend={chat.onSend}
      onStop={chat.onStop}
      onRegenerate={chat.onRegenerate}
      onRetry={chat.onRetry}
      onEditSubmit={chat.onEditSubmit}
      votes={votes}
      onFeedback={(message, vote) => setVotes((v) => ({ ...v, [message.id]: vote }))}
      suggestions={['Resuma o último relatório', 'Quais pedidos atrasaram?']}
      composerFooter="As respostas podem conter erros."
    />
  );
}
```

A fonte (`stream`) pode **retornar um `AsyncIterable`** (um gerador `async function*`,
um leitor de SSE) ou **empurrar pedaços** por `request.emit` e resolver no fim. Cada
pedaço é uma string (texto da resposta) ou `{ content?, reasoning? }`. Repasse
`request.signal` ao `fetch`/SDK do modelo: `onStop` aborta o pedido e mantém o que já
chegou.

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `stream` | `AIChatStreamSource` | Recebe `{ prompt, messages, signal, emit }`; devolve um `AsyncIterable` de pedaços ou empurra por `emit`. |
| `initialMessages` | `readonly AIChatMessage[]` | Transcrição inicial. |
| `model` | `string` | Nome gravado nos turnos do assistente. |
| `onError` | `(error: unknown) => void` | Todo erro do stream (abort não conta). |

Retorna `messages`, `generating`, `setMessages` e os callbacks que casam com as props do
`AIChat` (`onSend`, `onStop`, `onRegenerate`, `onRetry`, `onEditSubmit`). O turno em voo
é abortado no unmount.

!!! info "Diferença do web"
    `useAIChatStream` não existe no `tempest-react-sdk`, onde o app cuida do transporte.
    Ele existe no nativo porque o React Native não tem `EventSource` e todo app acabava
    reescrevendo essa máquina de estados.

### Streaming, do zero

Sem o hook, você controla o transcript. O contrato é simples: acrescente o turno do
usuário, ligue `pending` enquanto nada chegou, crie o turno do assistente com
`streaming: true`, vá atualizando `content` e desligue `streaming` no fim.

```tsx
import { useState } from 'react';
import { AIChat, type AIChatMessage } from 'tempest-react-native-sdk/ui';

export function ManualStream() {
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [pending, setPending] = useState(false);

  const send = async (text: string): Promise<void> => {
    const answerId = `a-${Date.now()}`;
    setMessages((m) => [
      ...m,
      { id: `u-${Date.now()}`, role: 'user', content: text, createdAt: Date.now() },
    ]);
    setPending(true);
    const reply = await fetch('https://api.example.com/answer').then((r) => r.text());
    setPending(false);
    setMessages((m) => [...m, { id: answerId, role: 'assistant', content: '', streaming: true }]);
    for (const word of reply.split(' ')) {
      setMessages((m) =>
        m.map((t) => (t.id === answerId ? { ...t, content: `${t.content}${word} ` } : t))
      );
    }
    setMessages((m) => m.map((t) => (t.id === answerId ? { ...t, streaming: false } : t)));
  };

  return <AIChat style={{ flex: 1 }} messages={messages} pending={pending} onSend={send} />;
}
```

O que o `AIChat` faz com esses estados:

- `pending` sem nenhum turno em streaming → linha "Pensando…" com os pontinhos.
- Turno com `streaming: true` e `content` vazio → pontinhos dentro do turno; as ações
  ficam escondidas até terminar.
- Qualquer turno em streaming (ou `pending`) → o botão "Enviar" vira "Parar" (se você
  passou `onStop`) e o composer recusa novos envios.
- Turno com `error` → a mensagem de erro aparece abaixo do que chegou, com
  "Tentar de novo" quando há `onRetry`.

!!! tip "Seguir o stream sem atrapalhar a leitura"
    A conversa acompanha a resposta **só enquanto o leitor está no fim**. Se ele rolar para
    cima, aparece um botão `↓` ("Ir para a última mensagem"). O início e o fim de cada
    geração são anunciados ao leitor de tela com
    `AccessibilityInfo.announceForAccessibility` ("Gerando resposta" / "Resposta
    concluída").

### Raciocínio

Modelos que expõem o raciocínio (extended thinking, R1) podem mandá-lo em `reasoning`. Ele
aparece num bloco recolhível ("Raciocínio") acima da resposta. O bloco abre sozinho
enquanto só o raciocínio chegou (`streaming` com `content` vazio); para começar sempre
aberto, use `defaultReasoningOpen`.

### Ações por turno

Quando um turno termina, aparece uma linha de ações:

| Ação | Onde | Aparece quando |
| --- | --- | --- |
| Copiar | qualquer turno | sempre (usa `expo-clipboard`; mostra "Copiado" por 2 s) |
| Editar | turno do usuário | `onEditSubmit` foi passado |
| Gerar de novo | turno do assistente | é o **último** turno do assistente e `onRegenerate` foi passado |
| 👍 / 👎 | turno do assistente | `onFeedback` foi passado |

O voto fica guardado localmente no turno; para controlá-lo (persistir no servidor), passe
`votes`, um mapa `id → 'up' | 'down'`. Editar abre um editor inline no próprio turno; ao
salvar, `onEditSubmit(message, text)` é chamado e, se rejeitar, o erro vai para
`onSendError`.

### Prompts sugeridos e estado vazio

Com o transcript vazio, `suggestions` mostra botões com prompts prontos — tocar em um
chama `onSend` com aquele texto pelo mesmo caminho do composer, então um `onSend` que
rejeita cai em `onSendError` (nada de rejeição não tratada). Sem sugestões, aparece o `EmptyState` padrão ("Comece a
conversa") ou o seu `emptyState`.

### Markdown nas respostas

O `AIChat` desenha o texto do assistente como texto puro (com as quebras de linha). Para
Markdown, plugue o componente `Markdown` de `/ui` em `renderContent`:

```tsx
import { AIChat, Markdown, type AIChatMessage } from 'tempest-react-native-sdk/ui';

export function MarkdownAnswers({ messages }: { messages: AIChatMessage[] }) {
  return (
    <AIChat
      style={{ flex: 1 }}
      messages={messages}
      renderContent={(message) =>
        message.role === 'assistant' ? <Markdown source={message.content} /> : message.content
      }
    />
  );
}
```

`renderContent` serve para qualquer corpo especial: um card de *tool call*, um gráfico,
uma tabela. Retornar uma string vira `Text`.

!!! info "Diferença do web"
    No web o assistente já renderiza Markdown e `showLineNumbers` numera os blocos de
    código. No nativo, `showLineNumbers` é aceito por paridade e **ignorado**; ligue
    numeração no seu `Markdown` dentro do `renderContent`.

### Props

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `messages` | `readonly AIChatMessage[]` | — | O transcript, mais antigo primeiro. Nunca reordenado. |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Renderiza o composer e liga as sugestões. |
| `onSendError` | `(error: unknown) => void` | — | Rejeição de `onSend` (pelo composer ou por uma sugestão) ou de `onEditSubmit`. O rascunho fica. |
| `onStop` | `() => void` | — | Com geração em curso, troca "Enviar" por "Parar". |
| `onRegenerate` | `(message: AIChatMessage) => void` | — | "Gerar de novo" no último turno do assistente. |
| `onEditSubmit` | `(message: AIChatMessage, text: string) => void \| Promise<void>` | — | Liga "Editar" nos turnos do usuário. |
| `onFeedback` | `(message: AIChatMessage, vote: AIChatVote) => void` | — | Liga 👍/👎 nos turnos do assistente. |
| `onRetry` | `(message: AIChatMessage) => void` | — | "Tentar de novo" em turno com `error`. |
| `pending` | `boolean` | `false` | O pedido saiu e nada chegou ainda ("Pensando…"). |
| `suggestions` | `readonly string[]` | `[]` | Prompts prontos no transcript vazio. |
| `votes` | `Readonly<Record<string, AIChatVote>>` | — | Votos controlados por id de turno. |
| `renderAvatar` | `(message: AIChatMessage) => ReactNode` | — | Avatar no cabeçalho de cada turno. |
| `renderContent` | `(message: AIChatMessage) => ReactNode` | — | Substitui o corpo do turno. Uma string vira `Text`. |
| `header` | `ReactNode` | — | Barra acima da conversa. |
| `emptyState` | `ReactNode` | `EmptyState` padrão | Transcript vazio sem sugestões. |
| `showSystem` | `boolean` | `false` | Mostra turnos `system`. |
| `defaultReasoningOpen` | `boolean` | `false` | Blocos de raciocínio começam abertos. |
| `showLineNumbers` | `boolean` | — | Aceito por paridade; ignorado no nativo. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `placeholder` | `string` | do locale | Placeholder do composer. |
| `composerActions` | `ReactNode` | — | Antes do botão de enviar: anexar, seletor de modelo. |
| `composerFooter` | `ReactNode` | — | Abaixo do campo: contagem de tokens, aviso legal. |
| `composerRef` | `Ref<AIChatComposerHandle>` | — | Handle imperativo do composer interno. |
| `composerDisabled` | `boolean` | `false` | Desliga o composer. |
| `maxRows` | `number` | `8` | Altura máxima do campo, em linhas. |

Aceita também as props de `View`, exceto `children`.

### `AIChatMessage`

| Campo | Tipo | O que é |
| --- | --- | --- |
| `id` | `string` | Identidade estável do turno. |
| `role` | `'user' \| 'assistant' \| 'system'` (`AIChatRole`) | Quem produziu o turno. |
| `content` | `string` | O texto. Renderizado como texto puro, com quebras de linha. |
| `reasoning` | `string` | Raciocínio exposto pelo modelo. |
| `streaming` | `boolean` | Ainda chegando: pontinhos e ações escondidas. |
| `error` | `string` | A geração falhou. |
| `createdAt` | `number` | Epoch ms; mostrado como hora no cabeçalho. |
| `model` | `string` | Nome do modelo, no cabeçalho dos turnos do assistente. |
| `attachments` | `readonly AIChatAttachment[]` | `{ id, name, size?, url?, mimeType? }`. Com `url`, vira miniatura; sem, uma linha com nome e tamanho. |
| `data` | `Record<string, unknown>` | Dados do app. |

`AIChatVote` é `'up' | 'down'`.

## `AIChatComposer` e `AIChatTurn`

As peças do `AIChat`, para quando você monta o layout da conversa por conta própria (um
painel compacto, um assistente dentro de um bottom sheet).

```tsx
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import {
  AIChatComposer,
  AIChatTurn,
  lastAssistantId,
  visibleTurns,
  type AIChatComposerHandle,
  type AIChatMessage,
} from 'tempest-react-native-sdk/ui';

export function CompactAssistant({ messages, generating, onSend, onStop }: {
  messages: AIChatMessage[];
  generating: boolean;
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
}) {
  const composer = useRef<AIChatComposerHandle>(null);
  const newest = lastAssistantId(messages);

  useEffect(() => {
    composer.current?.focus();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {visibleTurns({ messages }).map((message) => (
        <AIChatTurn
          key={message.id}
          message={message}
          canRegenerate={message.id === newest && !message.streaming}
          defaultReasoningOpen
        />
      ))}
      <AIChatComposer
        ref={composer}
        onSend={onSend}
        onStop={onStop}
        generating={generating}
        maxRows={4}
        footer="modelo: demo-model"
      />
    </View>
  );
}
```

`AIChatComposer` — mesmas regras do `ChatComposer` (não controlado, limpa só quando
`onSend` resolve, `ref` com `focus`/`setValue`/`getValue`), mais:

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Recebe o prompt sem espaços nas pontas. |
| `onStop` | `() => void` | — | Aborta a geração; com `generating`, o botão vira "Parar". |
| `generating` | `boolean` | `false` | Há um turno sendo gerado: troca enviar por parar e recusa envio. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `actions` | `ReactNode` | — | Antes do botão. |
| `footer` | `ReactNode` | — | Abaixo do campo. |
| `maxRows` | `number` | `8` | Altura máxima em linhas. |
| `onError` | `(error: unknown) => void` | — | Rejeição de `onSend`. |
| `disabled` | `boolean` | `false` | Desliga campo e botão. |
| `ref` | `Ref<AIChatComposerHandle>` | — | `focus()`, `setValue()`, `getValue()`. |

No web, `Escape` também para a geração; no nativo isso só vale rodando no web.

`AIChatTurn` — um turno: cabeçalho (avatar, papel, modelo, hora), anexos, raciocínio,
corpo, pontinhos, erro e ações.

| Prop | Tipo | Default | O que faz |
| --- | --- | --- | --- |
| `message` | `AIChatMessage` | — | O turno. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Rótulos. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `canRegenerate` | `boolean` | `false` | Mostra "Gerar de novo" (use só no último turno do assistente). |
| `onRegenerate` | `(message: AIChatMessage) => void` | — | Ação de regenerar. |
| `onFeedback` | `(message: AIChatMessage, vote: AIChatVote) => void` | — | Liga 👍/👎. |
| `onEditSubmit` | `(message: AIChatMessage, text: string) => void \| Promise<void>` | — | Liga "Editar" em turno do usuário. |
| `onEditError` | `(error: unknown) => void` | — | Rejeição de `onEditSubmit`. |
| `onRetry` | `(message: AIChatMessage) => void` | — | "Tentar de novo" quando há `error`. |
| `renderAvatar` | `(message: AIChatMessage) => ReactNode` | — | Avatar no cabeçalho. |
| `renderContent` | `(message: AIChatMessage) => ReactNode` | — | Substitui o corpo. |
| `vote` | `AIChatVote` | — | Voto exibido como selecionado; omita para guardar localmente. |
| `defaultReasoningOpen` | `boolean` | `false` | Raciocínio começa aberto. |
| `showLineNumbers` | `boolean` | — | Aceito por paridade; ignorado. |

## Funções auxiliares do `AIChat`

As regras que o `AIChat` usa internamente estão exportadas, para você montar uma lista de
conversas, um indicador ou um layout próprio com o mesmo comportamento:

```tsx
import { View } from 'react-native';
import {
  aiChatStrings,
  isGenerating,
  roleLabel,
  tailSignature,
  ThemedText,
  turnTime,
  visibleTurns,
  type AIChatMessage,
} from 'tempest-react-native-sdk/ui';

export function TranscriptSummary({ messages }: { messages: AIChatMessage[] }) {
  const strings = aiChatStrings('pt-BR');
  const turns = visibleTurns({ messages, showSystem: false });
  const last = turns[turns.length - 1];
  const followKey = tailSignature(messages);

  return (
    <View key={followKey}>
      <ThemedText type="small">
        {isGenerating(messages) ? strings.generating : `${turns.length} turnos`}
      </ThemedText>
      {last ? (
        <ThemedText type="small">
          {`${roleLabel(last.role, strings)} · ${last.createdAt ? turnTime(last.createdAt) : ''}`}
        </ThemedText>
      ) : null}
    </View>
  );
}
```

| Função | Retorno | O que faz |
| --- | --- | --- |
| `visibleTurns({ messages, showSystem? })` | `AIChatMessage[]` | Remove turnos `system`, a menos que `showSystem` seja `true`. |
| `isGenerating(messages)` | `boolean` | Algum turno ainda está em `streaming`. |
| `lastAssistantId(messages)` | `string \| null` | Id do turno mais novo do assistente — o único que ganha "Gerar de novo". |
| `tailSignature(messages)` | `string` | Muda sempre que a ponta da conversa cresce, mesmo que o app altere o último turno no lugar. Bom como dependência de efeito para "seguir o stream". |
| `aiChatStrings(locale)` | `AIChatStrings` | Tabela de rótulos (`send`, `stop`, `thinking`, `generating`…) do locale. |
| `roleLabel(role, strings)` | `string` | "Você", "Assistente" ou "Sistema". |
| `turnTime(timestamp, locale?)` | `string` | Hora `HH:MM` no locale (`'pt-BR'` por padrão). |

`DEFAULT_GROUP_WINDOW_MS` (`300000`, 5 minutos) é o default de `groupWindowMs` do `Chat`.

## Recapitulando

- `Chat` é para pessoas; `AIChat` é para um modelo. Tipos de mensagem diferentes, os dois
  controlados: você guarda a lista e reage às intenções.
- Envolva a tela em `KeyboardAvoidingView`. O composer só limpa quando `onSend` resolve;
  erros vão para `onSendError`/`onError`.
- No nativo, ações de mensagem abrem por toque longo ou `⋮`, e `Enter` só envia no web.
- `ChatMessage` carrega anexos, citação, reações, recibo, edição e exclusão;
  `resolveReceiptState` e `receiptLabel` dão os ticks e a frase.
- `useAIChatStream` (de `/hooks`) liga o `AIChat` a qualquer stream; sem ele, use
  `pending`, `streaming` e `error`.
- Markdown nas respostas entra por `renderContent` com o `Markdown` de `/ui`.

Para buscar mensagens do servidor e manter o cache, veja
[Dados com /http e /query](../tutorial/data.md).
