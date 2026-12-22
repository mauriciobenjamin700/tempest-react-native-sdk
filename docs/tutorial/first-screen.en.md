# First screen with /ui

So far you drew everything with `View`, `Text` and `Pressable`. Now the SDK **design
system** comes in, from `tempest-react-native-sdk/ui`: ready-made, accessible components
that already follow the theme. With them you turn the home screen into a real to-do list. ✅

`/ui` needs no peers besides the required ones you already installed. The components that
depend on heavier native modules (audio and video players, file upload, image cropping)
live in `/media`, with their own peers; see
[Installation](../installation.md#optional-peer-dependencies).

## The tasks screen

Replace `src/app/index.tsx`:

```tsx title="src/app/index.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStyles, type AppTheme } from 'tempest-react-native-sdk';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ListSection,
  ListTile,
  ThemedText,
  useToast,
} from 'tempest-react-native-sdk/ui';

type Task = { id: string; title: string; done: boolean };

export default function TasksScreen() {
  const styles = useStyles(createStyles);
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);

  function addTask() {
    const trimmed = title.trim();
    if (!trimmed) return;
    setTasks((current) => [...current, { id: String(Date.now()), title: trimmed, done: false }]);
    setTitle('');
    toast.success('Task created!');
  }

  function toggleTask(id: string) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ThemedText type="title">My tasks</ThemedText>

      <Card variant="outlined">
        <View style={styles.form}>
          <Input
            label="New task"
            placeholder="Buy bread"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={addTask}
            returnKeyType="done"
          />
          <Button label="Add" onPress={addTask} disabled={!title.trim()} />
        </View>
      </Card>

      {tasks.length === 0 ? (
        <EmptyState title="No tasks" description="Create the first one in the field above." />
      ) : (
        <ListSection title={`${tasks.length} task(s)`}>
          {tasks.map((task) => (
            <ListTile
              key={task.id}
              title={task.title}
              onPress={() => toggleTask(task.id)}
              rightSlot={
                <Badge label={task.done ? 'Done' : 'Pending'} variant={task.done ? 'success' : 'neutral'} />
              }
            />
          ))}
        </ListSection>
      )}
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      backgroundColor: theme.colors.background,
    },
    form: { gap: theme.spacing.md },
  });
```

## Piece by piece

`ThemedText`
:   Text with the theme colors and typography. `type` picks the style: `title`,
    `subtitle`, `heading`, `default`, `small`, `caption`, `link`...

`Card`
:   A grouped surface. `variant` is `elevated` (default), `subtle` or `outlined`;
    `padding` goes from `none` to `lg`.

`Input`
:   Text field with `label`, `helperText`, `error`, `required` and icons
    (`leftIcon`/`rightIcon`). It accepts every `TextInput` prop, so `value` +
    `onChangeText` work as you already know.

`Button`
:   Required `label`, `variant` (`primary`, `secondary`, `ghost`), `size` (`sm`, `md`,
    `lg`) and `leftIcon`. It takes the `Pressable` props, such as `onPress` and `disabled`.

`ListSection` and `ListTile`
:   A list in the style of system settings. `ListTile` has `title`, `subtitle`, `value`,
    `leftSlot`, `rightSlot`, `showChevron` and `onPress`.

`Badge`
:   Status label with `tone`: `neutral`, `accent`, `success`, `warning` or `danger`.

`EmptyState`
:   What to show when there is nothing: `title`, `description` and, optionally, a button
    (`actionLabel` + `onAction`).

`useToast`
:   Shows quick messages: `toast.success(...)`, `toast.error(...)`, `toast.warning(...)`,
    `toast.info(...)`. It works on any screen because `AppProviders` already mounted the
    `ToastProvider`.

!!! tip "No icon library baked in"
    Components take icons as a `ReactNode` (`leftIcon`, `leftSlot`, `icon`): use whatever
    icon library you like.

??? note "See every component"
    The full `/ui` list is in the [Reference](../reference/subpaths.md#tempest-react-native-sdkui).
    The repository showcase app (`apps/showcase`) shows each one running.

!!! check "Did it work?"
    Type a task and tap **Add**: it shows up in the list and a toast confirms it. Tap the
    task to switch between "Pending" and "Done".

## Recap

- Visual components come from `tempest-react-native-sdk/ui`.
- `/ui` works with just the required peers.
- `ThemedText`, `Card`, `Input`, `Button`, `ListSection`/`ListTile`, `Badge`,
  `EmptyState` and `useToast` cover most of a regular screen.

Tasks still vanish when the app closes, and the screen uses `SafeAreaView` by hand. On the
next page you organize the app into tabs with `AppTabs` and `ScreenLayout`:
[Tabs and layouts](layouts.md).
