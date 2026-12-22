# Ícones por slug

O SDK desenha ícones a partir de um **slug do lucide** (`search`, `house`, `shopping-cart`),
o mesmo endereçamento do `tempest-react-sdk` web. Isso deixa você guardar o nome do ícone no
banco, numa planilha ou num CMS e renderizar com um componente só. 🔎

São dois imports:

```tsx
import { Icon, IconPicker } from 'tempest-react-native-sdk/ui';
import { registerIcons, fromMaterialSymbol } from 'tempest-react-native-sdk/icons';
```

- `tempest-react-native-sdk/ui` traz os componentes `Icon` e `IconPicker`.
- `tempest-react-native-sdk/icons` traz o registro, os helpers de nome, a ponte de Material
  Symbols e os tipos.

Os glifos vêm de `@solar-icons/react-native` (estilo *linear*), que é peer **obrigatória** do
SDK, junto com `react-native-svg`. Se você seguiu a [instalação](../installation.md), as duas
já estão no app:

```bash
npx expo install @solar-icons/react-native react-native-svg
```

!!! info "Diferença do web"
    No web o `Icon` mora em `tempest-react-sdk/icons` e alcança os ~2000 ícones do lucide,
    baixados sob demanda em *shards*. No nativo não existe build do lucide no pacote: os
    **217 slugs de `iconNames`** são desenhados com o glifo Solar mais próximo e já vêm no
    bundle. Qualquer outro slug renderiza depois que o app registra um componente para ele
    (`registerIcons` ou `<IconProvider registry>`). Por isso não há plugin do Vite, CLI de
    slugs nem `DynamicIcon` aqui, e `size` é só numérico (nada de `"1em"`).

## O caminho mais curto

```tsx
import { View } from 'react-native';

import { Icon } from 'tempest-react-native-sdk/ui';

export function IconsBasic() {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Icon name="search" size={18} />
      <Icon name="heart" color="#e11d48" />
      <Icon name="settings" accessibilityLabel="Configurações" />
    </View>
  );
}
```

- Sem `size`, o ícone tem `24` dp (ou o `size` do `IconProvider` mais próximo).
- Sem `color`, ele usa `theme.colors.text`, então acompanha claro/escuro sozinho.
- O `name` autocompleta os slugs embutidos, mas aceita qualquer `string`: um nome vindo de
  uma API compila normalmente.

### Props do `Icon`

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `name` | `IconName \| string` | — | Slug do lucide. Exclusivo com `icon`. |
| `icon` | `IconComponent` | — | Componente do ícone, sem lookup. Exclusivo com `name`. |
| `size` | `number` | `size` do provider, depois `24` | Largura e altura em dp. |
| `strokeWidth` | `number` | `strokeWidth` do provider, depois o do glifo | Espessura do traço. |
| `color` | `string` | `theme.colors.text` | Cor do glifo. |
| `fallback` | `ReactNode` | `null` | O que renderizar quando o slug não resolve. |
| `normalize` | `boolean` | `true` | Limpa o `name` antes do lookup (veja abaixo). Ignorado com `icon`. |
| `accessibilityLabel` | `string` | — | Nome acessível. Sem ele o ícone é decorativo e fica oculto do leitor de tela. |
| `testID` | `string` | — | Id para testes. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo repassado ao glifo. |

!!! tip "Acessibilidade"
    Ícone ao lado de um texto é decoração: deixe sem `accessibilityLabel` e o TalkBack /
    VoiceOver pulam ele. Ícone **sozinho** dentro de um botão precisa do rótulo — ou, melhor
    ainda, coloque o `accessibilityLabel` no `Pressable` que o envolve.

## Slug vindo do banco

O caso que justifica o slug: a categoria chega da API com `iconSlug` e você não sabe qual é.

```tsx
import { Text, View } from 'react-native';

import { Icon, Skeleton } from 'tempest-react-native-sdk/ui';

type Category = { id: string; name: string; iconSlug: string };

export function CategoryRow({ category }: { category: Category }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={category.iconSlug} size={20} fallback={<Skeleton width={20} height={20} />} />
      <Text>{category.name}</Text>
    </View>
  );
}
```

Com `normalize` (ligado por padrão), o `Icon` limpa o valor antes de procurar:
`" Shopping_Cart"` vira `shopping-cart` (trim, minúsculas, `_` → `-`) e um slug depreciado do
lucide vira o canônico.

### Nome que não existe

Um slug que não resolve **nunca lança erro**: o `Icon` renderiza o `fallback` (nada, por
padrão) e, em desenvolvimento, avisa **uma vez por slug** no console:

```text
[tempest-react-native-sdk] <Icon name="foguete" /> — no icon for this slug. Use a built-in slug (see `iconNames`) or add one with `registerIcons`.
```

### Slug antigo continua funcionando

O lucide renomeia ícones entre versões. `iconAliases` guarda os 324 nomes depreciados
mapeados para o canônico (`alert-circle` → `circle-exclamation-point`), então um nome gravado
no banco anos atrás continua desenhando.

## Ícone fora do conjunto: `registerIcons`

Precisa de um slug que não está em `iconNames`? Registre um componente para ele, uma vez,
no nível do módulo (o `_layout.tsx` raiz é um bom lugar):

```tsx
import { RocketIcon } from '@solar-icons/react-native/linear/rocket';
import { Pressable, Text } from 'react-native';

import { registerIcons } from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

registerIcons({ rocket: RocketIcon });

export function LaunchButton() {
  return (
    <Pressable accessibilityRole="button" style={{ flexDirection: 'row', gap: 8 }}>
      <Icon name="rocket" />
      <Text>Lançar</Text>
    </Pressable>
  );
}
```

- O registro é global e cumulativo; registrar o mesmo slug de novo troca o componente
  (o último vence).
- Registrar **depois** que a árvore já montou também funciona: todo `Icon` que estava no
  `fallback` re-renderiza.
- Qualquer componente que aceite `IconComponentProps` serve: Solar, `lucide-react-native` ou
  arte sua.

!!! warning "Registre pelo slug canônico"
    O `Icon` normaliza o `name` (incluindo aliases) antes de procurar, mas o `registerIcons`
    grava a chave **como veio**. `registerIcons({ 'alert-circle': X })` nunca é encontrado,
    porque `<Icon name="alert-circle">` procura `circle-exclamation-point`. Use
    `resolveIconAlias` (ou `normalizeIconName`) na chave se ela vier de fora.

!!! tip "Serve também para arte própria"
    A chave não precisa ser um slug do lucide:

    ```tsx
    import { View } from 'react-native';

    import { registerIcons, type IconComponentProps } from 'tempest-react-native-sdk/icons';

    export function MyLogo({ size = 24, color }: IconComponentProps) {
      return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
      );
    }

    registerIcons({ 'minha-marca': MyLogo });
    ```

    Agora `<Icon name="minha-marca" />` funciona, com o mesmo `size` e `color` padrão.

### Já tem o componente na mão? Passe direto

```tsx
import { RocketIcon } from '@solar-icons/react-native/linear/rocket';

import { Icon } from 'tempest-react-native-sdk/ui';

export function DirectIcon() {
  return <Icon icon={RocketIcon} size={32} accessibilityLabel="Foguete" />;
}
```

Sem lookup e sem registro. Existe para a tela que mistura ícone literal com ícone vindo de
dados usar **um** componente nos dois casos — assim os padrões do `IconProvider` valem para
os dois. `name` e `icon` são mutuamente exclusivos: passar os dois é erro de tipo.

## `IconProvider`: escopo de subárvore

O provider serve para o que é **local a uma parte da árvore**: um registro que só aquela
seção enxerga e os padrões de `size` / `strokeWidth`.

```tsx
import { RocketIcon } from '@solar-icons/react-native/linear/rocket';
import type { ReactNode } from 'react';

import { createIconRegistry, IconProvider } from 'tempest-react-native-sdk/icons';

const ADMIN_ICONS = createIconRegistry({ rocket: RocketIcon });

export function AdminSection({ children }: { children: ReactNode }) {
  return (
    <IconProvider registry={ADMIN_ICONS} size={20} strokeWidth={1.5}>
      {children}
    </IconProvider>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `registry` | `IconRegistry` | `{}` | Slugs extras desta subárvore, procurados antes do registro global. |
| `size` | `number` | — | `size` padrão dos `Icon` abaixo. |
| `strokeWidth` | `number` | — | `strokeWidth` padrão dos `Icon` abaixo. |
| `children` | `ReactNode` | — | A subárvore. |

`createIconRegistry` é só uma função de identidade tipada: declare o registro **fora** do
componente. Um objeto novo a cada render muda o valor do contexto e re-renderiza todos os
ícones da seção.

A ordem de resolução de um slug é: `registry` do `IconProvider` mais próximo →
`registerIcons` → conjunto embutido.

## `useIcon`: o componente, sem o `Icon`

Para montar um componente seu que precisa do glifo (um chip, um marcador de mapa), use
`useIcon` com o slug **canônico**. Ele segue a mesma ordem de resolução e re-renderiza quando
algo é registrado depois:

```tsx
import { Text } from 'react-native';

import { normalizeIconName, useIcon, useIconContext } from 'tempest-react-native-sdk/icons';

export function StatusGlyph({ slug, label }: { slug: string; label: string }) {
  const Glyph = useIcon(normalizeIconName(slug));
  const context = useIconContext();
  if (!Glyph) return <Text>{label}</Text>;
  return <Glyph size={context?.size ?? 16} color="#475569" />;
}
```

`useIconContext()` devolve o `IconContextValue` (`registry`, `size`, `strokeWidth`) do
provider mais próximo, ou `null` fora de um.

## Backend que grava Material Symbols

Backends Python/Flutter costumam guardar o ícone de uma categoria como Material Symbol
(`build`, `format_paint`, `electrical_services`). `fromMaterialSymbol` traduz para um slug do
lucide e **sempre** devolve um:

```tsx
import { fromMaterialSymbol } from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

export function ServiceCategory({ iconCode }: { iconCode: string | null }) {
  return <Icon name={fromMaterialSymbol(iconCode)} size={20} />;
}

export function ServiceCategoryCustomFallback({ iconCode }: { iconCode: string | null }) {
  return <Icon name={fromMaterialSymbol(iconCode, 'folder')} size={20} />;
}
```

- Código vazio, `null` ou desconhecido vira o `fallback` (padrão `MATERIAL_SYMBOL_FALLBACK`,
  `circle-question-mark`) — a categoria nunca abre um buraco na grade.
- A entrada passa por trim e minúsculas antes do lookup.
- Todo slug que a tabela `materialToLucide` (~260 códigos) devolve está no conjunto embutido,
  então desenha sem registro. Alguns são aproximações do Solar (`hard-hat`, `construction`,
  `baby`, `trophy`…): registre um componente para o slug se quiser trocar.

!!! warning "`fallback` próprio fora do conjunto"
    Um `fallback` que não está em `iconNames` só desenha depois de registrado.

## Seletor de ícone pronto: `IconPicker`

Um campo de texto com preview ao vivo e sugestões tocáveis — para o admin que cadastra
categorias:

```tsx
import { useState } from 'react';

import { IconPicker } from 'tempest-react-native-sdk/ui';

export function CategoryForm() {
  const [icon, setIcon] = useState('');
  return <IconPicker label="Ícone" value={icon} onChange={setIcon} limit={24} previewSize={24} />;
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | O slug escolhido (sempre canônico). |
| `onChange` | `(slug: string) => void` | — | Chamado com o slug normalizado a cada tecla e ao tocar numa sugestão. |
| `limit` | `number` | `40` | Quantas sugestões mostrar. |
| `previewSize` | `number` | `20` | Tamanho do glifo de preview. |
| `invalidMessage` | `string` | `DEFAULT_ICON_PICKER_MESSAGE` | Mensagem para slug inexistente. |
| `emptyPreview` | `ReactNode` | `null` | O que mostrar no preview enquanto nada válido foi escolhido. |
| demais | `InputProps` | — | Todas as props do `Input` exceto `value`, `onChange`, `onChangeText` e `error`. |

As sugestões e a validação cobrem tudo que desenha ali: `iconNames`, o que foi registrado com
`registerIcons` e o `registry` do `IconProvider` mais próximo.

!!! info "Diferença do web"
    O `<datalist>` do browser vira uma linha horizontal de chips de sugestão, e o slug
    inválido aparece no texto de erro do `Input` (não existe validade de `<form>` no React
    Native).

### Prefere montar o seu?

Os helpers de nome são os mesmos que o `IconPicker` usa:

| Função | O que faz |
| --- | --- |
| `normalizeIconName(code)` | Trim, minúsculas, `_` → `-` e resolve alias: `" Shopping_Cart"` → `shopping-cart`. |
| `resolveIconAlias(slug)` | Só o alias: `alert-circle` → `circle-exclamation-point`; outro slug volta igual. |
| `isIconName(value)` | `true` quando o slug canônico desenha agora (embutido ou registrado com `registerIcons`). |
| `validateIconName(value, message?)` | `undefined` se válido ou vazio; senão a mensagem (`DEFAULT_ICON_PICKER_MESSAGE` por padrão). |

!!! warning "`isIconName` não enxerga o `IconProvider`"
    `isIconName` e `validateIconName` consultam só o registro global e o conjunto embutido.
    Um slug que existe apenas no `registry` de um `IconProvider` é reportado como inválido —
    o `IconPicker` trata esse caso internamente, um seletor seu precisa checar
    `useIconContext()?.registry[slug]` também.

## Lista completa, para consultar no app

`iconNames` é o array ordenado dos slugs embutidos. Uma tela de catálogo:

```tsx
import { FlatList, Text, View } from 'react-native';

import { iconNames } from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

export function IconCatalog() {
  return (
    <FlatList
      data={iconNames}
      keyExtractor={(name) => name}
      numColumns={4}
      renderItem={({ item }) => (
        <View style={{ flex: 1, alignItems: 'center', padding: 12, gap: 4 }}>
          <Icon name={item} size={24} />
          <Text style={{ fontSize: 10 }}>{item}</Text>
        </View>
      )}
    />
  );
}
```

## Funções de paridade (no-op no nativo)

Existem para o código compartilhado com o web compilar igual. Como todo ícone nativo já está
no bundle, elas não fazem trabalho:

| Função | No nativo |
| --- | --- |
| `loadIcon(slug)` | Promise resolvida na hora. |
| `preloadIcons(slugs)` | Promise resolvida na hora. |
| `iconStatus(slug)` | Só `'ready'` ou `'missing'` (nunca `'loading'` / `'error'`). |
| `subscribeToIconErrors(listener)` | Nunca chama o listener; devolve a função de cancelamento. |

`peekIcon(slug)` devolve o componente registrado ou embutido para um slug canônico, sem
normalizar e sem passar pelo `IconProvider`.

## Referência

| Símbolo | Tipo | Descrição |
| --- | --- | --- |
| `BUILT_IN_ICONS` | `Record<BuiltInIconName, () => IconComponent>` | Loaders dos glifos embutidos. |
| `iconNames` | `readonly IconName[]` | Slugs embutidos, ordenados (217). |
| `iconAliases` | `Record<string, string>` | Slug depreciado → canônico (324 entradas). |
| `materialToLucide` | `Record<string, string>` | Material Symbol → slug do lucide. |
| `MATERIAL_SYMBOL_FALLBACK` | `string` | `'circle-question-mark'`. |
| `DEFAULT_ICON_PICKER_MESSAGE` | `string` | `'Ícone inexistente. Use um slug do lucide, em kebab-case.'` |
| `IconName` / `BuiltInIconName` | tipo | União dos slugs embutidos. |
| `IconComponent` | tipo | `ComponentType<IconComponentProps>`. |
| `IconComponentProps` | tipo | `size`, `color`, `strokeWidth`, props de acessibilidade, `testID`, `style`. |
| `IconRegistry` | tipo | `Readonly<Record<string, IconComponent>>`. |
| `IconContextValue` | tipo | `{ registry, size, strokeWidth }`. |
| `IconLoadError` | tipo | `{ slug, error }` — paridade; nunca emitido no nativo. |

## Recap

- `<Icon name="slug" />` (de `/ui`) desenha um slug do lucide com glifo Solar; cor e tamanho
  seguem o tema e o `IconProvider`.
- Slug desconhecido renderiza `fallback` e avisa uma vez em dev — nunca quebra.
- Fora dos 217 embutidos: `registerIcons` (global) ou `<IconProvider registry>` (escopo), com
  a chave canônica.
- `fromMaterialSymbol` traduz o `icon_code` do backend e sempre devolve algo que desenha.
- `IconPicker` é o campo pronto; `normalizeIconName` / `validateIconName` montam o seu.

Veja também: [Primeira tela com /ui](../tutorial/first-screen.md) e
[Tema e tokens](theme-tokens.md).
