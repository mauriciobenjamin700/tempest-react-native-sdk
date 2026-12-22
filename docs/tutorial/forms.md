# Formulários

O campo de nova tarefa aceita qualquer coisa, inclusive nada. Nesta página você cria uma
tela própria para nova tarefa, com validação, usando `tempest-react-native-sdk/forms`. 📝

Se você conhece o `react-hook-form`, já sabe usar: `useForm`, `register`, `Controller`,
`handleSubmit`, `formState`, com os mesmos nomes. O `/forms` não pede nenhuma peer além
das obrigatórias.

## A tela de nova tarefa

Crie `src/app/new-task.tsx`:

```tsx title="src/app/new-task.tsx"
import { router } from 'expo-router';

import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Input, useToast } from 'tempest-react-native-sdk/ui';

import { useCreateTodo, type NewTodo } from '../api/todos';

export default function NewTaskScreen() {
  const toast = useToast();
  const createTodo = useCreateTodo();
  const form = useForm<NewTodo>({ defaultValues: { title: '' }, mode: 'onBlur' });

  async function save(values: NewTodo) {
    try {
      await createTodo.mutateAsync({ title: values.title.trim() });
      toast.success('Tarefa criada!');
      router.back();
    } catch (error) {
      toast.error(describeApiError(error, 'Não foi possível criar a tarefa.'));
    }
  }

  return (
    <ScreenLayout edges={['left', 'right', 'bottom']}>
      <FormProvider {...form}>
        <FormField
          name="title"
          label="Título"
          helperText="O que você precisa fazer?"
          required
          rules={{
            required: 'Informe o título',
            minLength: { value: 3, message: 'Use pelo menos 3 letras' },
          }}>
          <Input placeholder="Comprar pão" autoFocus />
        </FormField>

        <Button
          label={form.formState.isSubmitting ? 'Salvando...' : 'Salvar'}
          disabled={form.formState.isSubmitting}
          onPress={form.handleSubmit(save)}
        />
      </FormProvider>
    </ScreenLayout>
  );
}
```

Por partes:

`useForm<NewTodo>({ defaultValues, mode })`
:   Cria o formulário, tipado pelos valores. `mode: 'onBlur'` valida cada campo quando ele
    perde o foco (o padrão é `'onSubmit'`; também existem `'onChange'`, `'onTouched'` e
    `'all'`).

`FormProvider {...form}`
:   Disponibiliza o formulário para os campos abaixo, sem passar `control` à mão.

`FormField`
:   Liga um campo ao formulário pelo `name`. Ele injeta no filho `value`,
    `onChangeText`, `onBlur`, `label`, `helperText` e `error`, então o `Input` do `/ui`
    mostra a mensagem de erro sozinho. Qualquer componente com essas props funciona como
    filho.

`rules`
:   Validação declarativa: `required`, `minLength`, `maxLength`, `min`, `max`, `pattern`
    e `validate` (síncrono ou assíncrono). Cada regra aceita a mensagem junto.

`form.handleSubmit(save)`
:   Valida tudo e só chama `save` com os valores se não houver erro. Enquanto `save`
    roda, `formState.isSubmitting` fica `true`.

`createTodo.mutateAsync(...)`
:   A mesma mutação da página anterior, na versão que devolve uma `Promise`, para usar com
    `await` e `try/catch`.

## Abra como modal

No layout raiz, declare a rota nova como modal. Este é o arquivo completo até aqui:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { AppProviders, type AppProvidersThemeOptions } from 'tempest-react-native-sdk';

const THEME: AppProvidersThemeOptions = {
  defaultTheme: 'system',
  themeOverrides: {
    light: { primary: '#7c3aed', radius: 'lg' },
    dark: { primary: '#a78bfa', radius: 'lg' },
  },
};

export default function RootLayout() {
  return (
    <AppProviders theme={THEME}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="new-task"
          options={{ presentation: 'modal', headerShown: true, title: 'Nova tarefa' }}
        />
      </Stack>
    </AppProviders>
  );
}
```

## Um botão para abrir

Na aba de tarefas, o cartão com o campo dá lugar a um botão que abre o modal:

```tsx title="src/app/(tabs)/index.tsx"
import { router } from 'expo-router';

import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import {
  Badge,
  Button,
  ErrorState,
  ListSection,
  ListTile,
  Spinner,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { useTodos } from '../../api/todos';

export default function TasksScreen() {
  const todos = useTodos();

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Minhas tarefas</ThemedText>
      <Button label="Nova tarefa" onPress={() => router.push('/new-task')} />

      {todos.isPending ? (
        <Spinner size="lg" caption="Carregando tarefas" />
      ) : todos.isError ? (
        <ErrorState
          description={describeApiError(todos.error, 'Não foi possível carregar as tarefas.')}
          onRetry={() => void todos.refetch()}
        />
      ) : (
        <ListSection title={`${todos.data?.length ?? 0} tarefa(s)`}>
          {(todos.data ?? []).map((todo) => (
            <ListTile
              key={todo.id}
              title={todo.title}
              rightSlot={
                <Badge
                  label={todo.completed ? 'Feita' : 'Pendente'}
                  variant={todo.completed ? 'success' : 'neutral'}
                />
              }
            />
          ))}
        </ListSection>
      )}
    </ScreenLayout>
  );
}
```

Como a mutação grava no cache, a tarefa nova já aparece na lista quando o modal fecha. ✨

??? tip "Validação com Zod"
    Prefere um schema? `useZodForm(schema, options)` e `zodResolver(schema)` aceitam
    qualquer schema compatível com Zod (o SDK não depende do Zod; você instala se quiser):

    ```tsx title="src/app/new-task.tsx"
    import { router } from 'expo-router';
    import { z } from 'zod';

    import { FormField, FormProvider, useZodForm } from 'tempest-react-native-sdk/forms';
    import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
    import { Button, Input } from 'tempest-react-native-sdk/ui';

    import { useCreateTodo } from '../api/todos';

    const schema = z.object({ title: z.string().trim().min(3, 'Use pelo menos 3 letras') });

    export default function NewTaskScreen() {
      const createTodo = useCreateTodo();
      const form = useZodForm(schema, { defaultValues: { title: '' } });

      return (
        <ScreenLayout edges={['left', 'right', 'bottom']}>
          <FormProvider {...form}>
            <FormField name="title" label="Título" required>
              <Input placeholder="Comprar pão" />
            </FormField>
            <Button
              label="Salvar"
              onPress={form.handleSubmit(async (values) => {
                await createTodo.mutateAsync(values);
                router.back();
              })}
            />
          </FormProvider>
        </ScreenLayout>
      );
    }
    ```

??? info "Campos brasileiros prontos"
    `CPFInput`, `CNPJInput`, `CEPInput`, `PhoneInput` e `MoneyInput` aplicam máscara
    enquanto o usuário digita; `validateCPF`/`validateCNPJ` validam; `useViaCEP` busca o
    endereço pelo CEP. Todos funcionam como filhos do `FormField`.

## Períodos relativos no `DateRangePicker`

Para filtros de logs e métricas, passe `presets={RELATIVE_RANGE_PRESETS}` (`1h`, `24h`,
`7d`, `30d`) e `withTime`. O `onChange` devolve `(range, { preset })` para você salvar o
id na URL e recalcular as datas ao reabrir com `resolveDateRangePreset`:

```tsx
import { useState } from 'react';
import {
  type DateRange,
  DateRangePicker,
  RELATIVE_RANGE_PRESETS,
  resolveDateRangePreset,
} from 'tempest-react-native-sdk/ui';

const [preset, setPreset] = useState<string | null>('24h');
const [range, setRange] = useState<DateRange>(
  () => resolveDateRangePreset(RELATIVE_RANGE_PRESETS, '24h') ?? { start: null, end: null },
);

<DateRangePicker
  value={range}
  presets={RELATIVE_RANGE_PRESETS}
  preset={preset}
  withTime
  onChange={(next, detail) => {
    setRange(next);
    setPreset(detail.preset);
  }}
/>
```

!!! warning "Horário de verão"
    `1h` e `24h` subtraem **duração** em milissegundos (sempre 24 h reais). `7d` e `30d`
    subtraem **dias de calendário** no fuso local (às 10:00, "7 dias" começa às 10:00).

!!! check "Funcionou?"
    Toque em **Nova tarefa**: o modal abre. Tente salvar vazio e veja a mensagem de erro
    embaixo do campo. Digite um título e salve: o modal fecha e a tarefa aparece no topo.

## Recap

- `useForm` + `FormProvider` + `FormField` ligam campos ao formulário sem fiação manual.
- `rules` validam declarativamente; `handleSubmit` só envia valores válidos.
- `formState.isSubmitting` controla o botão; `mutateAsync` encaixa com `await`.

Próximo: guardar o nome do usuário e o tema escolhido no aparelho com
[Preferências e storage](preferences.md). 💾
