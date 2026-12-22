# Utilitários

Componentes pequenos e focados. Alguns mostram um pedaço de informação formatado
(`Money`, `RelativeTime`, `CodeBlock`, `QRCode`); outros são **lógicos**, controlam
comportamento sem opinar sobre o visual (`For`, `ConditionalWrapper`). Todos vêm de
`tempest-react-native-sdk/ui`:

```tsx
import { CopyButton, For, Money } from 'tempest-react-native-sdk/ui';
```

O `/ui` não pede peer além das obrigatórias: `CopyButton` usa o `expo-clipboard`, `Image`
usa o `expo-image`, `ExternalLink` usa o `expo-web-browser` e o `QRCode` usa o
`react-native-svg`, todos já instalados em [Instalação](../installation.md).

## Exibição

### `CopyButton`

Botão que copia uma string para a área de transferência e mostra o estado "copiado" por
alguns segundos.

```tsx
import { CopyButton, useToast } from 'tempest-react-native-sdk/ui';

export function TokenRow({ token }: { token: string }) {
  const toast = useToast();

  return (
    <>
      <CopyButton value="npx expo install tempest-react-native-sdk" locale="pt-BR" />
      <CopyButton value={token} timeout={3000} onCopied={() => toast.success('Token copiado')}>
        Copiar token
      </CopyButton>
    </>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | Texto escrito na área de transferência. |
| `timeout` | `number` | `2000` | Tempo (ms) do estado "copiado". |
| `children` | `ReactNode` | `'Copy'`/`'Copied'` | Rótulo fixo nos dois estados; sem ele, o texto alterna. |
| `locale` | `'pt-BR' \| 'en'` | `'en'` | Idioma do rótulo padrão (`'pt-BR'` mostra "Copiar"/"Copiado"). |
| `onCopied` | `() => void` | — | Chamado depois de uma escrita bem-sucedida. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do botão. |

Aceita também as `PressableProps` (menos `children` e `style`).

!!! warning "O default é em inglês"
    Por paridade com o web, `locale` começa em `'en'`. Num app em português, passe
    `locale="pt-BR"` ou um `children`.

!!! info "Falha silenciosa"
    Uma escrita que falha (na web, fora de contexto seguro ou sem permissão) é engolida: o
    botão só não entra no estado "copiado". O timer é limpo no desmonte.

### `RelativeTime`

Mostra uma data como tempo relativo ("5 min atrás", "ontem") num `Text`. A data absoluta
vai para o `accessibilityHint`, para o leitor de tela poder lê-la.

```tsx
import { useEffect, useState } from 'react';

import { RelativeTime, Stack } from 'tempest-react-native-sdk/ui';

export function Timestamps({ createdAt }: { createdAt: string }) {
  const [clock, setClock] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Stack>
      <RelativeTime date={createdAt} />
      <RelativeTime date={createdAt} locale="en" />
      <RelativeTime date={createdAt} updateEvery={15_000} />
      <RelativeTime date={createdAt} now={clock} />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `date` | `Date \| string \| number` | — | O instante. |
| `locale` | `'pt' \| 'en'` | `'pt'` | Idioma. |
| `now` | `Date \| number` | o render | O relógio do app (um para a lista inteira). Vence `updateEvery`. |
| `updateEvery` | `number` | desligado | Re-renderiza sozinho nesse intervalo (ms). |

Aceita as `TextProps` (menos `children`).

!!! warning "Sem `now` nem `updateEvery`, o texto para"
    O rótulo é calculado no render e fica parado até algo re-renderizar o componente. Para
    um horário solitário, passe `updateEvery={15_000}`. Numa lista, passe **um** `now` do
    pai: cem linhas com um intervalo cada acordariam a thread JS cem vezes por tick.

!!! info "Diferença do web"
    Não há `<time dateTime>`: é um `Text`. O texto vem da tabela do próprio SDK, igual no
    Android, no iOS e na web, porque o Hermes não implementa `Intl.RelativeTimeFormat`.

### `Money`

Mostra um valor em **centavos** como moeda localizada.

```tsx
import { Money } from 'tempest-react-native-sdk/ui';

export function Prices() {
  return (
    <>
      <Money cents={1990} />
      <Money cents={500} currency="USD" locale="en-US" />
    </>
  );
}
```

O primeiro mostra "R$ 19,90" e o segundo "$5.00".

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `cents` | `number` | — | Valor na menor unidade da moeda. |
| `currency` | `string` | `'BRL'` | Código ISO 4217. |
| `locale` | `string` | `'pt-BR'` | Locale BCP 47. |

Aceita as `TextProps` (menos `children`). O texto formatado também é o
`accessibilityLabel`.

!!! tip "Hermes sem ICU"
    O formatador é cacheado por locale e moeda. Se o `Intl` faltar ou recusar o
    locale/moeda (um Hermes antigo sem dados ICU), o componente mostra `'BRL 19.90'` em vez
    de quebrar o render.

### `TruncateText`

Limita o texto a `lines` linhas com reticências. Com `expandable`, um botão "Ver mais /
Ver menos" aparece, **só** quando o texto de fato passa do limite.

```tsx
import { TruncateText } from 'tempest-react-native-sdk/ui';

export function ProductDescription({ text }: { text: string }) {
  return (
    <TruncateText lines={3} expandable>
      {text}
    </TruncateText>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `lines` | `number` | `1` | Linhas antes de cortar. |
| `children` | `ReactNode` | — | O texto. |
| `expandable` | `boolean` | `false` | Mostra o botão de expandir. |
| `expanded` / `onExpandedChange` | `boolean` / `(expanded) => void` | — | Modo controlado. |
| `defaultExpanded` | `boolean` | `false` | Estado inicial não controlado. |
| `expandLabel` / `collapseLabel` | `string` | `'Ver mais'` / `'Ver menos'` | Rótulos do botão. |
| `style` / `textStyle` | — | — | Estilo do contêiner e do texto. |
| `testID` | `string` | — | ID de teste. |

!!! info "Diferença do web"
    No nativo, o estouro é medido por uma cópia invisível e sem corte do texto, na mesma
    largura. Até essa medição chegar, o botão fica escondido, então um texto que cabe nunca
    pisca um "Ver mais". O react-native-web não tem `onTextLayout`: lá o botão fica sempre
    visível.

### `Collapsible`

Seção que abre e fecha: um cabeçalho pressionável com chevron e o conteúdo abaixo.

```tsx
import { Collapsible, ThemedText } from 'tempest-react-native-sdk/ui';

export function Faq() {
  return (
    <Collapsible title="Posso cancelar a qualquer momento?" defaultOpen>
      <ThemedText>Sim, sem multa. O acesso vai até o fim do período pago.</ThemedText>
    </Collapsible>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Texto do cabeçalho. |
| `children` | `ReactNode` | — | Conteúdo. |
| `defaultOpen` | `boolean` | `false` | Estado inicial não controlado. |
| `open` / `onOpenChange` | `boolean` / `(open) => void` | — | Modo controlado. |
| `disabled` | `boolean` | `false` | Bloqueia e anuncia como desabilitado. |
| `icon` | `ReactNode` | `›` | Troca o chevron. |
| `contentStyle` | `StyleProp<ViewStyle>` | — | Estilo da caixa do conteúdo. |
| `accessibilityLabel` | `string` | texto de `title` | Nome acessível do cabeçalho. |
| `testID` | `string` | — | ID de teste. |

O cabeçalho é um `button` com `aria-expanded`. Para várias seções em que só uma abre por
vez, use o `Accordion`.

### `ExternalLink`

Link para fora do app. No Android e no iOS abre o navegador **dentro do app**
(`expo-web-browser`); na web abre numa nova aba.

```tsx
import { ExternalLink, ThemedText } from 'tempest-react-native-sdk/ui';

export function TermsLink() {
  return (
    <ExternalLink href="https://example.com/termos">
      <ThemedText type="link">Termos de uso</ThemedText>
    </ExternalLink>
  );
}
```

Recebe as props do `Link` do Expo Router, com `href` obrigatório e em string.

!!! warning "`onPress` próprio é ignorado"
    O componente define o próprio `onPress` para abrir o navegador, por cima do que você
    passar. Para registrar o clique, envolva o link num `Pressable` seu ou chame
    `openBrowserAsync` do `expo-web-browser` diretamente.

### `Image`

Imagem com fallback de uma tentativa, desenhada com `expo-image` (cache em disco e
memória, `placeholder`, `contentFit`) nas três plataformas.

```tsx
import { Image } from 'tempest-react-native-sdk/ui';

const DEFAULT_PHOTO = 'https://example.com/avatar-padrao.png';

export function ProfilePhoto({ url }: { url: string }) {
  return (
    <Image
      src={url}
      fallback={DEFAULT_PHOTO}
      alt="Foto de perfil"
      contentFit="cover"
      style={{ width: 96, height: 96, borderRadius: 48 }}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `src` | `string` | — | URL principal. |
| `alt` | `string` | — | Texto alternativo (obrigatório). `''` marca a imagem como decorativa. |
| `fallback` | `string` | — | Usado uma vez se `src` falhar ou vier vazio. |
| `lazy` | `boolean` | `true` | Só na web: `loading="lazy"`. |

Aceita as props do `expo-image` (menos `source`, `alt` e `accessibilityLabel`).

!!! warning "Dê tamanho à imagem"
    No nativo, uma imagem não tem tamanho intrínseco até carregar. Passe `width` e
    `height` no `style` ou envolva num [`AspectRatio`](layout.md#aspectratio).

!!! info "Diferença do web"
    `onError` recebe o payload `{ error }` do `expo-image`, não um evento DOM.

### `CodeBlock`

Trecho de código somente leitura: cores de sintaxe, números de linha opcionais, linhas
destacadas e botão de copiar.

```tsx
import { CodeBlock } from 'tempest-react-native-sdk/ui';

const SNIPPET = `import { Button } from 'tempest-react-native-sdk/ui';

export function Save() {
  return <Button label="Salvar" />;
}`;

export function InstallSnippet() {
  return (
    <CodeBlock
      code={SNIPPET}
      language="tsx"
      filename="src/Save.tsx"
      showLineNumbers
      highlightLines={[4]}
      locale="pt-BR"
      maxHeight={280}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `code` | `string` | — | O código. Linhas em branco nas pontas são removidas. |
| `language` | `string` | — | Gramática ou apelido (`ts`, `bash`, `json`…). Desconhecida = texto puro. |
| `filename` | `ReactNode` | — | Mostrado no cabeçalho. |
| `showLineNumbers` | `boolean` | `false` | Numera as linhas. |
| `highlightLines` | `readonly number[]` | — | Linhas (base 1) destacadas. |
| `copyable` | `boolean` | `true` | Botão de copiar. |
| `maxHeight` | `number \| \`${number}%\`` | — | Altura máxima; o corpo rola depois dela. |
| `wrap` | `boolean` | `false` | Quebra linhas longas em vez de rolar para o lado. |
| `label` | `string` | pela linguagem ou arquivo | Nome acessível da região. |
| `locale` | `'pt-BR' \| 'en'` | — | Idioma do botão de copiar e do nome da região. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |

!!! warning "Fixe o `locale`"
    Sem `locale`, o nome da região sai em português, mas o botão de copiar sai em inglês
    ("Copy"), como no web sem provider. Passe `locale="pt-BR"` (ou `"en"`) para os dois
    ficarem no mesmo idioma.

Os tipos `CodeLanguage`, `Token` e `TokenKind` do scanner também são exportados.

### `QRCode`

Um símbolo QR gerado **no aparelho** e desenhado com `react-native-svg`. Sem dependência
nova e sem ida à rede: o codificador ISO/IEC 18004 é o do web SDK, com saída idêntica.

```tsx
import { QRCode } from 'tempest-react-native-sdk/ui';

export function PixQr({ payload }: { payload: string }) {
  return <QRCode value={payload} level="H" size={232} label="QR Code do Pix" />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | O conteúdo. Vai em UTF-8 quando não é só dígitos ou maiúsculas. |
| `size` | `number` | `160` | Lado renderizado, com a zona de silêncio. |
| `level` | `'L' \| 'M' \| 'Q' \| 'H'` | `'M'` | Correção de erro. |
| `margin` | `number` | `4` | Zona de silêncio em módulos. Abaixo de 4, leitores começam a falhar. |
| `color` / `background` | `string` | preto / branco | Cores. |
| `label` | `string` | nomeia o conteúdo | Nome acessível. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da raiz. |

!!! warning "Preto no branco, de propósito"
    É a única parte do SDK que ignora o tema: leitores esperam escuro sobre claro, e um
    símbolo invertido para o modo escuro lê devagar ou não lê. Só troque `color` e
    `background` com um leitor na mão.

!!! tip "Bordas nítidas"
    O `react-native-svg` não tem `shapeRendering="crispEdges"`. Escolha um `size` múltiplo
    do lado do símbolo em módulos (com a margem) para bordas sem serrilhado.

#### Codificando sem desenhar: `encodeQR` e `matrixToPath`

```tsx
import { QRCapacityError, encodeQR, matrixToPath } from 'tempest-react-native-sdk/ui';

export function qrPath(text: string): string | null {
  try {
    const matrix = encodeQR(text, { level: 'Q' });
    return matrixToPath(matrix, 4);
  } catch (error) {
    if (error instanceof QRCapacityError) {
      console.warn(`QR grande demais: ${error.length} bytes no nível ${error.level}`);
      return null;
    }
    throw error;
  }
}
```

- `encodeQR(text, { level?, minVersion? })` devolve um `QRMatrix` (`size`, `modules`
  em `boolean[][]`, `version`, `level`, `mode`, `mask`), sem zona de silêncio.
- `matrixToPath(matrix, margin = 4)` devolve o atributo `d` de um `<Path>` SVG com as
  sequências horizontais unidas.
- `QRCapacityError` é lançado quando o conteúdo não cabe num símbolo versão 40 no nível
  pedido. Tem `length` (bytes) e `level`. O `<QRCode>` também lança esse erro no render: é
  um erro de programação, não um estado para mostrar. Encurte o dado ou baixe o nível.

## Lógicos

### `For`

Renderizador de lista tipado e amigável ao JSX: chama `children(item, index)` para cada
item de `each`, ou mostra `fallback` quando está vazio.

```tsx
import { EmptyState, For, ListTile } from 'tempest-react-native-sdk/ui';

type User = { id: string; name: string };

export function UserList({ users }: { users: User[] }) {
  return (
    <For each={users} fallback={<EmptyState title="Ninguém aqui" />}>
      {(user) => <ListTile key={user.id} title={user.name} />}
    </For>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `each` | `readonly T[]` | — | A coleção. |
| `children` | `(item: T, index: number) => ReactNode` | — | Render de cada item. |
| `fallback` | `ReactNode` | `null` | Mostrado com a coleção vazia. |

!!! tip "Lista longa é `FlatList`"
    `For` chaveia por índice e renderiza tudo de uma vez, como no web. Para listas longas
    ou reordenáveis, use `FlatList` (ou o `VirtualList` do SDK), que virtualiza e chaveia
    por id. Dentro de um `Grid`, cada item de `For` vira uma célula.

### `ConditionalWrapper`

Envolve os filhos com `wrapper` só quando `condition` é verdadeira; senão, devolve os
filhos como estão. Evita duplicar uma subárvore só para adicionar um invólucro opcional.

```tsx
import { Pressable } from 'react-native';

import { Avatar, ConditionalWrapper } from 'tempest-react-native-sdk/ui';

export function UserAvatar({ name, onPress }: { name: string; onPress?: () => void }) {
  return (
    <ConditionalWrapper
      condition={onPress !== undefined}
      wrapper={(children) => <Pressable onPress={onPress}>{children}</Pressable>}>
      <Avatar name={name} />
    </ConditionalWrapper>
  );
}
```

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `condition` | `boolean` | Quando `true`, os filhos passam por `wrapper`. |
| `wrapper` | `(children: ReactNode) => ReactNode` | O invólucro. |
| `children` | `ReactNode` | O conteúdo. |

Não renderiza `View` própria: texto solto nos filhos continua precisando de um `Text`.

### `ErrorText`

Mensagem de erro de campo anunciada pelo leitor de tela, na cor `danger` do tema. Não
renderiza nada sem mensagem, então pode ficar sempre abaixo do campo.

```tsx
import { useState } from 'react';

import { ErrorText, Input } from 'tempest-react-native-sdk/ui';

export function EmailField() {
  const [email, setEmail] = useState('');
  const error = email && !email.includes('@') ? 'E-mail inválido' : undefined;

  return (
    <>
      <Input label="E-mail" value={email} onChangeText={setEmail} />
      <ErrorText>{error}</ErrorText>
    </>
  );
}
```

Aceita as `TextProps`. `null`, `undefined`, `false` e `''` não renderizam nada.

!!! info "Diferença do web"
    O `<p role="alert">` do web vira `accessibilityRole="alert"` com live region polida:
    o react-native-web devolve `role="alert"` e os leitores do Android e do iOS anunciam a
    mudança.

## Animação de entrada

O `Reveal` (entrada com fade ou deslize) mora em `tempest-react-native-sdk/animated`, junto
do `BottomSheet`. A referência está em [Overlays](overlay.md#reveal).

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `VisuallyHidden` | Não se aplica: use `accessibilityLabel` e `accessibilityHint` no elemento. |
| `Portal` | Não se aplica: overlays usam o `Modal` nativo (veja [Overlays](overlay.md)). |
| `ClickOutside` | Não se aplica: use `Popover`/`Modal` com fechar no toque fora. |
| `Kbd` | Não se aplica: atalhos de teclado físico. |

Para mostrar ou esconder por largura de janela, use `Show` e `Hide`, em
[Layout](layout.md#show-e-hide). Para teclado virtual, `Modal` e `Drawer` já se posicionam
acima dele no iOS, e o `ScreenLayout` usa `keyboardShouldPersistTaps="handled"`; numa tela
com formulário no rodapé, use o `KeyboardAvoidingView` do React Native.

## Recapitulando

- `CopyButton`, `RelativeTime`, `Money` e `TruncateText` formatam e exibem; fixe o
  `locale` do `CopyButton` e do `CodeBlock`.
- `RelativeTime` só se atualiza com `updateEvery` ou `now`.
- `Image` precisa de tamanho; `QRCode` é preto no branco e lança `QRCapacityError` quando
  o conteúdo não cabe.
- `For`, `ConditionalWrapper` e `ErrorText` são lógicos e não impõem visual.
- `Collapsible` abre e fecha uma seção; `ExternalLink` abre URLs no navegador do app.
