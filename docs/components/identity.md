# Identidade e micro

Componentes de **identidade** representam _quem_ ou _o quê_ na interface: a pessoa por
trás de uma conta (`Avatar`, `AvatarGroup`), um bloco de conteúdo reconhecível (`Card`),
um chip de filtro ou entidade selecionada (`Tag`) e os ícones (`Icon`). São peças
pequenas e de alta frequência — aparecem em listas, headers e feeds —, então a
consistência delas define a "cara" do app.

```tsx
import { Avatar, AvatarGroup, Card, Icon, Tag } from 'tempest-react-native-sdk/ui';
import { IconProvider, registerIcons } from 'tempest-react-native-sdk/icons';
```

Nenhum deles pede peer opcional: `react-native-svg` e `@solar-icons/react-native`, que o
`Icon` usa, já são dependências obrigatórias do pacote (veja
[Instalação](../installation.md)).

## `Avatar`

Foto redonda do usuário com fallback para as iniciais. Quando `uri` falta ou a imagem
falha ao carregar, as iniciais aparecem no lugar; trocar o `uri` zera a falha e tenta de
novo.

```tsx
import { Avatar, Stack } from 'tempest-react-native-sdk/ui';

const user = { name: 'Ana Souza', photo: 'https://example.com/ana.jpg' };

export function Identidades() {
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <Avatar uri={user.photo} name={user.name} size="lg" />
      <Avatar name="João da Silva" />
      <Avatar name="Bia" size="sm" />
      <Avatar />
    </Stack>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `uri` | `string` | — | URL da foto. Vazia ou com falha mostra as iniciais. |
| `name` | `string` | — | Nome da pessoa: gera as iniciais e o nome acessível. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho do avatar. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `testID` | `string` | — | ID do contêiner; a imagem recebe `<testID>-image`. |

As iniciais vêm da primeira letra do primeiro e do último termo de `name`
(`"João da Silva"` → `JS`; `"Bia"` → `B`). Sem `name`, o avatar mostra `?`.

!!! info "Diferença do web"
    A foto vai em `uri`, não em `src`, e não existe `alt`: o nome acessível é sempre
    `name` (ou `"Avatar"` quando vazio). Os tamanhos são só `sm`, `md` e `lg` (sem `xs` e
    `xl`), e ainda não há `status` (online/ocupado) nem `onClick`. Para um avatar tocável,
    envolva-o num `Pressable` com `accessibilityRole="button"`.

!!! tip "Um elemento só para o leitor de tela"
    O contêiner é um único elemento `accessible` com papel de imagem, nomeado por `name`.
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
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho de cada avatar. |
| `label` | `string` | — | Nome acessível do grupo. |
| `onOverflowClick` | `() => void` | — | Torna o `+N` um botão ("ver todos"). |
| `overflowLabel` | `(count: number) => string` | `` count => `Mais ${count}` `` | Nome acessível do chip `+N`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da fileira. |
| `testID` | `string` | — | ID para testes. |

!!! warning "`src` aqui, `uri` no `Avatar`"
    Cada item de `AvatarGroup` usa `src` (como no web), enquanto o `Avatar` avulso usa
    `uri`. Ao converter uma lista de usuários, mapeie para o nome certo.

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
| `children` | `ReactNode` | — | Conteúdo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. As demais `ViewProps` passam. |

!!! info "Diferença do web"
    O `Card` nativo é um `View` com estilo. Ainda não há `title` nem `actions` (monte o
    cabeçalho com `ThemedText` e `Stack direction="horizontal"`), `elevation` vira
    `variant`, `flush` vira `padding="none"`, e não existem `interactive`/`onClick`: para
    um cartão tocável, envolva-o num `Pressable`.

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
| `variant` | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'neutral'` | Cor do chip. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho. |
| `onRemove` | `() => void` | — | Mostra o botão de remover e é chamado ao tocar nele. |
| `removeLabel` | `string` | `'Remover'` | Nome acessível do botão de remover. |
| `children` | `ReactNode` | — | Conteúdo. Strings e números (inclusive interpolação) viram `Text`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do chip. As demais `ViewProps` passam. |

!!! tip "Dê contexto ao botão de remover"
    Com vários chips na tela, um leitor de tela que ouve só "Remover" cinco vezes não sabe
    o que cada botão faz. Passe `removeLabel` com o nome do item, como no exemplo.

Texto longo quebra dentro do chip em vez de empurrar o botão de remover para fora do pai.
A variante `info` usa as cores de destaque do tema, porque o tema não tem uma cor `info`.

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

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `name` | `IconName \| string` | — | Slug do lucide. Os embutidos autocompletam; qualquer string é aceita. |
| `icon` | `IconComponent` | — | Componente a desenhar, no lugar de `name` (exclusivo). |
| `size` | `number` | provider, depois `24` | Largura e altura. |
| `strokeWidth` | `number` | provider, depois o do conjunto | Espessura do traço. |
| `color` | `string` | cor `text` do tema | Cor do glifo. |
| `fallback` | `ReactNode` | nada | Renderizado quando o slug não resolve. |
| `normalize` | `boolean` | `true` | Limpa `name` antes de procurar (`shopping_cart`, `" Save"`, aliases antigos). |
| `accessibilityLabel` | `string` | — | Nome acessível. Sem ele, o ícone é decorativo e fica escondido. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do glifo. |
| `testID` | `string` | — | ID para testes. |

!!! info "Diferença do web: conjunto embutido menor"
    No web, `Icon` alcança os ~2000 ícones do lucide. Aqui, os slugs de `iconNames` (mais
    de 200, desenhados com glifos Solar) funcionam sem configuração; qualquer outro slug
    só aparece depois que o app registra um componente para ele. Um slug desconhecido
    renderiza `fallback` e avisa **uma vez** em desenvolvimento — nunca lança erro.
    `size` é só numérico.

### Registrando ícones fora do conjunto

Registre componentes no registro global com `registerIcons`, ou só para uma subárvore com
`<IconProvider registry>`. Qualquer componente que aceite `IconComponentProps` serve:
ícones do `@solar-icons/react-native` e do `lucide-react-native` já aceitam.

```tsx
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import {
  createIconRegistry,
  IconProvider,
  registerIcons,
  type IconComponentProps,
} from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

function RocketIcon({ size = 24, color, ...rest }: IconComponentProps) {
  return (
    <Text style={{ fontSize: size, color }} {...rest}>
      🚀
    </Text>
  );
}

registerIcons({ rocket: RocketIcon });

const appIcons = createIconRegistry({ rocket: RocketIcon });

export function AppComIcones({ children }: { children: ReactNode }) {
  return (
    <IconProvider registry={appIcons} size={20} strokeWidth={1.75}>
      {children}
    </IconProvider>
  );
}

export function IconeComponente() {
  return <Icon icon={RocketIcon} accessibilityLabel="Lançar" />;
}
```

`IconProvider`:

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `registry` | `IconRegistry` | `{}` | Slugs extras da subárvore, procurados antes do registro global. |
| `size` | `number` | — | Tamanho padrão dos `Icon` abaixo. |
| `strokeWidth` | `number` | — | Traço padrão dos `Icon` abaixo. |
| `children` | `ReactNode` | — | Subárvore. |

!!! tip "Registro estável"
    Crie o registro com `createIconRegistry` no nível do módulo, como no exemplo. Um
    objeto novo a cada render recria o contexto e re-renderiza todos os ícones abaixo.

### Utilitários de nome

Todos em `tempest-react-native-sdk/icons`:

| Função | O que faz |
| --- | --- |
| `iconNames` | Lista ordenada dos slugs embutidos. |
| `normalizeIconName(code)` | Apara, põe em minúsculas, troca `_` por `-` e resolve aliases antigos (`" Shopping_Cart"` → `shopping-cart`). |
| `resolveIconAlias(slug)` | Só a resolução de alias (`alert-circle` → `circle-exclamation-point`). |
| `isIconName(value)` | `true` se o slug desenha algo agora (embutido ou registrado com `registerIcons`). |
| `validateIconName(value, message?)` | Para formulários: `undefined` se válido (vazio conta como válido), senão a mensagem (`DEFAULT_ICON_PICKER_MESSAGE`). |
| `fromMaterialSymbol(code, fallback?)` | Converte um nome do Material Symbols (comum em APIs) num slug do lucide; desconhecido vira `fallback` (`MATERIAL_SYMBOL_FALLBACK`). |
| `useIcon(slug)` | Hook que devolve o componente do slug (ou `undefined`) e re-renderiza após `registerIcons`. |

!!! info "Funções de carga existem só por paridade"
    `loadIcon`, `preloadIcons` e `subscribeToIconErrors` existem para manter a API do
    web, onde os ícones vêm da rede. No nativo tudo está no bundle: as duas primeiras
    resolvem na hora e a terceira nunca dispara. `iconStatus(slug)` só responde `'ready'`
    ou `'missing'`.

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
