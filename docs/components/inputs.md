# Entrada de dados

Controles para coletar dados de quem usa o app: texto, escolhas, números, datas, horários e
até assinatura. Todos vêm de `tempest-react-native-sdk/ui`:

```tsx
import { Input, Select, Switch } from 'tempest-react-native-sdk/ui';
```

O `/ui` não pede nenhuma peer opcional. Ele usa `react-native-svg` (ícones, estrelas,
assinatura), `react-native-gesture-handler` (sliders, assinatura) e `expo-clipboard`, que já
fazem parte das [peers obrigatórias](../installation.md). Os campos com máscara brasileira
(`CPFInput`, `MoneyInput`...) moram em `tempest-react-native-sdk/forms` e estão na página
[Formulários (`/forms`)](../modules/forms.md).

!!! tip "Comece pelas convenções"
    Quase todo campo aceita `label`, `helperText`, `error` e `required` do mesmo jeito.
    Aprenda essas quatro props uma vez e você sabe usar qualquer campo desta página.

## Convenções

- `label` — rótulo acima do campo.
- `helperText` — texto de ajuda abaixo do campo; some quando há `error`.
- `error` — mensagem de erro; pinta a borda de vermelho e substitui o `helperText`.
- `required` — acrescenta o asterisco ao rótulo. É só visual: quem valida é você (ou o
  [`/forms`](../modules/forms.md)). O leitor de tela anuncia o asterisco como
  "obrigatório" / "required", no idioma do app (chave `tempest.label.required`; no `Label`
  avulso, a prop `requiredLabel` troca o texto).
- `size` — `'sm' | 'md' | 'lg'` nos campos de texto, `PinInput` e `StepperInput`.

!!! info "Diferença do web"
    O React Native não tem DOM, então os nomes mudam de forma previsível:

    - `onChange(event)` vira `onChangeText(texto)` nos campos de texto e `onChange(valor)`
      nos demais (o valor chega pronto, sem `event.target`).
    - `className` vira `style`; `wrapperClassName` vira `containerStyle` em todos os
      campos (o `DatePicker` ainda aceita o antigo `wrapperStyle`, obsoleto).
    - `id` vira `nativeID`; não existe `<form>` nem `name` enviado em `FormData`.
    - Listas (`Select`, `Combobox`, `MultiSelect`) abrem uma *bottom sheet* no Android e
      no iOS e um popup ancorado no web.

## Campos de texto

### `Input`

Texto de uma linha. Aceita todas as props do `TextInput` do React Native (`keyboardType`,
`autoCapitalize`, `secureTextEntry`, `maxLength`...), mais o rótulo, a ajuda, o erro e
ícones dentro da borda.

```tsx
import { useState } from 'react';
import { Icon, Input } from 'tempest-react-native-sdk/ui';

export function EmailField() {
  const [email, setEmail] = useState('');
  return (
    <Input
      label="E-mail"
      placeholder="voce@empresa.com"
      keyboardType="email-address"
      autoCapitalize="none"
      leftIcon={<Icon name="mail" size={18} />}
      value={email}
      onChangeText={setEmail}
      error={email && !email.includes('@') ? 'E-mail inválido' : undefined}
      helperText="Usamos só para recuperar a senha"
      required
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `label` | `string` | — | Rótulo acima do campo. |
| `helperText` | `string` | — | Ajuda abaixo do campo; some quando há `error`. |
| `error` | `string` | — | Mensagem de erro; borda vermelha. |
| `required` | `boolean` | `false` | Asterisco no rótulo. |
| `leftIcon` / `rightIcon` | `ReactNode` | — | Adorno dentro da borda, antes/depois do texto. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Altura, padding e fonte. |
| `disabled` | `boolean` | `false` | Desabilita e esmaece o campo (sinônimo de `editable={false}`, o nome do web). |
| `editable` | `boolean` | `true` | `false` desabilita e esmaece o campo. |
| `containerStyle` | `StyleProp<ViewStyle>` | — | Estilo do wrapper externo. |
| `ref` | `Ref<TextInput>` | — | Aponta para o `TextInput` interno (`ref.current.focus()`). |
| ... | `TextInputProps` | — | Todas as props do `TextInput`. |

Acessibilidade: como o `Textarea` e o `PasswordInput`, o `Input` dá ao `TextInput` o
`label` como `accessibilityLabel` e o `error` (senão o `helperText`) como
`accessibilityHint`, e marca `disabled` no `accessibilityState`. `accessibilityLabel` e
`accessibilityHint` explícitos vencem.

!!! note "Nomes antigos"
    `hint`, `leftSlot` e `rightSlot` ainda funcionam como aliases obsoletos de
    `helperText`, `leftIcon` e `rightIcon`. Quando os dois nomes vêm juntos, o nome do web
    ganha.

### `Textarea`

Texto de várias linhas, com a mesma API do `Input` para rótulo, ajuda e erro (sem ícones).
`rows` define as linhas visíveis e a altura mínima.

```tsx
import { useState } from 'react';
import { Textarea } from 'tempest-react-native-sdk/ui';

export function NotesField() {
  const [notes, setNotes] = useState('');
  return (
    <Textarea
      label="Observações"
      rows={4}
      value={notes}
      onChangeText={setNotes}
      maxLength={500}
      helperText={`${notes.length}/500`}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `rows` | `number` | `3` | Linhas visíveis (`numberOfLines` e altura mínima). |
| `disabled` | `boolean` | `false` | Alias de `editable={false}`. |
| `label`, `helperText`, `error`, `required`, `containerStyle`, `ref` | — | — | Iguais ao `Input`. |

O erro é anunciado pelo leitor de tela (`accessibilityHint`) e o rótulo vira o nome
acessível do campo.

### `PasswordInput`

Campo de senha com botão de mostrar/esconder e, opcionalmente, um medidor de força.

```tsx
import { useState } from 'react';
import { estimatePasswordStrength, PasswordInput } from 'tempest-react-native-sdk/ui';

export function NewPasswordField() {
  const [password, setPassword] = useState('');
  return (
    <PasswordInput
      label="Nova senha"
      value={password}
      onChangeText={setPassword}
      showStrength
      error={password && estimatePasswordStrength(password) < 2 ? 'Senha fraca demais' : undefined}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `showStrength` | `boolean` | `false` | Mostra o medidor de força abaixo do campo. |
| `strength` | `0 \| 1 \| 2 \| 3 \| 4` | calculada | Força fixa, no lugar do cálculo automático. |
| `strengthLabels` | tupla de 5 `string` | `tempest.password.strength0`–`4` (`Muito fraca` … `Excelente`) | Rótulos por nível. |
| `toggleLabels` | `{ show: string; hide: string }` | `tempest.password.show` / `.hide` (`Mostrar senha` / `Esconder senha`) | Nome acessível do botão do olho. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `disabled` | `boolean` | `false` | Desabilita o campo e o botão. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho. |
| `label`, `helperText`, `error`, `required`, `containerStyle`, `ref` | — | — | Iguais ao `Input`. |

`estimatePasswordStrength(senha)` é a mesma heurística do web: um ponto para cada critério
(8+ caracteres, 12+ caracteres, maiúsculas e minúsculas, dígito, símbolo), limitado a `4`.
Use-a para validar no envio com o mesmo critério que o medidor mostra.

### `PinInput`

Código de verificação (OTP) em células separadas. Colar o código inteiro preenche todas as
células; `onComplete` dispara quando a última é preenchida.

```tsx
import { useState } from 'react';
import { PinInput } from 'tempest-react-native-sdk/ui';

export function OtpField() {
  const [code, setCode] = useState('');
  return (
    <PinInput
      label="Código de verificação"
      length={6}
      value={code}
      onChange={setCode}
      onComplete={(value) => console.log('verificar', value)}
      helperText="Enviamos o código por SMS"
      autoFocus
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `length` | `number` | `6` | Número de células. |
| `type` | `'numeric' \| 'alphanumeric'` | `'numeric'` | Caracteres aceitos. |
| `value` / `defaultValue` | `string` | — | Controlado / não controlado. |
| `onChange` | `(value: string) => void` | — | Valor concatenado a cada mudança. |
| `onComplete` | `(value: string) => void` | — | Ao preencher a última célula. |
| `masked` | `boolean` | `false` | Esconde os caracteres. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho das células. |
| `disabled`, `autoFocus` | `boolean` | `false` | Desabilita / foca a primeira célula ao montar. |
| `label`, `helperText`, `error` | `string` | — | Rótulo, ajuda e erro. |

### `SearchBar`

Campo de busca com lupa e botão de limpar (`tempest.searchBar.clear`, `Limpar busca`), que aparece enquanto há
texto. É sempre controlado: passe `value` e `onChange`.

```tsx
import { useState } from 'react';
import { SearchBar } from 'tempest-react-native-sdk/ui';

export function ProductSearch() {
  const [query, setQuery] = useState('');
  return (
    <SearchBar
      value={query}
      onChange={setQuery}
      onClear={() => console.log('busca limpa')}
      placeholder="Buscar produtos"
      fullWidth
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | Texto atual (obrigatório). |
| `onChange` | `(value: string) => void` | — | Novo texto (substitui `onChangeText`). |
| `onClear` | `() => void` | — | Depois que o botão de limpar esvazia o campo. |
| `fullWidth` | `boolean` | `false` | Ocupa a largura toda (sem o limite de 360 pt). |
| `placeholder` | `string` | `tempest.searchBar.placeholder` (`'Buscar...'`) | Texto do campo vazio. Sem ele, o campo se chama `tempest.searchBar.label` (`Buscar`). |
| `clearLabel` | `string` | `tempest.searchBar.clear` (`'Limpar busca'`) | Nome do botão de limpar. Adição nativa. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos textos embutidos. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `containerStyle` | `StyleProp<ViewStyle>` | — | Estilo do wrapper externo. |

!!! tip "Debounce"
    Para buscar no servidor enquanto a pessoa digita, combine com `useDebounce` de
    `tempest-react-native-sdk/hooks` em vez de disparar uma requisição por tecla.

### `ChipInput`

Vários valores num campo só: digite e confirme (Enter ou vírgula) para virar um *chip*.
Backspace no campo vazio remove o último; sair do campo confirma o rascunho.

```tsx
import { useState } from 'react';
import { ChipInput } from 'tempest-react-native-sdk/ui';

export function TagsField() {
  const [tags, setTags] = useState<string[]>(['urgente']);
  return <ChipInput label="Tags" placeholder="Digite e confirme" value={tags} onChange={setTags} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string[]` | — | Chips atuais (obrigatório). |
| `onChange` | `(next: string[]) => void` | — | Nova lista. |
| `commitKeys` | `string[]` | Enter, `,`, Tab | Teclas que confirmam o rascunho. |
| `normalize` | `boolean` | `true` | Minúsculas, `trim` e sem duplicados. |
| `aria-label` | `string` | — | Nome acessível quando não há `label`. |
| `label`, `placeholder`, `helperText`, `error`, `disabled` | — | — | Como nos outros campos. |

!!! info "Diferença do web"
    No Android e no iOS, Enter confirma por `onSubmitEditing` (o teclado não fecha) e
    teclas de um caractere, como `,`, confirmam assim que digitadas — colar `a, b` cria dois
    chips. `Tab` não existe no teclado virtual.

!!! warning "`normalize` muda o texto"
    Com o default `normalize`, `"São Paulo"` vira `"são paulo"`. Para nomes próprios, passe
    `normalize={false}`.

## Listas de opções

### `Select`

Escolha única numa lista. Três variantes: `'field'` (default, com rótulo, ajuda e erro),
`'chip'` (só o controle, para uma linha de configurações) e `'bare'` (o mecanismo sem
borda, fundo nem altura, para um visual próprio).

```tsx
import { useState } from 'react';
import { Select, toOptions } from 'tempest-react-native-sdk/ui';

const UFS = { SP: 'São Paulo', RJ: 'Rio de Janeiro', MG: 'Minas Gerais' };

export function StateField() {
  const [uf, setUf] = useState('');
  return (
    <Select
      label="Estado"
      placeholder="Selecione o estado"
      options={toOptions(UFS)}
      value={uf}
      onChange={setUf}
      required
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `options` | `SelectOption[]` | — | `{ value: string \| number; label: string; disabled?: boolean }`. |
| `value` / `defaultValue` | `string \| number` | `''` com placeholder, senão a 1ª opção | Controlado / não controlado. |
| `onChange` | `(value: string) => void` | — | Valor escolhido, **sempre como string**. |
| `placeholder` | `string` | — | Texto enquanto o valor é `''`. |
| `clearable` | `boolean` | `false` | Mantém uma entrada que volta para `''`. |
| `variant` | `'field' \| 'chip' \| 'bare'` | `'field'` | Vestimenta do controle. |
| `caretIcon` | `ReactNode` | chevron do SDK | Substitui a seta. |
| `label`, `helperText`, `error` | `string` | — | Só na variante `'field'`. |
| `required`, `disabled` | `boolean` | `false` | Asterisco / desabilita. |
| `aria-label` | `string` | — | Obrigatório nas variantes `'chip'` e `'bare'`. |
| `containerStyle` / `style` | `StyleProp<ViewStyle>` | — | Wrapper externo / controle. |

!!! info "Diferença do web"
    Não há filhos `<option>`: passe `options`. Um `value` controlado que não casa com
    nenhuma opção mostra o placeholder, em vez de cair na primeira opção como o HTML faz.

**Placeholder e campo opcional.** Sem `clearable`, o placeholder não é uma entrada da lista
e não pode ser escolhido de novo — certo para campo obrigatório. Num campo opcional,
`clearable` deixa a pessoa voltar ao vazio.

**Variante `chip`.** Feita para o lado direito de uma linha de ajustes. Como não tem rótulo
visível, o `aria-label` é obrigatório (o TypeScript cobra):

```tsx
import { useState } from 'react';
import { Select } from 'tempest-react-native-sdk/ui';

export function LanguageChip() {
  const [lang, setLang] = useState('pt-BR');
  return (
    <Select
      variant="chip"
      aria-label="Idioma"
      value={lang}
      onChange={setLang}
      options={[
        { value: 'pt-BR', label: 'Português' },
        { value: 'en', label: 'English' },
      ]}
    />
  );
}
```

#### Opções a partir de um mapa: `toOptions`, `withAllOption`, `withEmptyOption`

- `toOptions(mapa)` transforma um `Record<string, string>` ou um `Map` em
  `{ value, label }[]` (o `value` vira string).
- `withAllOption(opções, rótulo?)` põe na frente a entrada "Todos" com valor
  `ALL_OPTION_VALUE` (`'all'`) — típico de filtro.
- `withEmptyOption(opções, rótulo?)` põe na frente a entrada vazia (`''`,
  `'— Não definido —'`) — típico de campo anulável.
- `useOptionLabels()` devolve `{ all, empty }`, os rótulos dessas duas entradas.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { Select, toOptions, useOptionLabels, withAllOption, withEmptyOption } from 'tempest-react-native-sdk/ui';

const STATUS = { open: 'Aberta', done: 'Concluída' };

export function StatusFilter() {
  const labels = useOptionLabels();
  const [status, setStatus] = useState('all');
  const [owner, setOwner] = useState('');
  return (
    <View style={{ gap: 12 }}>
      <Select
        label="Status"
        value={status}
        onChange={setStatus}
        options={withAllOption(toOptions(STATUS), labels.all)}
      />
      <Select
        label="Responsável"
        value={owner}
        onChange={setOwner}
        options={withEmptyOption([{ value: 'ana', label: 'Ana' }], labels.empty)}
      />
    </View>
  );
}
```

!!! note "Rótulos no idioma do provider"
    `useOptionLabels()` lê `tempest.select.all` e `tempest.select.empty` do catálogo do
    `I18nProvider`; sem a chave, responde com a tabela do SDK no idioma do provider
    (`'Todos'` / `'— Não definido —'` em pt-BR, `'All'` / `'— Not set —'` em inglês).
    `useOptionLabels('en')` força a tabela inglesa. `withAllOption`/`withEmptyOption`
    chamadas sem rótulo continuam em pt-BR: passe `labels.all` / `labels.empty`.

!!! tip "Variante nativa no iOS"
    `tempest-react-native-sdk/ios` exporta um `Select` com o picker SwiftUI de verdade
    (`presentation`: `'menu' | 'segmented' | 'wheel' | 'inline'`) e a mesma API. Ele só
    funciona no iOS; veja o [contrato de plataforma](../advanced/platform-contract.md).

### `Combobox`

Campo com busca para listas longas. No web, você digita no próprio campo e a lista filtra
embaixo; no Android e no iOS, tocar no campo abre uma *bottom sheet* com caixa de busca. O
filtro padrão ignora maiúsculas e acentos.

```tsx
import { useState } from 'react';
import { Combobox } from 'tempest-react-native-sdk/ui';

const CITIES = [
  { value: 'sp', label: 'São Paulo' },
  { value: 'bh', label: 'Belo Horizonte' },
  { value: 'poa', label: 'Porto Alegre' },
];

export function CityField() {
  const [city, setCity] = useState('');
  return (
    <Combobox
      label="Cidade"
      placeholder="Digite para buscar"
      options={CITIES}
      value={city}
      onChange={setCity}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `options` | `ComboboxOption<V>[]` | — | `{ value: V; label: string; disabled?: boolean }`, com `V` = `string` (padrão) ou `number`, como no `Select`. |
| `value` | `V \| ''` | — | Valor escolhido (sempre controlado); `''` mostra o placeholder. |
| `onChange` | `(value: V) => void` | — | Ao escolher uma opção; recebe o `value` da opção, com o tipo dela. |
| `filter` | `(option, query) => boolean` | substring sem acento | Filtro próprio. |
| `emptyMessage` | `string` | `tempest.picker.empty` (`'Nenhuma opção encontrada'`) | Texto sem resultado; `''` esconde. |
| `portal` | `boolean` | `true` | Só no web: lista num portal com `position: fixed`. |
| `placeholder` | `string` | `tempest.picker.placeholder` (`'Selecione'`) | Texto do campo vazio. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos textos embutidos (`tempest.picker.*`, incluindo busca e fechar da folha nativa). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `label`, `helperText`, `error`, `required`, `disabled` | — | — | Como nos outros campos. |

### `MultiSelect`

Como o `Combobox`, mas com vários valores. `maxItems` limita quantos podem ser escolhidos.

```tsx
import { useState } from 'react';
import { MultiSelect } from 'tempest-react-native-sdk/ui';

export function SkillsField() {
  const [skills, setSkills] = useState<string[]>([]);
  return (
    <MultiSelect
      label="Habilidades"
      placeholder="Escolha até 3"
      maxItems={3}
      options={[
        { value: 'ts', label: 'TypeScript' },
        { value: 'py', label: 'Python' },
        { value: 'go', label: 'Go' },
        { value: 'rs', label: 'Rust' },
      ]}
      value={skills}
      onChange={setSkills}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `V[]` | — | Valores escolhidos (sempre controlado); `V` = `string` (padrão) ou `number`. |
| `onChange` | `(value: V[]) => void` | — | Nova lista. |
| `maxItems` | `number` | — | Limite de itens. |
| `options`, `filter`, `emptyMessage`, `portal`, `placeholder`, `locale` | — | — | Iguais ao `Combobox`. Os chips se chamam `tempest.picker.remove` (`Remover {label}`). |
| `label`, `helperText`, `error`, `required`, `disabled` | — | — | Como nos outros campos. |

!!! info "Valores numéricos"
    `Combobox` e `MultiSelect` aceitam opções com `value` numérico, como o `Select`: o tipo
    é inferido das `options`, e o `onChange` devolve o número. O web aceita só `string`.

## Escolhas e alternâncias

### `Checkbox`

Caixa de seleção com rótulo e descrição. Suporta o estado intermediário (`indeterminate`).
Funciona controlado (`checked` + `onChange`) ou não controlado (`defaultChecked`).

```tsx
import { useState } from 'react';
import { Checkbox } from 'tempest-react-native-sdk/ui';

export function TermsCheckbox() {
  const [accepted, setAccepted] = useState(false);
  return (
    <Checkbox
      label="Li e aceito os termos"
      description="Você pode revogar quando quiser em Ajustes."
      checked={accepted}
      onChange={setAccepted}
    />
  );
}
```

O estado intermediário serve para o "selecionar todos" de uma lista parcialmente marcada:

```tsx
import { useState } from 'react';
import { Checkbox } from 'tempest-react-native-sdk/ui';

export function SelectAll() {
  const [selected, setSelected] = useState<string[]>(['a']);
  const all = ['a', 'b', 'c'];
  const some = selected.length > 0 && selected.length < all.length;
  return (
    <Checkbox
      label="Selecionar todos"
      checked={selected.length === all.length}
      indeterminate={some}
      onChange={(checked) => setSelected(checked ? all : [])}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `checked` / `defaultChecked` | `boolean` | — / `false` | Controlado / não controlado. |
| `onChange` | `(checked: boolean) => void` | — | Próximo estado. |
| `indeterminate` | `boolean` | `false` | Desenha o traço, qualquer que seja `checked`. |
| `label` / `description` | `ReactNode` | — | Texto principal / secundário. |
| `disabled` | `boolean` | `false` | Bloqueia e esmaece. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo da linha. |

Acessibilidade: `role="checkbox"` com `aria-checked` (`"mixed"` no estado intermediário).
No web, a barra de espaço alterna como num `<input>`.

### `Radio` / `RadioGroup`

Uma opção entre poucas, todas visíveis. Dentro de um `RadioGroup`, o grupo controla a
seleção; fora dele, cada `Radio` é controlado por `checked`.

```tsx
import { useState } from 'react';
import { Radio, RadioGroup } from 'tempest-react-native-sdk/ui';

export function PlanField() {
  const [plan, setPlan] = useState('monthly');
  return (
    <RadioGroup value={plan} onChange={setPlan} accessibilityLabel="Plano">
      <Radio value="monthly" label="Mensal" description="R$ 29,90 por mês" />
      <Radio value="yearly" label="Anual" description="R$ 299,00 por ano" />
      <Radio value="lifetime" label="Vitalício" disabled />
    </RadioGroup>
  );
}
```

| Prop (`RadioGroup`) | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` / `defaultValue` | `string` | — | Controlado / não controlado. |
| `onChange` | `(value: string) => void` | — | Valor escolhido. |
| `horizontal` | `boolean` | `false` | Em linha em vez de coluna. |
| `disabled` | `boolean` | `false` | Desabilita todos. |
| `accessibilityLabel` | `string` | — | Nome do grupo para o leitor de tela. |
| `name` | `string` | gerado | Nome do grupo (só metadado). |

| Prop (`Radio`) | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | Identifica o radio no grupo (obrigatório). |
| `label` / `description` | `ReactNode` | — | Texto principal / secundário. |
| `checked` | `boolean` | — | Só fora de um grupo. |
| `onChange` | `(value: string) => void` | — | Só fora de um grupo. |
| `disabled` | `boolean` | `false` | Desabilita este radio. |

!!! info "Diferença do web"
    Dentro de um grupo, basta o grupo **ou** o radio estar desabilitado para o radio ficar
    desabilitado (no web, `disabled={false}` no grupo reabilita um radio). No web, cada
    radio é uma parada de Tab: a navegação por setas dentro do grupo não existe.

### `Switch`

Liga/desliga com o mesmo visual em Android, iOS e web (desenhado com views, não com o
`Switch` da plataforma).

```tsx
import { useState } from 'react';
import { Switch } from 'tempest-react-native-sdk/ui';

export function NotificationsSwitch() {
  const [enabled, setEnabled] = useState(true);
  return <Switch label="Notificações por e-mail" checked={enabled} onChange={setEnabled} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `checked` / `defaultChecked` | `boolean` | — / `false` | Controlado / não controlado. |
| `onChange` | `(checked: boolean) => void` | — | Próximo estado. |
| `label` | `ReactNode` | — | Texto ao lado do trilho. |
| `disabled` | `boolean` | `false` | Bloqueia e esmaece. |

!!! tip "Variante nativa no iOS"
    Quer o UISwitch de verdade, com háptico e o comportamento do VoiceOver? Use o `Switch`
    de `tempest-react-native-sdk/ios` (mesma API, só iOS). Veja
    [APIs de plataforma](../tutorial/platform-apis.md).

## Números

### `Slider`

Um polegar: toque no trilho para pular, arraste para ajustar. O valor é arredondado para
`step` e limitado a `[min, max]`; `onChange` só dispara quando o valor muda de fato.

```tsx
import { useState } from 'react';
import { Slider } from 'tempest-react-native-sdk/ui';

export function VolumeSlider() {
  const [volume, setVolume] = useState(40);
  return (
    <Slider
      label="Volume"
      value={volume}
      onChange={setVolume}
      step={5}
      formatValue={(value) => `${value}%`}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `number` | — | Valor atual (controlado). |
| `onChange` | `(value: number) => void` | — | Novo valor. |
| `min` / `max` | `number` | `0` / `100` | Limites. |
| `step` | `number` | `1` | Passo, contado a partir de `min`. |
| `formatValue` | `(value: number) => string` | número cru | Texto do badge e do valor anunciado. |
| `label` / `helperText` | `string` | — | Rótulo e ajuda. |
| `error` | `string` | — | Erro abaixo da trilha: substitui o `helperText`, pinta o rótulo e vira a dica de acessibilidade do polegar. |
| `required` | `boolean` | `false` | Asterisco no rótulo. |
| `aria-label` | `string` | — | Nome acessível; vence `label`. |
| `disabled` | `boolean` | `false` | Bloqueia toque, teclas e ações de acessibilidade. |

!!! info "Acessibilidade"
    No Android e no iOS, o leitor de tela ajusta com as ações `increment`/`decrement`. No
    web, é um `role="slider"` que responde a setas, PageUp/PageDown e Home/End.

!!! warning "Dentro de `ScrollView`"
    O arraste usa `react-native-gesture-handler`, então o app precisa estar dentro de um
    `GestureHandlerRootView` — o `TempestProvider` já faz isso.

### `RangeSlider`

Dois polegares para uma faixa `[mín, máx]`. O polegar mais próximo do toque se move, e os
dois nunca se cruzam.

```tsx
import { useState } from 'react';
import { RangeSlider, type RangeValue } from 'tempest-react-native-sdk/ui';

export function PriceRange() {
  const [range, setRange] = useState<RangeValue>([100, 800]);
  return (
    <RangeSlider
      label="Faixa de preço"
      min={0}
      max={1000}
      step={50}
      value={range}
      onChange={setRange}
      formatValue={([low, high]) => `R$ ${low} – R$ ${high}`}
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `RangeValue` (`[number, number]`) | — | Par atual (controlado). |
| `onChange` | `(value: RangeValue) => void` | — | Novo par. |
| `formatValue` | `(value: RangeValue) => string` | `low – high` | Texto do badge. |
| `min`, `max`, `step`, `label`, `helperText`, `error`, `required`, `aria-label`, `disabled` | — | — | Iguais ao `Slider` (o `error` vira a dica dos dois polegares). |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos nomes dos polegares. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |

Cada polegar é um elemento ajustável próprio, anunciado como `"<rótulo> (mínimo)"` e
`"<rótulo> (máximo)"` (`tempest.rangeSlider.namedMin` / `.namedMax`; sem rótulo,
`tempest.rangeSlider.min` / `.max`).

### `StepperInput`

Botões − e + em volta de um número, comum em quantidade de carrinho. Cada botão se
desabilita no seu limite, e o novo número é anunciado depois de cada toque.

```tsx
import { useState } from 'react';
import { StepperInput } from 'tempest-react-native-sdk/ui';

export function QuantityField() {
  const [qty, setQty] = useState(1);
  return <StepperInput label="Quantidade" value={qty} onChange={setQty} min={1} max={10} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `number` | — | Valor atual (controlado). |
| `onChange` | `(value: number) => void` | — | Novo valor, já limitado. |
| `min` / `max` | `number` | `0` / `Infinity` | Limites. |
| `step` | `number` | `1` | Incremento por toque. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Tamanho. |
| `formatValue` | `(value: number) => string` | — | Formata o número exibido (mesmo nome do `Slider`). |
| `format` | `(value: number) => string` | — | Obsoleto: use `formatValue`. É o nome do web; `formatValue` vence se os dois vierem. |
| `labels` | `{ decrement?: string; increment?: string }` | `tempest.stepper.decrement` / `.increment` (`Diminuir` / `Aumentar`) | Nomes acessíveis dos botões. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos nomes dos botões. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `label` | `ReactNode` | — | Rótulo acima. |
| `disabled` | `boolean` | `false` | Desabilita tudo. |

!!! info "Diferença do web"
    O nativo arredonda `value + step` para a precisão de `value` e `step` antes de limitar,
    então `0.1 + 0.2` dá `0.3` (o web emite a soma crua e pode derivar).

### `RatingStars`

Avaliação por estrelas. `readonly` mostra uma nota sem deixar mudar; `disabled` é um
controle indisponível (esmaecido e anunciado como desabilitado).

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { RatingStars } from 'tempest-react-native-sdk/ui';

export function ReviewStars() {
  const [stars, setStars] = useState(0);
  return (
    <View style={{ gap: 8 }}>
      <RatingStars value={stars} onChange={setStars} label="Sua avaliação" size="lg" />
      <RatingStars value={4.5} readonly />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `number` | — | Nota (`0` = nenhuma). |
| `max` | `number` | `5` | Total de estrelas. |
| `onChange` | `(value: number) => void` | — | Ao tocar numa estrela. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 16, 20 ou 28 pt. |
| `readonly` | `boolean` | `false` | Ignora toques, sem esmaecer. |
| `disabled` | `boolean` | `false` | Esmaece e bloqueia. |
| `label` | `string` | `'Avaliação'` | Nome acessível do grupo. |
| `getStarLabel` | `(count: number) => string` | `"n estrela(s)"` | Nome de cada estrela. |

## Datas e horários

Os pickers de `/ui` são JavaScript puro e têm o mesmo visual em todas as plataformas. Os
pickers do sistema (roda do iOS, Material 3 do Android) ficam em `/ios` (`DatePicker`) e
`/android` (`MaterialDatePicker`), com a mesma API de string.

### `Calendar`

Grade de um mês, para escolher um dia. Controlado (`value`, que aceita `null` para "sem
seleção") ou não controlado (`defaultValue`).

```tsx
import { useState } from 'react';
import { Calendar } from 'tempest-react-native-sdk/ui';

export function AgendaCalendar() {
  const [day, setDay] = useState<Date | null>(new Date());
  return <Calendar value={day} onChange={setDay} weekStartsOn={1} minDate={new Date()} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` / `defaultValue` | `Date \| null` / `Date` | — | Controlado / não controlado. |
| `onChange` | `(date: Date) => void` | — | Dia escolhido. |
| `month` / `onMonthChange` | `Date` / `(month: Date) => void` | — | Mês visível controlado. |
| `minDate` / `maxDate` | `Date` | — | Limites inclusivos. |
| `weekStartsOn` | `0 \| 1` | `0` | Domingo ou segunda. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Nomes de dia e mês (`Intl`) e os botões `tempest.calendar.previous` / `.next`. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |

### `DatePicker`

Campo que abre um diálogo com calendário, grade de meses e/ou seletor de hora. O valor é
uma **string** no formato do `<input type>` do HTML, então o mesmo estado serve para o web.

| `mode` | Formato do `value` |
| --- | --- |
| `'date'` (default) | `YYYY-MM-DD` |
| `'datetime-local'` | `YYYY-MM-DDTHH:MM` |
| `'time'` | `HH:MM` |
| `'month'` | `YYYY-MM` |

```tsx
import { useState } from 'react';
import { DatePicker } from 'tempest-react-native-sdk/ui';

export function BirthField() {
  const [birth, setBirth] = useState('');
  return (
    <DatePicker
      label="Data de nascimento"
      value={birth}
      onChange={setBirth}
      max="2026-12-31"
      placeholder="dd/mm/aaaa"
    />
  );
}
```

Escolher um dia (ou mês) confirma e fecha. Nos modos com hora, cada escolha confirma e o
diálogo fecha em **Concluir**. **Limpar** emite `''`.

```tsx
import { useState } from 'react';
import { DatePicker } from 'tempest-react-native-sdk/ui';

export function MeetingField() {
  const [when, setWhen] = useState('');
  return <DatePicker label="Reunião" mode="datetime-local" value={when} onChange={setWhen} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | Valor no formato do `mode`, ou `''`. |
| `onChange` | `(value: string) => void` | — | Novo valor. |
| `mode` | `'date' \| 'datetime-local' \| 'time' \| 'month'` | `'date'` | O que escolher. |
| `min` / `max` | `string` | — | `YYYY-MM-DD` (ou `YYYY-MM` no modo `month`). |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Formato exibido e rótulos (`tempest.datePicker.*`, mais os do `Calendar` e do `TimePicker`, que recebem a prop crua e assim também leem o catálogo). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `placeholder` | `string` | `tempest.datePicker.placeholder` (`'Selecionar'`) | Texto do campo vazio. |
| `disabled` | `boolean` | `false` | Desabilita. |
| `label`, `helperText`, `error` | `string` | — | Rótulo, ajuda e erro. |
| `containerStyle` | `StyleProp<ViewStyle>` | — | Estilo do wrapper (web `wrapperClassName`), mesmo nome do `Input` e do `Select`. |
| `wrapperStyle` | `StyleProp<ViewStyle>` | — | Obsoleto: use `containerStyle`. |

!!! warning "`min`/`max` só limitam data e mês"
    Nos modos `time` e `datetime-local`, `min` e `max` não restringem a hora.

### `DateRangePicker`

Calendário inline para escolher um período, com atalhos opcionais e hora de início e fim.

```tsx
import { useState } from 'react';
import { DateRangePicker, RELATIVE_RANGE_PRESETS, type DateRange } from 'tempest-react-native-sdk/ui';

export function PeriodFilter() {
  const [range, setRange] = useState<DateRange>({ start: null, end: null });
  const [preset, setPreset] = useState<string | null>(null);
  return (
    <DateRangePicker
      value={range}
      onChange={(next, detail) => {
        setRange(next);
        setPreset(detail.preset);
      }}
      presets={RELATIVE_RANGE_PRESETS}
      preset={preset}
      numberOfMonths={1}
      withTime
    />
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `DateRange` (`{ start: Date \| null; end: Date \| null }`) | — | Período (controlado). |
| `onChange` | `(range, detail: { preset: string \| null }) => void` | — | `preset` é `null` em escolha manual. |
| `numberOfMonths` | `number` | `2` | Quantas grades de mês. |
| `defaultMonth` | `Date` | início do período ou hoje | Mês visível inicial. |
| `minDate` / `maxDate` | `Date` | — | Limites. |
| `weekStartsOn` | `0 \| 1` | `0` | Domingo ou segunda. |
| `presets` | `readonly DateRangePreset[]` | — | Botões de atalho. |
| `preset` | `string \| null` | — | Id do atalho ativo (para destacar). |
| `withTime` | `boolean` | `false` | Seletores de hora e minuto. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Nomes, atalhos (`tempest.dateRange.*`), horas e botões de mês (`tempest.calendar.*`). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |

!!! tip "Dois meses num celular"
    O default `numberOfMonths={2}` empilha duas grades. Numa tela de celular, `1` costuma
    caber melhor.

Um `DateRangePreset` guarda uma **função** (`range(now)`), não datas: o período é calculado
no toque, então uma tela aberta há horas não filtra pelo instante em que carregou.
`RELATIVE_RANGE_PRESETS` traz `1h`, `24h`, `7d` e `30d`; os rótulos vêm das chaves de i18n
em `PRESET_LABEL_KEYS`. Para restaurar um id salvo (na URL ou no storage), use
`resolveDateRangePreset`, que devolve `null` para id desconhecido em vez de lançar:

```tsx
import { RELATIVE_RANGE_PRESETS, resolveDateRangePreset } from 'tempest-react-native-sdk/ui';

export function restoreRange(savedId: string | null) {
  return resolveDateRangePreset(RELATIVE_RANGE_PRESETS, savedId);
}
```

O passo a passo com URL está no tutorial de [Formulários](../tutorial/forms.md).

### `TimePicker`

Seletor de hora inline com colunas de horas e minutos (e AM/PM com `use12Hours`). Sempre
emite `"HH:MM"` em 24 h.

```tsx
import { useState } from 'react';
import { TimePicker } from 'tempest-react-native-sdk/ui';

export function OpeningTime() {
  const [time, setTime] = useState('09:00');
  return <TimePicker label="Abre às" value={time} onChange={setTime} minuteStep={15} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `string` | — | `"HH:MM"` em 24 h, ou `''`. |
| `onChange` | `(value: string) => void` | — | Nova hora. |
| `minuteStep` | `number` | `5` | Granularidade dos minutos. |
| `use12Hours` | `boolean` | `false` | Coluna 1–12 e AM/PM (ainda emite 24 h). |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Rótulos das colunas (`tempest.timePicker.*`). Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `label`, `helperText`, `disabled` | — | — | Rótulo, ajuda e desabilitado. |
| `error` | `string` | — | Erro abaixo das colunas: substitui o `helperText`, pinta o rótulo e vira a dica de acessibilidade das colunas. |
| `required` | `boolean` | `false` | Asterisco no rótulo. |

## Outros campos

### `SignaturePad`

Captura de assinatura — o "assine aqui" de um comprovante de entrega. Os traços viram
caminhos SVG, então `undo` refaz o resto e a exportação continua vetorial.

```tsx
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Button, SignaturePad, type SignaturePadHandle } from 'tempest-react-native-sdk/ui';

export function DeliveryReceipt() {
  const pad = useRef<SignaturePadHandle>(null);
  const [empty, setEmpty] = useState(true);
  return (
    <View style={{ gap: 12 }}>
      <SignaturePad ref={pad} label="Assinatura do cliente" height={180} onEmptyChange={setEmpty} />
      <Button
        label="Enviar comprovante"
        disabled={empty}
        onPress={() => {
          const svg = pad.current?.toSVG();
          console.log(svg);
        }}
      />
    </View>
  );
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `width` | `number` | largura disponível | Largura da superfície. |
| `height` | `number` | `160` | Altura da superfície. |
| `penColor` / `penWidth` | `string` / `number` | cor `text` do tema / `2` | Traço. |
| `onBegin` / `onEnd` | `() => void` / `(dataUrl: string) => void` | — | Início e fim de cada traço; `onEnd` recebe um data URL SVG. |
| `onEmptyChange` | `(isEmpty: boolean) => void` | — | Quando a superfície fica vazia ou deixa de estar. |
| `showActions` | `boolean` | `true` | Botões Limpar e Desfazer. |
| `clearLabel` / `undoLabel` | `string` | `tempest.signaturePad.clear` / `.undo` (`'Limpar'` / `'Desfazer'`) | Texto dos botões. |
| `label` | `string` | `tempest.signaturePad.label` (`'Assinatura'`) | Nome acessível. |
| `locale` | `TempestLocale` | provider, senão `'pt-BR'` | Idioma dos rótulos embutidos. Veja [i18n](../modules/i18n.md#como-os-componentes-do-sdk-escolhem-o-idioma). |
| `disabled` | `boolean` | `false` | Bloqueia o desenho. |
| `ref` | `Ref<SignaturePadHandle>` | — | `clear`, `undo`, `isEmpty`, `toSVG`, `toDataURL`, `toBlob`. |

!!! warning "Só SVG"
    `toDataURL('image/png')` devolve `''` e `toBlob('image/png')` devolve `null`: rasterizar
    precisaria de um módulo de captura de view que não é dependência do SDK. Envie o SVG
    (`toSVG()`) ou o data URL SVG.

!!! info "Dentro de `ScrollView`"
    O desenho é um gesto do `react-native-gesture-handler`; depois que o traço começa, ele
    vence a rolagem.

### `IconPicker`

Campo de ícone: um `Input` com prévia ao vivo e sugestões tocáveis, que sempre emite o slug
canônico. Referência completa em
[Ícones → `IconPicker`](../modules/icons.md#seletor-de-icone-pronto-iconpicker).

## Arrumando o formulário: `Form`, `FormSection`, `FormRow`, `FormActions`

Contêineres de layout para campos. Não guardam estado nem validam — isso é com o
[`/forms`](../modules/forms.md).

```tsx
import { Button, Form, FormActions, FormRow, FormSection, Input } from 'tempest-react-native-sdk/ui';

export function AddressForm() {
  return (
    <Form>
      <FormSection title="Endereço" description="Onde entregamos o pedido" layout="grid" columns={2}>
        <Input label="CEP" />
        <Input label="Número" />
        <Input label="Rua" />
        <Input label="Bairro" />
      </FormSection>
      <FormRow>
        <Input label="Cidade" />
        <Input label="UF" />
      </FormRow>
      <FormActions align="between">
        <Button label="Cancelar" variant="ghost" />
        <Button label="Salvar" />
      </FormActions>
    </Form>
  );
}
```

| Componente | Props principais | Default |
| --- | --- | --- |
| `Form` | `layout: 'stack' \| 'inline' \| 'grid'`, `columns`, `gap` | `'stack'`, `2`, `4` (16 px) |
| `FormSection` | `title`, `description`, mais `layout`/`columns`/`gap` | `'stack'` |
| `FormRow` | `gap` | `3` (12 px) |
| `FormActions` | `align: 'start' \| 'center' \| 'end' \| 'between'`, `gap` | `'end'`, `2` (8 px) |

`gap` numérico é um passo da escala de 4 px (`4` → 16 px); string (`"24px"` ou `"24"`) é
lida como pixels.

!!! info "Diferença do web"
    Não existe `<form>` nem evento de submit, então o `Form` não tem `onSubmit`: chame
    `form.handleSubmit(salvar)` no `onPress` do botão. Em `layout="grid"`, `columns` precisa
    ser um número — um template CSS (`"1fr 2fr"`) cai em 2 colunas.

## Fora do `/ui`

| Do web | No nativo |
| --- | --- |
| `FileUpload`, `ImageCropper` | `tempest-react-native-sdk/media` (seletor de arquivo e de imagem do sistema). |
| `Dropzone` | Não se aplica: arrastar e soltar arquivos não existe no celular; use `FileUpload`. |
| `CPFInput`, `CNPJInput`, `PhoneInput`, `CEPInput`, `MoneyInput`, `FormField` | `tempest-react-native-sdk/forms` — veja [Formulários](../modules/forms.md). |

Variantes nativas com a mesma API (só na plataforma delas):

| Componente de `/ui` | iOS (`/ios`) | Android (`/android`) |
| --- | --- | --- |
| `Select` | `Select` (picker SwiftUI) | — |
| `Switch` | `Switch` (UISwitch) | — |
| `DatePicker` | `DatePicker` (picker SwiftUI) | `MaterialDatePicker` (Material 3) |
| `ToggleGroup` | — | `MaterialChipGroup` (chips Material 3) |

Elas lançam erro em desenvolvimento fora da plataforma certa; escolha com `Platform.OS`
como em [APIs de plataforma](../tutorial/platform-apis.md).

## Acessibilidade

- `Textarea`, `PasswordInput`, `Switch`, `Checkbox`, `Radio`, `Select` e os sliders usam
  o `label` como nome acessível; no `Input`, passe `accessibilityLabel` você mesmo. Sem
  rótulo visível, passe `aria-label` (ou `accessibilityLabel`).
- Checkbox, radio, switch e estrelas expõem o papel e o estado (`aria-checked`) que o
  TalkBack e o VoiceOver leem.
- Sliders e stepper respondem às ações de ajuste do leitor de tela.
- Não comunique erro só pela cor: passe a mensagem em `error`.

## Recapitulando

| Componente | Use para |
| --- | --- |
| `Input` / `Textarea` | Texto curto / longo |
| `PasswordInput` | Senha com mostrar/esconder e força |
| `PinInput` | Código de verificação |
| `SearchBar` | Busca com botão de limpar |
| `ChipInput` | Lista de tags digitadas |
| `Select` | Uma opção entre poucas |
| `Combobox` / `MultiSelect` | Uma / várias opções com busca |
| `Checkbox` / `Switch` | Booleano |
| `Radio` / `RadioGroup` | Uma opção, todas visíveis |
| `Slider` / `RangeSlider` | Valor / faixa numérica contínua |
| `StepperInput` | Quantidade com − e + |
| `RatingStars` | Nota |
| `Calendar` / `DatePicker` / `DateRangePicker` / `TimePicker` | Dia / data no campo / período / hora |
| `SignaturePad` | Assinatura |
| `IconPicker` | Escolher um ícone por slug |
| `Form*` | Arrumar os campos na tela |

Próximo: ligar esses campos a validação e envio com [Formulários (`/forms`)](../modules/forms.md).
