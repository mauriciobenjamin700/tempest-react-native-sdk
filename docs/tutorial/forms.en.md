# Forms

The new task field accepts anything, including nothing. On this page you create a
dedicated new task screen, with validation, using `tempest-react-native-sdk/forms`. 📝

If you know `react-hook-form`, you already know how to use it: `useForm`, `register`,
`Controller`, `handleSubmit`, `formState`, with the same names. `/forms` needs no peers
besides the required ones.

## The new task screen

Create `src/app/new-task.tsx`:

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
      toast.success('Task created!');
      router.back();
    } catch (error) {
      toast.error(describeApiError(error, 'Could not create the task.'));
    }
  }

  return (
    <ScreenLayout edges={['left', 'right', 'bottom']}>
      <FormProvider {...form}>
        <FormField
          name="title"
          label="Title"
          helperText="What do you need to do?"
          required
          rules={{
            required: 'Enter a title',
            minLength: { value: 3, message: 'Use at least 3 letters' },
          }}>
          <Input placeholder="Buy bread" autoFocus />
        </FormField>

        <Button
          label={form.formState.isSubmitting ? 'Saving...' : 'Save'}
          disabled={form.formState.isSubmitting}
          onPress={form.handleSubmit(save)}
        />
      </FormProvider>
    </ScreenLayout>
  );
}
```

Piece by piece:

`useForm<NewTodo>({ defaultValues, mode })`
:   Creates the form, typed by its values. `mode: 'onBlur'` validates each field when it
    loses focus (the default is `'onSubmit'`; there are also `'onChange'`, `'onTouched'`
    and `'all'`).

`FormProvider {...form}`
:   Makes the form available to the fields below, without passing `control` by hand.

`FormField`
:   Binds a field to the form by `name`. It injects `value`, `onChangeText`, `onBlur`,
    `label`, `helperText` and `error` into its child, so the `/ui` `Input` shows the error
    message on its own. Any component with those props works as a child.

`rules`
:   Declarative validation: `required`, `minLength`, `maxLength`, `min`, `max`,
    `pattern` and `validate` (sync or async). Each rule takes its message along.

`form.handleSubmit(save)`
:   Validates everything and only calls `save` with the values when there are no errors.
    While `save` runs, `formState.isSubmitting` is `true`.

`createTodo.mutateAsync(...)`
:   The same mutation from the previous page, in the version that returns a `Promise`, to
    use with `await` and `try/catch`.

## Open it as a modal

In the root layout, declare the new route as a modal. This is the full file so far:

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
          options={{ presentation: 'modal', headerShown: true, title: 'New task' }}
        />
      </Stack>
    </AppProviders>
  );
}
```

## A button to open it

On the tasks tab, the card with the field gives way to a button that opens the modal:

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
      <ThemedText type="title">My tasks</ThemedText>
      <Button label="New task" onPress={() => router.push('/new-task')} />

      {todos.isPending ? (
        <Spinner size="lg" caption="Loading tasks" />
      ) : todos.isError ? (
        <ErrorState
          title="Something went wrong"
          description={describeApiError(todos.error, 'Could not load the tasks.')}
          retryLabel="Try again"
          onRetry={() => void todos.refetch()}
        />
      ) : (
        <ListSection title={`${todos.data?.length ?? 0} task(s)`}>
          {(todos.data ?? []).map((todo) => (
            <ListTile
              key={todo.id}
              title={todo.title}
              rightSlot={
                <Badge
                  label={todo.completed ? 'Done' : 'Pending'}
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

Since the mutation writes to the cache, the new task is already in the list when the modal
closes. ✨

??? tip "Validation with Zod"
    Prefer a schema? `useZodForm(schema, options)` and `zodResolver(schema)` accept any
    Zod-compatible schema (the SDK does not depend on Zod; install it if you want it):

    ```tsx title="src/app/new-task.tsx"
    import { router } from 'expo-router';
    import { z } from 'zod';

    import { FormField, FormProvider, useZodForm } from 'tempest-react-native-sdk/forms';
    import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
    import { Button, Input } from 'tempest-react-native-sdk/ui';

    import { useCreateTodo } from '../api/todos';

    const schema = z.object({ title: z.string().trim().min(3, 'Use at least 3 letters') });

    export default function NewTaskScreen() {
      const createTodo = useCreateTodo();
      const form = useZodForm(schema, { defaultValues: { title: '' } });

      return (
        <ScreenLayout edges={['left', 'right', 'bottom']}>
          <FormProvider {...form}>
            <FormField name="title" label="Title" required>
              <Input placeholder="Buy bread" />
            </FormField>
            <Button
              label="Save"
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

??? info "Brazilian fields out of the box"
    `CPFInput`, `CNPJInput`, `CEPInput`, `PhoneInput` and `MoneyInput` mask as the user
    types; `validateCPF`/`validateCNPJ` validate; `useViaCEP` looks up the address by CEP.
    All of them work as `FormField` children.

## Relative ranges in `DateRangePicker`

For monitoring and log filters, pass `presets={RELATIVE_RANGE_PRESETS}` (`1h`, `24h`,
`7d`, `30d`) and `withTime`. `onChange` passes `(range, { preset })` so you can persist
the id and recompute dates on reopen via `resolveDateRangePreset`:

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

!!! warning "Daylight saving time"
    `1h` and `24h` subtract a real **duration** in milliseconds. `7d` and `30d` subtract
    **calendar days** in the local time zone (at 10:00, "7 days" starts at 10:00).

!!! check "Did it work?"
    Tap **New task**: the modal opens. Try saving it empty and see the error message under
    the field. Type a title and save: the modal closes and the task shows up on top.

## Recap

- `useForm` + `FormProvider` + `FormField` bind fields to the form with no manual wiring.
- `rules` validate declaratively; `handleSubmit` only submits valid values.
- `formState.isSubmitting` drives the button; `mutateAsync` fits with `await`.

Next: saving the user's name and chosen theme on the device with
[Preferences and storage](preferences.md). 💾
