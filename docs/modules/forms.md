# Formulários (`/forms`)

`tempest-react-native-sdk/forms` cuida do **estado** de um formulário: valores, validação,
erros, envio e listas dinâmicas. A API tem os nomes do `react-hook-form` (`useForm`,
`register`, `Controller`, `handleSubmit`, `formState`), mas é implementada dentro do SDK —
o `react-hook-form` não é dependência. O módulo também traz os campos brasileiros com máscara
(`CPFInput`, `CNPJInput`, `PhoneInput`, `CEPInput`, `MoneyInput`), validadores de CPF/CNPJ,
busca de CEP no ViaCEP e a ponte entre erros da API e os campos.

```tsx
import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
```

O `/forms` não pede peer opcional. O `zod` é **opcional e seu**: `zodResolver` e
`useZodForm` aceitam qualquer schema com `safeParse` (zod 3 ou 4), então instale se for usar:

```bash
npx expo install zod
```

Os campos visuais (`Input`, `Select`, `Switch`...) vêm de `/ui` e estão em
[Entrada de dados](../components/inputs.md). O passo a passo de uma tela com formulário está
no tutorial de [Formulários](../tutorial/forms.md).

!!! info "Diferença do web e do react-hook-form"
    - Não existe `<form>`: chame `form.handleSubmit(salvar)` no `onPress` do botão.
    - `register` devolve uma ligação **controlada** (`value` + `onChangeText`), porque o
      React Native não tem input do DOM para ler.
    - Os erros ficam indexados pelo caminho completo: `errors['address.city']`, não
      `errors.address.city`.
    - O hook re-renderiza a cada mudança (sem a assinatura por proxy do `react-hook-form`).

## `useForm`

Cria o formulário. Devolve o objeto com `control`, `formState` e os métodos.

```tsx
import { FormField, FormProvider, useForm, Controller } from 'tempest-react-native-sdk/forms';
import { Button, Input, Switch } from 'tempest-react-native-sdk/ui';

type Profile = { name: string; email: string; newsletter: boolean };

export function ProfileForm() {
  const form = useForm<Profile>({
    defaultValues: { name: '', email: '', newsletter: false },
    mode: 'onBlur',
  });

  async function save(values: Profile) {
    console.log(values);
  }

  return (
    <FormProvider {...form}>
      <FormField name="name" label="Nome" required rules={{ required: 'Informe o nome' }}>
        <Input />
      </FormField>
      <FormField
        name="email"
        label="E-mail"
        rules={{
          required: 'Informe o e-mail',
          pattern: { value: /^[^@\s]+@[^@\s]+$/, message: 'E-mail inválido' },
        }}>
        <Input keyboardType="email-address" autoCapitalize="none" />
      </FormField>
      <Controller
        name="newsletter"
        control={form.control}
        render={({ field }) => (
          <Switch label="Receber novidades" checked={Boolean(field.value)} onChange={field.onChange} />
        )}
      />
      <Button
        label={form.formState.isSubmitting ? 'Salvando...' : 'Salvar'}
        disabled={form.formState.isSubmitting}
        onPress={form.handleSubmit(save)}
      />
    </FormProvider>
  );
}
```

| Opção | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `defaultValues` | `Partial<TValues>` | `{}` | Valores iniciais (e base do `isDirty`). |
| `values` | `TValues` | — | Valores vindos de fora; quando mudam de verdade, o form é resetado para eles. |
| `resolver` | `Resolver<TValues>` | — | Valida tudo de uma vez (veja `zodResolver`). |
| `mode` | `'onSubmit' \| 'onBlur' \| 'onChange' \| 'onTouched' \| 'all'` | `'onSubmit'` | Quando validar pela primeira vez. |
| `reValidateMode` | `'onChange' \| 'onBlur' \| 'onSubmit'` | `'onChange'` | Quando revalidar depois do primeiro envio. |
| `criteriaMode` | `'firstError' \| 'all'` | `'firstError'` | Repassado ao `resolver`. Com `zodResolver` e `'all'`, o erro do campo continua sendo o primeiro problema (`type`/`message`) e `types` lista todos. |
| `context` | `unknown` | — | Repassado ao `resolver`. |

| Retorno | O que faz |
| --- | --- |
| `formState` | `errors`, `isDirty`, `dirtyFields`, `touchedFields`, `isSubmitting`, `isSubmitted`, `isSubmitSuccessful`, `submitCount`, `isValid`, `isValidating`. |
| `handleSubmit(onValid, onInvalid?)` | Devolve a função para o `onPress`: valida, foca o primeiro campo com erro e chama `onValid(valores)` ou `onInvalid(erros)`. |
| `register(name, rules?)` | Ligação controlada para um `TextInput`/`Input`. |
| `control` | O store do formulário, para `Controller`, `useWatch`, `useFormState`, `useFieldArray`. |
| `watch(name?)` / `getValues(name?)` | Lê um valor (ou todos). |
| `setValue(name, value, { shouldValidate?, shouldDirty?, shouldTouch? })` | Escreve um valor. |
| `setError(name \| 'root', { type, message }, { shouldFocus? })` / `clearErrors(name?)` | Erros manuais. |
| `trigger(name?)` | Valida já; devolve `Promise<boolean>`. |
| `reset(values?, { keepErrors?, keepDirty? })` / `resetField(name)` | Volta ao estado inicial. |
| `setFocus(name)` / `getFieldState(name)` / `unregister(name)` | Foco, estado de um campo, remover campo. |

### `isValid` e o botão de envio

Como no react-hook-form, o formulário é validado **em silêncio** (sem mostrar erro nenhum)
ao montar e depois de cada mudança de valor, e `formState.isValid` reflete essa validação.
Um formulário com campo obrigatório vazio começa com `isValid: false`, então
`disabled={!isValid}` impede o envio sem pintar o campo de vermelho antes da hora:

```tsx
import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { Button, Input } from 'tempest-react-native-sdk/ui';

export function NewsletterForm() {
  const form = useForm<{ email: string }>({ defaultValues: { email: '' } });
  const { isValid, isSubmitting } = form.formState;
  return (
    <FormProvider {...form}>
      <FormField name="email" label="E-mail" rules={{ required: 'Informe o e-mail' }}>
        <Input autoCapitalize="none" />
      </FormField>
      <Button
        label="Assinar"
        disabled={!isValid || isSubmitting}
        onPress={form.handleSubmit((values) => console.log(values))}
      />
    </FormProvider>
  );
}
```

!!! warning "`isValid` não começa mais `true`"
    Até a versão anterior, `isValid` era `true` antes da primeira validação, mesmo com
    campo obrigatório vazio. Agora ele começa `false` e vira `true` assim que a validação
    silenciosa do mount passa; um teste que esperava `true` logo no primeiro render precisa
    esperar essa validação.

!!! warning "Erro dentro do `onValid` sobe"
    Se `onValid` lançar, `handleSubmit` marca `isSubmitSuccessful: false` e relança o erro —
    no `onPress`, isso vira uma rejeição de promessa não tratada. Use `try/catch` dentro do
    seu handler (veja `applyApiFieldErrors` abaixo).

### `register`

Para um campo de texto avulso, sem `FormField`. Como a ligação é controlada, passe `value` e
`onChangeText`:

```tsx
import { useForm } from 'tempest-react-native-sdk/forms';
import { Input } from 'tempest-react-native-sdk/ui';

export function RegisterExample() {
  const form = useForm<{ city: string }>({ defaultValues: { city: '' } });
  const city = form.register('city', { minLength: { value: 2, message: 'Muito curto' } });
  return (
    <Input
      label="Cidade"
      value={String(city.value ?? '')}
      onChangeText={city.onChangeText}
      onBlur={city.onBlur}
      error={form.formState.errors.city?.message}
    />
  );
}
```

`register` devolve `{ name, value, onChangeText, onChange, onBlur, ref }`; o `onChange` aceita
o valor cru ou um evento.

### Regras de campo (`FieldRules`)

Usadas por `register`, `Controller` e `FormField` quando não há `resolver` cobrindo o campo:

| Regra | Tipo |
| --- | --- |
| `required` | `boolean \| string` (a string é a mensagem) |
| `min` / `max` | `number \| { value: number; message: string }` |
| `minLength` / `maxLength` | `number \| { value: number; message: string }` |
| `pattern` | `RegExp \| { value: RegExp; message: string }` |
| `validate` | `(value, values) => boolean \| string \| undefined` (ou `Promise`) — `string` é a mensagem de erro |

## `FormProvider` e `FormField`

`FormProvider` publica o formulário para os componentes abaixo: `<FormProvider {...form}>`.
`FormField` liga **um** controle ao formulário sem `Controller` por campo: injeta no filho
`value`, `onChange`, `onChangeText`, `onBlur`, `ref`, `label`, `helperText`, `error` e
`required`. Funciona com `Input`, `Textarea`, `PasswordInput`, os campos com máscara e
qualquer controle com `value` + `onChange`.

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `name` | `FieldPath<TValues>` | — | Nome do campo; aceita caminho com ponto (`address.city`). |
| `label` | `ReactNode` | — | Repassado ao filho. |
| `helperText` | `ReactNode` | — | Repassado quando não há erro (também como `hint`). |
| `required` | `boolean` | — | Asterisco no filho (a regra vai em `rules`). |
| `rules` | `FieldRules` | — | Regras do campo. |
| `control` | `Control` | do `FormProvider` | Controle explícito, fora de um provider. |
| `children` | `ReactElement` | — | O controle a renderizar (um só). |

!!! warning "Fora de um `FormProvider`"
    `FormField`, `Controller`, `useController`, `useWatch`, `useFormState` e `useFieldArray`
    precisam de um `control` — na prop ou de um `FormProvider` acima. Sem nenhum dos dois,
    lançam `Error('No form to bind to: ...')` na renderização.

## `Controller` e `useController`

Para controles cujo contrato não é `value` + `onChange(valor)`, como `Switch` e `Checkbox`
(`checked`), use `Controller` (veja o `newsletter` no exemplo do `useForm`) ou o hook
`useController`:

```tsx
import { useController } from 'tempest-react-native-sdk/forms';
import { Checkbox } from 'tempest-react-native-sdk/ui';

export function AgreeField() {
  const { field, fieldState } = useController({ name: 'agree', rules: { required: 'Aceite os termos' } });
  return (
    <Checkbox
      label={fieldState.error?.message ?? 'Aceito os termos'}
      checked={Boolean(field.value)}
      onChange={field.onChange}
    />
  );
}
```

| Opção | Tipo | Descrição |
| --- | --- | --- |
| `name` | `FieldPath<TValues>` | Campo. |
| `control` | `Control` | Opcional dentro de `FormProvider`. |
| `rules` | `FieldRules` | Regras do campo. |
| `defaultValue` | `unknown` | Valor quando o campo ainda não tem nenhum. |

Retorna `{ field, fieldState, formState }`: `field` tem `name`, `value`, `onChange`, `onBlur`
e `ref`; `fieldState` tem `invalid`, `isDirty`, `isTouched` e `error`. `Controller` é o mesmo
hook na forma de componente, com `render`.

## `useFormContext`, `useFormState` e `useWatch`

Para componentes filhos que leem o formulário sem recebê-lo por prop:

```tsx
import { useFormContext, useFormState, useWatch } from 'tempest-react-native-sdk/forms';
import { Button } from 'tempest-react-native-sdk/ui';

type Profile = { name: string; email: string; newsletter: boolean };

export function SubmitBar() {
  const form = useFormContext<Profile>();
  const { isDirty, isSubmitting } = useFormState();
  const name = useWatch({ name: 'name' });
  if (!form) return null;
  return (
    <Button
      label={`Salvar ${String(name ?? '')}`}
      disabled={!isDirty || isSubmitting}
      onPress={form.handleSubmit((values) => console.log(values))}
    />
  );
}
```

- `useFormContext()` — o formulário do `FormProvider` mais próximo, tipado
  `UseFormReturn<T> | null`.
- `useFormState({ control? })` — o `formState`, sem ser dono do formulário.
- `useWatch({ name?, control?, defaultValue? })` — um valor (ou todos) e re-renderiza só
  quando essa fatia muda.

!!! warning "`useFormContext` fora do provider"
    Fora de um `FormProvider`, `useFormContext` devolve `null`, e o tipo
    (`UseFormReturn<T> | null`) obriga a tratar isso, como o `if (!form) return null` do
    exemplo (depois dos hooks, para não mudar a ordem deles). Código que contava com o
    tipo não nulo passa a precisar dessa checagem.

## `useFieldArray`

Listas dinâmicas (`items.0.product`, `items.1.product`...). Cada item tem um `id` estável
para usar como `key`.

```tsx
import { FormField, FormProvider, useFieldArray, useForm } from 'tempest-react-native-sdk/forms';
import { Button, FormRow, Input } from 'tempest-react-native-sdk/ui';

type Order = { items: { product: string; qty: number }[] };

export function OrderItems() {
  const form = useForm<Order>({ defaultValues: { items: [{ product: '', qty: 1 }] } });
  const { fields, append, remove } = useFieldArray<{ product: string; qty: number }, Order>({
    name: 'items',
    control: form.control,
  });
  return (
    <FormProvider {...form}>
      {fields.map((item, index) => (
        <FormRow key={item.id}>
          <FormField name={`items.${index}.product`} label="Produto">
            <Input />
          </FormField>
          <Button label="Remover" variant="ghost" onPress={() => remove(index)} />
        </FormRow>
      ))}
      <Button label="Adicionar item" variant="secondary" onPress={() => append({ product: '', qty: 1 })} />
    </FormProvider>
  );
}
```

| Retorno | Assinatura |
| --- | --- |
| `fields` | `(TItem & { id: string })[]` |
| `append` / `prepend` | `(value: TItem \| TItem[]) => void` |
| `insert` | `(index, value: TItem \| TItem[]) => void` |
| `remove` | `(index?: number \| number[]) => void` — sem índice, remove todos |
| `update` | `(index, value: TItem) => void` |
| `replace` | `(values: TItem[]) => void` |
| `move` / `swap` | `(from, to) => void` / `(a, b) => void` |

`keyName` troca o nome da chave (`id` por padrão).

## Validação com zod: `useZodForm`, `zodResolver`, `validateForm`

`useZodForm(schema, opções)` é o `useForm` com o resolver já ligado e os tipos tirados do
schema:

```tsx
import { z } from 'zod';
import { FormField, FormProvider, useZodForm } from 'tempest-react-native-sdk/forms';
import { Button, Input, PasswordInput } from 'tempest-react-native-sdk/ui';

const signUpSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(8, 'Mínimo de 8 caracteres'),
});

export function SignUp() {
  const form = useZodForm(signUpSchema, { defaultValues: { email: '', password: '' } });
  return (
    <FormProvider {...form}>
      <FormField name="email" label="E-mail">
        <Input autoCapitalize="none" />
      </FormField>
      <FormField name="password" label="Senha">
        <PasswordInput />
      </FormField>
      <Button label="Criar conta" onPress={form.handleSubmit((values) => console.log(values))} />
    </FormProvider>
  );
}
```

- `zodResolver(schema)` — o resolver, para passar ao `useForm({ resolver })` (mesma forma do
  `@hookform/resolvers/zod`).
- `validateForm(schema, valores)` — valida fora de um formulário e devolve
  `{ success: true, data, errors: {} }` ou `{ success: false, errors }`, com `errors` como
  `Record<caminho, mensagem>` (o primeiro erro por caminho vence).

```tsx
import { z } from 'zod';
import { useForm, validateForm, zodResolver } from 'tempest-react-native-sdk/forms';

const signUpSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(8, 'Mínimo de 8 caracteres'),
});

export function useSignUpWithResolver() {
  return useForm({ resolver: zodResolver(signUpSchema), defaultValues: { email: '', password: '' } });
}

export function checkOutsideForm(values: unknown) {
  const result = validateForm(signUpSchema, values);
  if (!result.success) {
    console.log(result.errors.email);
    return null;
  }
  return result.data.email;
}
```

!!! info "Tipos de entrada e saída"
    O formulário é tipado pela **entrada** do schema (`SchemaInput`), e o `handleSubmit`
    recebe em tempo de execução a **saída** do `safeParse` (com `transform`/`coerce`
    aplicados). Se o schema transforma valores, converta o tipo no handler.

### Todos os problemas do campo: `criteriaMode: 'all'`

Com `criteriaMode: 'all'`, o `zodResolver` mantém o **primeiro** problema em
`type`/`message` (o que o `FormField` mostra) e lista todos os problemas do campo em
`FieldError.types` (`MultipleFieldErrors`), por código do zod; um código repetido vira
array:

```tsx
import { z } from 'zod';
import { useForm, zodResolver, type MultipleFieldErrors } from 'tempest-react-native-sdk/forms';

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Mínimo de 8 caracteres')
      .regex(/[0-9]/, 'Inclua um número'),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, { message: 'As senhas não conferem' });

export function usePasswordForm() {
  return useForm({
    resolver: zodResolver(passwordSchema),
    criteriaMode: 'all',
    defaultValues: { password: '', confirm: '' },
  });
}

export function passwordProblems(types: MultipleFieldErrors | undefined): string[] {
  return Object.values(types ?? {}).flatMap((value) =>
    typeof value === 'string' ? [value] : Array.isArray(value) ? value : []
  );
}
```

Para uma senha `'abc'`, `errors.password?.types` traz os dois problemas (o `min` e o
`regex`), cada um sob o código que o zod deu, prontos para uma lista de requisitos.

!!! note "Erro na raiz do objeto"
    Um erro do zod sem caminho (o `refine` no objeto inteiro do exemplo acima) fica em
    `errors.root`, a mesma chave que `setError('root', ...)` escreve, então um só
    `errors.root` mostra os dois. O `validateForm` continua usando `'_root'` nesse caso
    (paridade com o web SDK).

## Campos brasileiros com máscara

`CPFInput`, `CNPJInput`, `PhoneInput` e `CEPInput` são o `Input` de `/ui` com máscara e o
teclado certo (numérico, de telefone ou, no `CNPJInput`, de texto). O `onChange` recebe a string **mascarada**; `value`
e `onChange` são opcionais para funcionar dentro do `FormField`, que injeta os dois.

```tsx
import {
  CEPInput,
  CNPJInput,
  CPFInput,
  FormField,
  FormProvider,
  PhoneInput,
  unmask,
  useForm,
  validateCNPJ,
  validateCPF,
} from 'tempest-react-native-sdk/forms';
import { Button } from 'tempest-react-native-sdk/ui';

type Customer = { cpf: string; cnpj: string; phone: string; cep: string };

export function CustomerForm() {
  const form = useForm<Customer>({ defaultValues: { cpf: '', cnpj: '', phone: '', cep: '' } });
  return (
    <FormProvider {...form}>
      <FormField name="cpf" label="CPF" rules={{ validate: (v) => validateCPF(String(v)) || 'CPF inválido' }}>
        <CPFInput />
      </FormField>
      <FormField name="cnpj" label="CNPJ" rules={{ validate: (v) => validateCNPJ(String(v)) || 'CNPJ inválido' }}>
        <CNPJInput />
      </FormField>
      <FormField name="phone" label="Celular">
        <PhoneInput />
      </FormField>
      <FormField name="cep" label="CEP">
        <CEPInput />
      </FormField>
      <Button label="Salvar" onPress={form.handleSubmit((v) => console.log(unmask(v.cpf)))} />
    </FormProvider>
  );
}
```

| Função | O que faz |
| --- | --- |
| `validateCPF(valor)` | Confere os dígitos verificadores; aceita com ou sem máscara; rejeita dígitos todos iguais. |
| `validateCNPJ(valor)` | Idem para CNPJ, numérico ou alfanumérico, sem diferenciar maiúscula de minúscula. |
| `formatCEP(valor)` | `00000-000`, progressivo para entrada parcial. |
| `formatCNPJ(valor)` | `00.000.000/0000-00`, progressivo; letras ficam em maiúscula (`12.ABC.345/01DE-35`). |
| `unmask(valor)` | Tira a máscara: os dígitos, mais as letras de um CNPJ alfanumérico em maiúscula — use antes de enviar para a API. |

!!! info "CNPJ alfanumérico"
    `validateCNPJ`, `formatCNPJ`, `unmask` e `CNPJInput` aceitam o CNPJ alfanumérico da
    Receita Federal (IN RFB 2.229/2024, letras nas 12 primeiras posições, por exemplo
    `12.ABC.345/01DE-35`), sem diferenciar caixa: `formatCNPJ('12abc34501de35')` devolve
    `12.ABC.345/01DE-35` e `unmask` devolve `12ABC34501DE35`. Os dois últimos caracteres
    continuam numéricos, e um CNPJ só de dígitos valida como antes. Por isso o `CNPJInput`
    abre o teclado de **texto** com `autoCapitalize="characters"`, não o numérico.

!!! tip "Outras máscaras"
    `formatCPF`, `formatPhone` e o tipo `FormatPhoneOptions` também saem de
    `tempest-react-native-sdk/forms` (são as mesmas funções de `/utils`), então todas as
    máscaras de formulário vêm de um import só. `formatCpf` de `/utils` é um alias
    obsoleto de `formatCPF`.

## Dinheiro: `MoneyInput`, `useMoneyMask`, `centsFromDigits`

`MoneyInput` é um campo de valor no estilo de app de banco: os dígitos entram pela direita
como centavos (`1` → `R$ 0,01`), Backspace apaga o último dígito e colar mantém só os
dígitos. O valor é sempre em **centavos inteiros**.

```tsx
import { useState } from 'react';
import { MoneyInput } from 'tempest-react-native-sdk/forms';

export function PriceField() {
  const [cents, setCents] = useState(0);
  return <MoneyInput label="Preço" value={cents} onChange={setCents} maxCents={1_000_000_00} />;
}
```

Sem `nullable`, apagar tudo emite `0`; com `nullable`, emite `null` — use para campo
opcional:

```tsx
import { useState } from 'react';
import { MoneyInput } from 'tempest-react-native-sdk/forms';

export function OptionalDiscount() {
  const [cents, setCents] = useState<number | null>(null);
  return <MoneyInput label="Desconto (opcional)" nullable value={cents} onChange={setCents} />;
}
```

| Prop | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `value` | `number` (ou `number \| null` com `nullable`) | — | Valor em centavos. |
| `onChange` | `(cents) => void` | — | Novo valor em centavos. |
| `nullable` | `boolean` | `false` | Campo vazio emite `null` em vez de `0`. |
| `currency` | `string` (ISO 4217) | `'BRL'` | Moeda. |
| `locale` | `string` (BCP 47) | `'pt-BR'` | Formatação. |
| `maxCents` | `number` | `Number.MAX_SAFE_INTEGER` | Teto; dígitos que passariam dele são descartados. |
| `name` / `nameFormat` | — | — | Aceitos por paridade e ignorados (não há `FormData`). |
| ... | `InputProps` | — | `label`, `helperText`, `error`... |

Para outro campo (um `TextInput` seu), `useMoneyMask` devolve as props para espalhar —
`value`, `onChangeText`, `selection` (que prende o cursor no fim), `inputMode` e
`keyboardType`:

```tsx
import { useState } from 'react';
import { useMoneyMask } from 'tempest-react-native-sdk/forms';
import { Input } from 'tempest-react-native-sdk/ui';

export function CustomMoneyField() {
  const [cents, setCents] = useState<number | null>(null);
  const mask = useMoneyMask({ value: cents, onChange: setCents, currency: 'USD', locale: 'en-US' });
  return <Input label="Amount" {...mask} />;
}
```

`centsFromDigits(texto, maxCents?)` é a conversão pura por trás: `'R$ 12,34'` → `1234`;
sem dígito (ou só zeros) → `null`. Lança `RangeError` se `maxCents` for negativo ou `NaN`.

## CEP: `useViaCEP`

Busca o endereço de um CEP no ViaCEP. Uma nova busca aborta a anterior, e desmontar o
componente aborta a pendente.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { CEPInput, useViaCEP } from 'tempest-react-native-sdk/forms';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function AddressLookup() {
  const [cep, setCep] = useState('');
  const viaCep = useViaCEP();
  return (
    <View style={{ gap: 8 }}>
      <CEPInput
        label="CEP"
        value={cep}
        onChange={(value) => {
          setCep(value);
          if (value.length === 9) void viaCep.lookup(value);
        }}
        error={viaCep.error ?? undefined}
        helperText={viaCep.loading ? 'Buscando endereço...' : undefined}
      />
      {viaCep.data ? (
        <ThemedText>
          {viaCep.data.logradouro}, {viaCep.data.bairro} — {viaCep.data.localidade}/{viaCep.data.uf}
        </ThemedText>
      ) : null}
    </View>
  );
}
```

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `lookup(cep)` | `(cep: string) => Promise<ViaCEPResult \| null>` | Busca; aceita com ou sem máscara. |
| `data` | `ViaCEPResult \| null` | `cep`, `logradouro`, `complemento`, `bairro`, `localidade`, `uf`... |
| `loading` | `boolean` | Busca em andamento. |
| `error` / `errorCode` | `string \| null` / `'invalid' \| 'not-found' \| 'unavailable' \| null` | Mensagem pronta / motivo. |
| `reset()` | `() => void` | Cancela e limpa tudo. |

As mensagens seguem o `I18nProvider` (`pt*` → português, o resto → inglês; português sem
provider). Troque-as com `useViaCEP({ messages: { 'not-found': '...' } })`; as embutidas
estão em `VIACEP_MESSAGES`.

!!! info "Rede"
    O hook não lança: falha de rede ou resposta não-OK vira `errorCode: 'unavailable'`. Um
    CEP com menos de 8 dígitos vira `'invalid'` sem fazer requisição. Toda busca que falha
    (`invalid`, `not-found`, `unavailable`) limpa `data`, então o formulário nunca mostra o
    endereço do CEP anterior ao lado do erro.

## Erros da API nos campos: `applyApiFieldErrors`

Quando o backend rejeita o envio com erros por campo (`ApiError.fields`, de
`tempest-react-native-sdk/http`), `applyApiFieldErrors` copia cada mensagem para o campo
certo com `type: 'server'` e foca o primeiro. Nomes que o formulário não renderiza voltam em
`unmatched` para você mostrar num banner. Qualquer outro erro não marca nada.

```tsx
import { useState } from 'react';
import { applyApiFieldErrors, FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { Button, Input, ThemedText } from 'tempest-react-native-sdk/ui';

type NewUser = { email: string; username: string };

export function NewUserForm({ createUser }: { createUser: (values: NewUser) => Promise<void> }) {
  const form = useForm<NewUser>({ defaultValues: { email: '', username: '' } });
  const [banner, setBanner] = useState<string | null>(null);

  async function save(values: NewUser) {
    try {
      await createUser(values);
    } catch (error) {
      const { unmatched } = applyApiFieldErrors(form, error);
      const rest = Object.values(unmatched);
      setBanner(rest.length > 0 ? rest.join('\n') : null);
    }
  }

  return (
    <FormProvider {...form}>
      {banner ? <ThemedText>{banner}</ThemedText> : null}
      <FormField name="email" label="E-mail">
        <Input />
      </FormField>
      <FormField name="username" label="Usuário">
        <Input />
      </FormField>
      <Button label="Criar" onPress={form.handleSubmit(save)} />
    </FormProvider>
  );
}
```

| Opção | Tipo | Default | Descrição |
| --- | --- | --- | --- |
| `fields` | `Iterable<string>` | nomes com valor definido | Campos que o formulário renderiza. |
| `focus` | `boolean` | `true` | Foca o primeiro campo marcado. |

Retorna `{ marked: string[]; unmatched: Record<string, string> }`. Para o texto geral do
erro, combine com `describeApiError` de `/http`, como no
[tutorial de formulários](../tutorial/forms.md).

!!! tip "Campo sem valor inicial"
    Sem `fields`, um nome só conta como "do formulário" se o valor dele não for `undefined`.
    Dê `defaultValues` para todos os campos, ou passe `fields` explicitamente.

## `createFormControl`

O store por trás do `useForm`, sem React: útil para testar regras de validação ou montar um
formulário fora de um componente.

```tsx
import { createFormControl } from 'tempest-react-native-sdk/forms';

export const standaloneControl = createFormControl<{ q: string }>({ defaultValues: { q: '' } });
```

## Recapitulando

| Peça | Para quê |
| --- | --- |
| `useForm` + `FormProvider` + `FormField` | Formulário com campos ligados sem fiação manual |
| `Controller` / `useController` | Controles com contrato diferente (`checked`) |
| `useWatch` / `useFormState` / `useFormContext` | Ler o formulário de um componente filho |
| `useFieldArray` | Listas dinâmicas |
| `useZodForm` / `zodResolver` / `validateForm` | Validação com schema zod |
| `CPFInput` / `CNPJInput` / `PhoneInput` / `CEPInput` | Campos brasileiros com máscara |
| `validateCPF` / `validateCNPJ` / `unmask` | Validar e limpar documentos (CNPJ numérico ou alfanumérico) |
| `formState.isValid` | Validação silenciosa desde o mount: `disabled={!isValid}` funciona |
| `criteriaMode: 'all'` + `FieldError.types` | Todos os problemas de um campo |
| `MoneyInput` / `useMoneyMask` | Valor em centavos, estilo app de banco |
| `useViaCEP` | Endereço a partir do CEP |
| `applyApiFieldErrors` | Erros do backend nos campos certos |

Relacionados: [Entrada de dados](../components/inputs.md) ·
[Ações](../components/actions.md) · [tutorial de Formulários](../tutorial/forms.md).
