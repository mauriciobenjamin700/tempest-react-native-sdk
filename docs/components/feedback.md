# Status e feedback

Componentes que **comunicam estado**: o que aconteceu, o que está acontecendo e o que não
tem ali. Todos saem de `tempest-react-native-sdk/ui`, exceto o `OfflineIndicator`, que vem
de `tempest-react-native-sdk/offline`.

```tsx
import { Alert, Badge, Progress, Spinner, useToast } from 'tempest-react-native-sdk/ui';
```

O subpath `/ui` não pede nenhuma peer opcional além das obrigatórias do pacote (veja
[Instalação](../installation.md)). O `OfflineIndicator` usa `expo-network`:

```bash
npx expo install expo-network
```

Eles se agrupam por intenção:

- **Mensagens**: `Alert` (inline), `Banner` (topo da tela) e `Toast` (transiente) — três
  escopos do mesmo conceito.
- **Rótulos de status**: `Badge` (status fixo), `Stat` (KPI) e `SyncStatusBadge`
  (sincronização offline). O chip removível `Tag` está em
  [Identidade e micro](identity.md#tag).
- **Atividade**: `Spinner`, `Progress`, `Skeleton` e `RefreshIndicator`.
- **Estados de tela**: `EmptyState`, `ErrorState` e `OfflineIndicator`. Para telas
  inteiras de permissão, erro ou manutenção, veja [Páginas prontas](../tutorial/pages.md).

A regra de ouro: **nunca deixe uma ação assíncrona sem feedback** — mostre `Spinner` ou
`Skeleton` durante, `Toast` ou `Alert` ao terminar.

!!! tip "`Alert`, `Banner` ou `Toast`? Escolha pelo escopo"
    `Alert` fica dentro do conteúdo e permanece até a condição mudar. `Banner` é um aviso
    persistente que vale para a tela ou o app inteiro (manutenção, assinatura vencendo).
    `Toast` é transiente e some sozinho: use para confirmações rápidas.

!!! info "Diferença do web: textos padrão em PT-BR fixo"
    O SDK nativo ainda não tem catálogo de i18n. Rótulos padrão como `"Fechar"`,
    `"Carregando"`, `"Progresso"` e `"Tentar novamente"` são fixos em PT-BR; para outro
    idioma, passe a prop correspondente (`closeLabel`, `label`, `retryLabel`…).

## `Alert`

Aviso inline ligado a um contexto da tela: erro de uma seção, resultado de uma operação.
Fica visível até a condição mudar.

```tsx
import { useState } from 'react';
import { Alert, Icon, Stack } from 'tempest-react-native-sdk/ui';

export function Avisos() {
  const [open, setOpen] = useState(true);

  return (
    <Stack gap={3}>
      <Alert variant="success" title="Salvo" description="Suas alterações foram aplicadas." />
      {open ? (
        <Alert
          variant="danger"
          appearance="outline"
          icon={<Icon name="circle-exclamation-point" size={16} />}
          title="Falha no pagamento"
          onClose={() => setOpen(false)}
          closeLabel="Dispensar aviso">
          Confira os dados do cartão e tente de novo.
        </Alert>
      ) : null}
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | Tom do aviso. |
| `appearance` | `'soft' \| 'solid' \| 'outline'` | `'soft'` | Fundo tingido, preenchido ou só com borda. |
| `title` | `ReactNode` | — | Título. Texto vira um `Text` com o tema. |
| `description` | `ReactNode` | — | Corpo do aviso. |
| `icon` | `ReactNode` | — | Ícone à esquerda. |
| `children` | `ReactNode` | — | Conteúdo extra abaixo da descrição. |
| `onClose` | `() => void` | — | Mostra o botão de fechar e é chamado ao tocar nele. |
| `closeLabel` | `string` | `'Fechar'` | Nome acessível do botão de fechar. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. As demais `ViewProps` também passam. |

O `Alert` é controlado: ele **não** some sozinho ao tocar em fechar. Você decide quando
removê-lo, como no exemplo com `open`.

!!! info "Acessibilidade por plataforma"
    O `Alert` expõe `role="alert"` com `aria-live="assertive"`, então Android e web o
    anunciam ao aparecer. O iOS não tem regiões live: lá o aviso é lido quando recebe
    foco. Diferente do web, o `role` não muda com o `variant`.

## `Banner`

Aviso persistente para o topo da tela: ambiente de homologação, janela de manutenção,
assinatura expirando.

```tsx
import { Banner, Button } from 'tempest-react-native-sdk/ui';

export function AvisoDeAssinatura() {
  return (
    <Banner
      variant="warning"
      title="Assinatura"
      dismissible
      onDismiss={() => console.log('banner dispensado')}
      action={<Button label="Renovar" size="sm" onPress={() => console.log('renovar')} />}>
      Sua assinatura expira em 3 dias.
    </Banner>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | Tom do banner (não há `neutral`). |
| `title` | `ReactNode` | — | Título antes da descrição. |
| `children` | `ReactNode` | — | Descrição. |
| `icon` | `ReactNode` | — | Ícone à esquerda. |
| `action` | `ReactNode` | — | Ação à direita, normalmente um `Button`. |
| `dismissible` | `boolean` | `false` | Mostra o botão de dispensar. |
| `onDismiss` | `() => void` | — | Chamado **depois** que o banner se esconde. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! warning "Dispensar não é controlado"
    Como no web, o `Banner` guarda o próprio estado: ao tocar em dispensar ele se esconde
    e só então chama `onDismiss`. Para fazê-lo voltar, remonte-o (por exemplo, trocando a
    `key`). Se você precisa persistir "não mostrar de novo", grave isso em `onDismiss` e
    deixe de renderizar o banner.

O botão de dispensar tem o nome acessível fixo `"Fechar"`; o `Banner` é uma região
`role="status"` educada (`aria-live="polite"`).

## `Badge`

Rótulo de status curto e somente leitura ao lado de um item: status de pedido, "novo",
contagem. Para um chip que o usuário remove, use [`Tag`](identity.md#tag).

```tsx
import { Badge, Stack } from 'tempest-react-native-sdk/ui';

export function Selos() {
  return (
    <Stack direction="horizontal" gap={2} wrap>
      <Badge label="Rascunho" />
      <Badge label="Pago" tone="success" />
      <Badge label="Novo" tone="accent" />
      <Badge label="Pendente" tone="warning" />
      <Badge label="Atrasado" tone="danger" />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `label` | `string` | — | Texto do selo (obrigatório). |
| `tone` | `'neutral' \| 'accent' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` | Cor do selo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Diferença do web"
    O `Badge` nativo é mais enxuto: o texto vai em `label` (não em `children`) e a cor em
    `tone` (não em `variant`). Ainda não existem `appearance`, `shape`, `size` nem `dot`.
    O tom de destaque se chama `accent`, não `primary`.

## `Stat`

Cartão de KPI: rótulo, valor grande, variação colorida pelo que ela significa e uma linha
de apoio.

```tsx
import { Icon, Stack, Stat } from 'tempest-react-native-sdk/ui';

export function Indicadores() {
  return (
    <Stack gap={3}>
      <Stat label="Receita" value="R$ 12.345" delta="+8,2%" hint="vs. mês passado" />
      <Stat
        label="Taxa de cancelamento"
        value="3,1%"
        delta="+0,4 p.p."
        higherIsBetter={false}
        icon={<Icon name="chart-column" size={16} />}
      />
      <Stat label="Tickets abertos" value={42} delta="estável" trend="flat" />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `label` | `ReactNode` | — | Nome da métrica (obrigatório). |
| `value` | `ReactNode` | — | Valor da métrica (obrigatório). |
| `delta` | `ReactNode` | — | Variação ao lado do valor. |
| `trend` | `'up' \| 'down' \| 'flat'` | inferido | Direção da variação. Sem ela, um `delta` string que começa com `+` vira `up` e com `-`/`−` vira `down`. |
| `higherIsBetter` | `boolean` | `true` | Se subir é boa notícia. |
| `hint` | `ReactNode` | — | Linha de apoio abaixo do valor. |
| `icon` | `ReactNode` | — | Ícone ao lado do rótulo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do cartão. |
| `testID` | `string` | — | ID para testes. |

### Polaridade: quando subir é ruim

A cor da variação depende de **direção** e **polaridade**. Com `higherIsBetter` (padrão),
`up` fica verde e `down` vermelho. Para cancelamento, tempo de resposta ou no-show, passe
`higherIsBetter={false}`: aí `up` fica vermelho. `flat` é sempre neutro, e um `delta` cuja
direção não dá para inferir (por exemplo, um elemento) fica apagado, sem cor.

!!! tip "Interpolação vira texto"
    `label`, `value`, `delta` e `hint` aceitam strings, números e arrays que misturam os
    dois (`['R$ ', total]`); tudo isso é embrulhado num `Text` estilizado. Elementos React
    são renderizados como estão.

## `Progress`

Barra de progresso linear, determinada ou indeterminada.

```tsx
import { Progress, Stack } from 'tempest-react-native-sdk/ui';

export function Barras({ uploadProgress }: { uploadProgress: number }) {
  return (
    <Stack gap={4}>
      <Progress value={uploadProgress} label="Enviando arquivo…" showLabel />
      <Progress value={3} max={5} variant="success" aria-label="Etapas concluídas" />
      <Progress indeterminate label="Processando" />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `number` | `0` | Valor entre `0` e `max`. Ignorado com `indeterminate`. |
| `max` | `number` | `100` | Limite superior. `max` ≤ 0 desenha a barra vazia. |
| `variant` | `'primary' \| 'success' \| 'warning' \| 'danger'` | `'primary'` | Cor do preenchimento. |
| `indeterminate` | `boolean` | `false` | Barra animada sem valor. |
| `showLabel` | `boolean` | `false` | Mostra a porcentagem arredondada acima da barra. |
| `label` | `string` | — | Descrição à esquerda, acima da barra. |
| `aria-label` | `string` | `label` ou `'Progresso'` | Nome acessível. |
| `aria-labelledby` | `string` | — | `nativeID` do elemento que nomeia a barra (só Android e web). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `testID` | `string` | — | ID da barra. |

A barra expõe `role="progressbar"` com `aria-valuemin/max/now`. O intervalo anunciado é
normalizado para inteiros, então valores fracionários ou fora do limite são lidos
corretamente no iOS e no Android.

!!! info "Movimento reduzido"
    Com "reduzir movimento" ligado no sistema, a barra indeterminada para de varrer e vira
    uma barra estática meio transparente. A preferência é lida de forma assíncrona: na
    primeira montagem ela pode animar por um quadro antes de parar.

## `Spinner`

Indicador de carregamento em anel, com tamanhos fixos. É desenhado com `Animated`, então
tem o mesmo tamanho no Android, no iOS e na web — diferente do `ActivityIndicator`, que
ignora tamanhos numéricos no iOS.

```tsx
import { Spinner, Stack } from 'tempest-react-native-sdk/ui';

export function Carregando({ loading }: { loading: boolean }) {
  return (
    <Stack gap={4}>
      <Spinner size="sm" />
      <Spinner size="lg" caption="Carregando pedidos…" />
      {loading ? <Spinner overlay caption="Salvando" /> : null}
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Diâmetro: 10, 14, 20, 32 ou 48. |
| `label` | `string` | `'Carregando'` | Nome lido pelo leitor de tela. |
| `caption` | `ReactNode` | — | Legenda visível abaixo do anel. |
| `overlay` | `boolean` | `false` | Centraliza o spinner sobre toda a área do pai. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do anel (ou do contêiner, com `caption`/`overlay`). |
| `testID` | `string` | — | ID para testes. |

!!! warning "`overlay` cobre o pai, não a tela"
    No nativo, `overlay` usa `position: absolute` no pai mais próximo (não existe a altura
    mínima de `60vh` do web). Coloque o spinner dentro do contêiner que você quer cobrir.

Com `caption` de texto, o nome acessível vira `"<label>, <caption>"` e o conjunto é uma
região live educada: Android e web anunciam mudanças da legenda. Com "reduzir movimento",
o anel continua girando, mais devagar (uma volta a cada 2 s).

## `Skeleton`

Bloco de placeholder com pulso de opacidade, para o formato do conteúdo que ainda vai
chegar.

```tsx
import { Skeleton, Stack } from 'tempest-react-native-sdk/ui';

export function CartaoCarregando() {
  return (
    <Stack direction="horizontal" gap={3} align="center" aria-busy>
      <Skeleton variant="circle" width={40} />
      <Stack gap={2} style={{ flex: 1 }}>
        <Skeleton variant="text" width="60%" />
        <Skeleton variant="text" width="40%" />
      </Stack>
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `variant` | `'rect' \| 'text' \| 'circle'` | `'rect'` | Formato: bloco, linha de texto ou círculo. |
| `width` | `DimensionValue` | largura da linha | Número (dp) ou porcentagem. |
| `height` | `DimensionValue` | altura do token | Número (dp) ou porcentagem. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo extra. |
| `testID` | `string` | — | ID para testes. |

!!! tip "Círculo com um lado só"
    Uma view nativa não tem tamanho intrínseco: sem `width`, `rect` e `text` ocupam a
    largura da linha. Um `circle` com só `width` (ou só `height`) espelha o outro lado,
    então `width={40}` dá um círculo de 40 × 40, não uma elipse.

!!! warning "O skeleton é invisível para leitores de tela"
    O `Skeleton` fica escondido da tecnologia assistiva em todas as plataformas. Anuncie o
    carregamento no contêiner (`aria-busy`, como no exemplo) ou com o `label` de um
    `Spinner`. Com "reduzir movimento", o pulso não começa.

## `RefreshIndicator`

Contêiner de "puxar para atualizar": um `ScrollView` com `RefreshControl` na cor de
destaque do tema.

```tsx
import { RefreshIndicator, ThemedText } from 'tempest-react-native-sdk/ui';

export function ListaDePedidos({ refetch }: { refetch: () => Promise<void> }) {
  return (
    <RefreshIndicator onRefresh={refetch} label="Atualizando pedidos">
      <ThemedText>Puxe para atualizar.</ThemedText>
    </RefreshIndicator>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `onRefresh` | `() => void \| Promise<void>` | — | Chamado ao puxar e soltar (obrigatório). |
| `children` | `ReactNode` | — | Conteúdo rolável (obrigatório). |
| `disabled` | `boolean` | `false` | Desliga o gesto. |
| `label` | `string` | `'Atualizando'` | Título do spinner (o iOS o mostra abaixo do indicador). |
| `threshold` | `number` | — | Aceito por paridade com o web; o sistema decide a distância. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do `ScrollView`. As demais `ScrollViewProps` passam. |

Se `onRefresh` devolve uma promise, o indicador fica visível até ela terminar — mesmo se
ela rejeitar — e um novo puxão durante a atualização é ignorado.

!!! info "Diferença do web"
    Gesto, distância e spinner são os do sistema (`RefreshControl`). No
    react-native-web o `RefreshControl` não faz nada: a lista rola, mas não atualiza ao
    puxar. Para uma `FlatList`, use o `refreshControl` dela diretamente.

## `Toast`

Mensagem transiente que some sozinha. Monte o `ToastProvider` perto da raiz do app e
dispare toasts com o hook `useToast`.

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { ToastProvider } from 'tempest-react-native-sdk/ui';

export default function RootLayout() {
  return (
    <ToastProvider position="bottom-center" defaultDuration={3000}>
      <Stack />
    </ToastProvider>
  );
}
```

```tsx
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function SalvarComToast({ salvarPedido }: { salvarPedido: () => Promise<void> }) {
  const toast = useToast();

  const salvar = async () => {
    const id = toast.show({ title: 'Salvando…', duration: 0 });
    try {
      await salvarPedido();
      toast.success('Pedido salvo.', { id });
    } catch {
      toast.error('Não foi possível salvar.', { id, title: 'Erro' });
    }
  };

  return <Button label="Salvar" onPress={salvar} />;
}
```

Repetir o `id` de um toast que já está na tela **substitui** esse toast no lugar (e
reinicia o timer) em vez de empilhar outro — é assim que o "Salvando…" acima vira
"Pedido salvo.".

`ToastProvider`:

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | O app. |
| `defaultDuration` | `number` | `4000` | Tempo padrão até sumir, em ms. |
| `position` | `'top-right' \| 'top-left' \| 'top-center' \| 'bottom-right' \| 'bottom-left' \| 'bottom-center'` | `'top-right'` | Onde a pilha aparece, respeitando a área segura. |

`useToast()` devolve um `ToastApi`:

| Método | Assinatura | Descrição |
| --- | --- | --- |
| `show` | `(options: ToastOptions) => string` | Mostra um toast e devolve o `id`. |
| `success` / `error` / `warning` / `info` | `(description: string, options?) => string` | Atalhos que fixam `variant` e `description`. |
| `dismiss` | `(id: string) => void` | Remove o toast. |

`ToastOptions`:

| Opção | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `id` | `string` | gerado | Reusar um `id` visível substitui o toast. |
| `title` | `string` | — | Título. |
| `description` | `string` | — | Texto. |
| `variant` | `'success' \| 'warning' \| 'error' \| 'info'` | `'info'` | Tom. Note que aqui é `error`, não `danger`. |
| `duration` | `number` | `defaultDuration` | Em ms. `0` mantém até `dismiss`. |
| `icon` | `ReactNode` | — | Ícone decorativo, recortado em 32 × 32. |
| `iconLabel` | `string` | — | Torna o ícone `role="img"` com esse nome. |
| `align` | `'start' \| 'center'` | `'start'` | Alinhamento do texto; `center` para o toast curto de comemoração. |

```tsx
import { Text } from 'react-native';
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function Celebrar() {
  const toast = useToast();
  return (
    <Button
      label="Concluir"
      onPress={() =>
        toast.show({ title: 'Meta batida!', variant: 'success', align: 'center', icon: <Text>🎉</Text> })
      }
    />
  );
}
```

Um toast sem título, sem descrição e sem ícone que renderize algo **não aparece**:
`toast.error('')` de uma requisição abortada não pinta uma caixa vazia (o `id` é
devolvido mesmo assim).

!!! danger "`useToast` só existe dentro de um `<ToastProvider>`"
    Fora dele o hook lança `Error('useToast must be used inside a <ToastProvider>')`.
    Coloque o provider no layout raiz, acima do roteador.

!!! warning "Toast atrás de `Modal` no Android e no iOS"
    Um `Modal` do React Native é uma janela nativa separada, desenhada acima do app. Um
    toast disparado com um `Modal` ou `Drawer` aberto aparece **atrás** dele. Mostre o
    toast depois de fechar o diálogo, ou monte um segundo `ToastProvider` dentro do
    conteúdo do diálogo. Na web, a pilha vai para um portal acima dos diálogos.

## `EmptyState`

A consulta **funcionou** e não há nada: sem pedidos ainda, busca sem resultado. Ofereça
uma saída (criar o primeiro item, limpar filtros).

```tsx
import { EmptyState, Icon } from 'tempest-react-native-sdk/ui';

export function SemPedidos({ onCreate }: { onCreate: () => void }) {
  return (
    <EmptyState
      icon={<Icon name="inbox" size={32} />}
      title="Nenhum pedido"
      description="Quando seus clientes fizerem pedidos, eles aparecem aqui."
      actionLabel="Novo pedido"
      onAction={onCreate}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `title` | `string` | — | Título (obrigatório). |
| `description` | `string` | — | Texto de apoio. |
| `icon` | `ReactNode` | — | Ilustração ou ícone acima do título. |
| `actionLabel` | `string` | — | Rótulo do botão de ação. |
| `onAction` | `() => void` | — | Ação do botão. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Diferença do web"
    No web, `action` recebe qualquer nó. No nativo o botão é montado para você a partir de
    `actionLabel` + `onAction` (um `Button` primário) e só aparece quando os **dois** são
    passados.

!!! tip "Estado vazio não é estado de erro"
    `EmptyState` é para "funcionou e não há nada" — a ação cria o primeiro registro.
    `ErrorState` é para "falhou" — a ação é tentar de novo. Trocar um pelo outro faz o
    usuário criar um registro duplicado quando o que caiu foi a rede.

## `ErrorState`

Uma operação **falhou** e o usuário pode tentar de novo. Tem o mesmo layout do
`EmptyState`, com um ícone de alerta.

```tsx
import { ErrorState } from 'tempest-react-native-sdk/ui';

export function FalhaAoCarregar({ error, refetch }: { error: unknown; refetch: () => void }) {
  return (
    <ErrorState error={error} description="Não foi possível carregar os pedidos." onRetry={refetch} />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `title` | `string` | `'Algo deu errado'` | Título. |
| `description` | `string` | `'Não foi possível carregar essas informações.'` | Corpo; `''` esconde. |
| `onRetry` | `() => void` | — | Mostra um botão secundário de tentar de novo. |
| `retryLabel` | `string` | `'Tentar novamente'` | Rótulo do botão. |
| `icon` | `ReactNode` | triângulo de alerta | Substitui o ícone padrão. |
| `error` | `unknown` | — | O erro capturado. Se for um cancelamento, nada é renderizado. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `testID` | `string` | — | ID para testes. |

!!! tip "Cancelamento não é erro"
    Passe o `error` capturado: quando o `name` dele é `AbortError`,
    `SessionSupersededError` ou `ResumableUploadSupersededError`, o `ErrorState` não
    renderiza nada, porque a parada foi intencional (o usuário saiu da tela, uma busca
    nova substituiu a anterior). A checagem é pelo `name`, não por `instanceof`, então
    funciona em runtimes sem `DOMException`.

## `SyncStatusBadge`

Pílula compacta com o estado da sincronização offline: ícone, rótulo e a contagem de
mutações pendentes.

```tsx
import { Stack, SyncStatusBadge } from 'tempest-react-native-sdk/ui';

export function Status() {
  return (
    <Stack direction="horizontal" gap={2} wrap>
      <SyncStatusBadge />
      <SyncStatusBadge tone="syncing" />
      <SyncStatusBadge tone="pending" pending={3} />
      <SyncStatusBadge tone="offline" iconOnly />
      <SyncStatusBadge tone="error" pending={1} labels={{ error: 'Falhou' }} />
    </Stack>
  );
}
```

Para acompanhar um motor de sincronização, passe-o em `sync`. Qualquer objeto com
`getState()` (devolvendo `{ phase, pending }`) e `subscribe(listener)` serve — o
`OfflineSync` de `createOfflineSync` em `tempest-react-native-sdk/offline` já tem esse
formato, assim como um store seu:

```tsx
import type { OfflineSync } from 'tempest-react-native-sdk/offline';
import { SyncStatusBadge, type SyncStatusBadgeSource } from 'tempest-react-native-sdk/ui';

export function StatusDaSincronizacao({ notesSync }: { notesSync: OfflineSync<{ id: string }> }) {
  return <SyncStatusBadge sync={notesSync} />;
}

export function StatusDeLoja({ store }: { store: SyncStatusBadgeSource }) {
  return <SyncStatusBadge sync={store} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `tone` | `'idle' \| 'syncing' \| 'pending' \| 'offline' \| 'error'` | `'idle'` | Tom dominante. Ignorado com `sync`. |
| `sync` | `SyncStatusBadgeSource` | — | Motor observado; `tone` e `pending` vêm dele. |
| `pending` | `number` | `0` | Mutações na fila; aparece se `> 0` em `pending`/`error`. |
| `labels` | `Partial<Record<SyncStatusBadgeTone, string>>` | PT-BR | Troca o rótulo de cada tom. |
| `showPending` | `boolean` | `true` | Mostra a contagem ao lado do rótulo. |
| `iconOnly` | `boolean` | `false` | Só o ícone; o rótulo continua sendo o nome acessível. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da pílula. As demais `ViewProps` passam. |

Com `sync`, o tom segue a precedência `syncing` → `offline` → `error` → `pending` →
`idle`: uma `phase` desconhecida com fila vira `pending`. Os rótulos padrão são
`Sincronizado`, `Sincronizando…`, `Pendente`, `Offline` e `Erro`.

## `OfflineIndicator`

Barra que aparece enquanto o aparelho está sem conexão e pisca uma confirmação quando a
conexão volta. Importe de `tempest-react-native-sdk/offline` (peer `expo-network`).

```tsx
import { View } from 'react-native';
import { OfflineIndicator } from 'tempest-react-native-sdk/offline';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function TelaRaiz() {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText>Conteúdo da tela</ThemedText>
      <OfflineIndicator position="top" onlineFlashMs={2000} />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `position` | `'top' \| 'bottom'` | `'bottom'` | Borda onde a barra fica, fora da área insegura. |
| `offlineLabel` | `ReactNode` | `'Você está offline. As alterações serão sincronizadas ao reconectar.'` | Mensagem offline. |
| `onlineLabel` | `ReactNode` | `'Conexão restabelecida.'` | Mensagem ao reconectar. |
| `onlineFlashMs` | `number` | `3000` | Quanto tempo a confirmação fica; `0` não mostra. |
| `children` | `ReactNode` | — | Substitui o corpo inteiro (ícone e rótulo). |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da barra. |

!!! info "Diferença do web"
    A conectividade vem do `expo-network` (conexão do aparelho e alcance da internet),
    não de `navigator.onLine`. A barra usa `position: absolute` no pai — monte-a na raiz
    da tela. Enquanto online ela mantém uma região `role="status"` vazia, para que leitores
    de tela anunciem as mudanças; no iOS as transições também são anunciadas com
    `AccessibilityInfo.announceForAccessibility`.

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `NProgress` | Não se aplica: é a barra de navegação de página do navegador. Use `Progress indeterminate` ou o indicador do header. |
| `StorageUsage` | Não se aplica: depende da Storage API do navegador. |
| `PerfHud` | Não se aplica: use as ferramentas de desenvolvimento do React Native e o `/perf`. |
| `UpdatePrompt` | Não se aplica: atualiza service worker. No nativo, veja `ForceUpdatePage` em [Páginas prontas](../tutorial/pages.md). |
| `PermissionPage` | Está em `tempest-react-native-sdk/screens`; veja [Páginas prontas](../tutorial/pages.md). |

## Recapitulando

- **Mensagem**: `Alert` (inline, controlado), `Banner` (topo, se dispensa sozinho),
  `Toast` (transiente, via `ToastProvider` + `useToast`).
- **Status**: `Badge` (`label` + `tone`), `Stat` (KPI com polaridade via
  `higherIsBetter`), `SyncStatusBadge` (presentacional com `tone` ou ligado a um motor com
  `sync`).
- **Atividade**: `Spinner` (anel com tamanho igual em todas as plataformas), `Progress`
  (determinada ou indeterminada), `Skeleton` (invisível para leitores de tela) e
  `RefreshIndicator` (puxar para atualizar).
- **Tela**: `EmptyState` para sucesso sem dados, `ErrorState` para falha (ignora
  cancelamentos), `OfflineIndicator` para conexão.
- Textos padrão são PT-BR fixo: para outro idioma, passe as props de rótulo.
