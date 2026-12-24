# Identidade e micro

Componentes de **identidade** representam _quem_ ou _o quê_ na interface: a pessoa por
trás de uma conta (`Avatar`, `AvatarGroup`), um bloco de conteúdo reconhecível (`Card`),
um chip de filtro ou entidade selecionada (`Tag`) e os ícones (`Icon`). São peças
pequenas e de alta frequência — aparecem em listas, headers e feeds —, então a
consistência delas define a "cara" do app.

```tsx
import { Avatar, AvatarGroup, Card, Icon, Tag } from 'tempest-react-native-sdk/ui';
```

Nenhum deles pede peer opcional: `react-native-svg` e `@solar-icons/react-native`, que o
`Icon` usa, já são dependências obrigatórias do pacote (veja
[Instalação](../installation.md)).

## `Avatar`

Foto redonda do usuário com fallback para as iniciais. Quando `src` falta ou a imagem
falha ao carregar, as iniciais aparecem no lugar; trocar o `src` zera a falha e tenta de
novo.

```tsx
import { Avatar, Stack } from 'tempest-react-native-sdk/ui';

const user = { name: 'Ana Souza', photo: 'https://example.com/ana.jpg' };

export function Identidades() {
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <Avatar src={user.photo} name={user.name} size="xl" status="online" />
      <Avatar name="João da Silva" onPress={() => console.log('perfil')} />
      <Avatar name="Bia" size="sm" status="busy" />
      <Avatar size="xs" />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `src` | `string` | — | URL da foto. Vazia ou com falha mostra as iniciais. |
| `uri` | `string` | — | **Obsoleto**: nome antigo de `src`, ainda aceito; `src` vence. |
| `name` | `string` | — | Nome da pessoa: gera as iniciais e o nome acessível. |
| `alt` | `string` | — | Nome acessível; vence `name`. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Diâmetro: 24, 32, 44, 64 ou 80dp. |
| `status` | `'online' \| 'offline' \| 'busy'` | — | Ponto de presença no canto (sucesso, apagado, perigo). |
| `onPress` | `() => void` | — | Torna o avatar um botão. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `testID` | `string` | — | ID do contêiner; a imagem recebe `<testID>-image` e o ponto `<testID>-status`. |

As iniciais vêm da primeira letra do primeiro e do último termo de `name`
(`"João da Silva"` → `JS`; `"Bia"` → `B`). Sem `name`, o avatar mostra `?`.

!!! info "Diferença do web"
    Mesma API do web (`src`, `alt`, `name`, `size`, `status`), com `onClick` → `onPress`.
    `md` e `lg` mantêm os 44/64dp do nativo (no web, 40/56). O ponto de `status` fica
    escondido do leitor de tela, como no web: se a presença importa, diga em `alt`.

!!! tip "Um elemento só para o leitor de tela"
    O contêiner é um único elemento `accessible` com papel de imagem (de botão, com
    `onPress`), nomeado por `alt` ou `name`.
    O leitor de tela foca o avatar inteiro em vez de soletrar as iniciais.

## `AvatarGroup`

Fileira de avatares sobrepostos com um chip `+N` de excedente: participantes de uma
reunião, responsáveis de uma tarefa, membros de um time.

```tsx
import { AvatarGroup, type AvatarGroupItem } from 'tempest-react-native-sdk/ui';

const participantes: AvatarGroupItem[] = [
  { name: 'Ana Souza', src: 'https://example.com/ana.jpg' },
  { name: 'Bruno Lima' },
  { name: 'Carla Dias' },
  { name: 'Davi Rocha' },
  { name: 'Eva Prado' },
];

export function Participantes({ abrirLista }: { abrirLista: () => void }) {
  return (
    <AvatarGroup
      label="Participantes da reunião"
      items={participantes}
      max={3}
      size="sm"
      onOverflowClick={abrirLista}
      overflowLabel={(count) => `Ver mais ${count} participantes`}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `items` | `AvatarGroupItem[]` | — | Participantes (`{ name: string; src?: string }`). |
| `max` | `number` | `4` | Quantos avatares aparecem antes do `+N`. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Tamanho de cada avatar. |
| `label` | `string` | — | Nome acessível do grupo. |
| `onOverflowClick` | `() => void` | — | Torna o `+N` um botão ("ver todos"). |
| `overflowLabel` | `(count: number) => string` | `` count => `Mais ${count}` `` | Nome acessível do chip `+N`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da fileira. |
| `testID` | `string` | — | ID para testes. |

Cada item usa `src`, o mesmo nome do `Avatar` avulso e do web.

A fileira é um único `role="group"` nomeado por `label`, e cada avatar expõe o próprio
nome: o leitor de tela ouve um grupo relacionado, não imagens soltas. O chip `+N` carrega
a contagem restante, então o total nunca fica escondido. Sem `onOverflowClick`, o chip é
texto e não recebe foco.

## `Card`

Bloco que agrupa conteúdo relacionado: um item de lista, um painel de dashboard, um
resumo.

```tsx
import { Card, ThemedText } from 'tempest-react-native-sdk/ui';

export function ResumoDoPedido() {
  return (
    <Card variant="outlined" padding="lg">
      <ThemedText type="subtitle">Pedido #1234</ThemedText>
      <ThemedText themeColor="textSecondary">3 itens · R$ 89,90</ThemedText>
    </Card>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `variant` | `'elevated' \| 'subtle' \| 'outlined'` | `'elevated'` | Com sombra, com fundo suave ou só com borda. |
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Espaçamento interno pelos tokens do tema. |
| `title` | `ReactNode` | — | Título do cabeçalho; texto vira um `Text` com papel `header`. |
| `actions` | `ReactNode` | — | Ações na linha do título, à direita; descem quando o título é longo. |
| `footer` | `ReactNode` | — | Linha de ações no rodapé, alinhada ao fim. |
| `children` | `ReactNode` | — | Conteúdo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. As demais `ViewProps` passam. |

Com `title`, `actions` ou `footer`, o cartão ganha cabeçalho e/ou rodapé separados por
linhas, e o `padding` passa para cada seção (cabeçalho, corpo, rodapé), para as linhas
irem de borda a borda, como no web.

```tsx
import { Button, Card, ThemedText } from 'tempest-react-native-sdk/ui';

export function PedidosRecentes() {
  return (
    <Card
      title="Pedidos recentes"
      actions={<Button label="Ver todos" variant="ghost" size="sm" />}
      footer={<Button label="Novo pedido" size="sm" />}>
      <ThemedText>3 pedidos aguardando envio.</ThemedText>
    </Card>
  );
}
```

!!! info "Diferença do web"
    `title`, `actions` e `footer` seguem o web. `elevation` vira `variant`, `flush` vira
    `padding="none"`, e não existem `interactive`/`onClick`: para um cartão tocável,
    envolva-o num `Pressable`.

## `Tag`

Chip removível para tokens de filtro, filtros aplicados e entidades selecionadas.
Diferente de [`Badge`](feedback.md#badge), que só mostra status e não se remove.

```tsx
import { useState } from 'react';
import { Stack, Tag } from 'tempest-react-native-sdk/ui';

export function FiltrosAplicados() {
  const [cidades, setCidades] = useState(['São Paulo', 'Recife']);

  return (
    <Stack direction="horizontal" gap={2} wrap>
      {cidades.map((cidade) => (
        <Tag
          key={cidade}
          variant="primary"
          size="sm"
          onRemove={() => setCidades((atual) => atual.filter((c) => c !== cidade))}
          removeLabel={`Remover ${cidade}`}>
          {cidade}
        </Tag>
      ))}
      <Tag variant="info">{`Filtros (${cidades.length})`}</Tag>
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'error' \| 'info'` | `'neutral'` | Cor do chip. `'error'` é sinônimo de `'danger'` (o nome canônico) e pinta igual. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho. |
| `onRemove` | `() => void` | — | Mostra o botão de remover e é chamado ao tocar nele. |
| `removeLabel` | `string` | `tempest.tag.remove` ("Remover") | Nome acessível do botão de remover; vence o catálogo. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. |
| `children` | `ReactNode` | — | Conteúdo. Strings e números (inclusive interpolação) viram `Text`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do chip. As demais `ViewProps` passam. |

!!! tip "Dê contexto ao botão de remover"
    Com vários chips na tela, um leitor de tela que ouve só "Remover" cinco vezes não sabe
    o que cada botão faz. Passe `removeLabel` com o nome do item, como no exemplo.

Texto longo quebra dentro do chip em vez de empurrar o botão de remover para fora do pai.
Como no web, cada tom escreve com a tinta legível do tom sobre o próprio tint
(`primaryOnSoft` no `primary`, `<status>Fg` nos status, inclusive `info`), o que passa
4,5:1 em todos os temas.

## `Icon`

Desenha um ícone pelo **slug do lucide** — o mesmo endereçamento do `tempest-react-sdk` —
ou por um componente.

```tsx
import { Icon, Skeleton, Stack } from 'tempest-react-native-sdk/ui';
import { fromMaterialSymbol } from 'tempest-react-native-sdk/icons';

export function Icones({ categoria }: { categoria: { icon_code: string | null } }) {
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <Icon name="search" size={18} />
      <Icon name="heart" color="#e11d48" accessibilityLabel="Favorito" />
      <Icon name="shopping_cart" />
      <Icon name={fromMaterialSymbol(categoria.icon_code, 'folder')} size={20} />
      <Icon name="rocket" fallback={<Skeleton variant="circle" width={24} />} />
    </Stack>
  );
}
```

O conjunto embutido do nativo é menor que o do web: um slug desconhecido renderiza
`fallback` e nunca lança erro. As props do `Icon` estão em
[Ícones → Props do `Icon`](../modules/icons.md#props-do-icon); para registrar ícones fora do
conjunto ([`registerIcons`](../modules/icons.md#icone-fora-do-conjunto-registericons),
[`IconProvider` e `createIconRegistry`](../modules/icons.md#iconprovider-escopo-de-subarvore))
e para os helpers de nome, veja a página [Ícones por slug](../modules/icons.md).

## O que não existe no nativo

| Web | No nativo |
| --- | --- |
| `Kbd` | Não se aplica: atalhos de teclado físico não fazem parte do mobile. |
| `Avatar` `status` / `onClick` | Ainda não há; use um `Badge` ao lado e um `Pressable` em volta. |
| `Card` `title` / `actions` / `interactive` | Monte o cabeçalho com `ThemedText` e `Stack` dentro do `Card`; para tocar, use um `Pressable` em volta. |

## Recapitulando

- `Avatar` recebe `uri` + `name`; as iniciais são o fallback e o nome é o rótulo
  acessível.
- `AvatarGroup` empilha avatares (`items` com `src`), colapsa em `+N` depois de `max` e
  vira botão com `onOverflowClick`.
- `Card` é um contêiner com `variant` e `padding`; título e ações você monta dentro.
- `Tag` é o chip removível: `onRemove` + um `removeLabel` com contexto.
- `Icon` usa slugs do lucide; o conjunto embutido é menor que o do web, e o resto entra
  por `registerIcons` ou `<IconProvider registry>`.
