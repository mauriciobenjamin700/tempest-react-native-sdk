# Tabs and layouts

A real app has more than one screen. On this page you get a tab bar with `AppTabs` and
replace the manual `SafeAreaView` with `ScreenLayout`, both from
`tempest-react-native-sdk/layouts`. 🧭

`/layouts` needs no peers besides the required ones.

## The new route structure

In Expo Router, a folder in parentheses is a **group**: it organizes routes without
showing up in the URL. You will have:

```text
src/app/
├── _layout.tsx          # root layout (already exists)
└── (tabs)/
    ├── _layout.tsx      # the tab bar
    ├── index.tsx        # "Tasks" tab (the screen from the previous page)
    └── settings.tsx     # "Settings" tab
```

**Move** `src/app/index.tsx` to `src/app/(tabs)/index.tsx` and create the other two files.

## The tab bar

```tsx title="src/app/(tabs)/_layout.tsx"
import { Text } from 'react-native';

import { AppTabs, type AppTabItem } from 'tempest-react-native-sdk/layouts';

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/',
    label: 'Tasks',
    renderIcon: ({ color, size }) => <Text style={{ color, fontSize: size }}>☑</Text>,
  },
  {
    name: 'settings',
    href: '/settings',
    label: 'Settings',
    renderIcon: ({ color, size }) => <Text style={{ color, fontSize: size }}>☰</Text>,
  },
];

export default function TabsLayout() {
  return <AppTabs tabs={TABS} brandName="Tasks" />;
}
```

Each `tabs` item has:

- `name`: the route name **inside** the group (`index`, `settings`).
- `href`: where the tab goes.
- `label`: the tab text.
- `renderIcon`: a function that receives `{ color, size, focused }` and returns the icon.
  Here we use text characters to avoid adding a dependency; swap in the icon library you
  prefer.

The same `_layout.tsx` serves every platform: on Android and iOS `AppTabs` draws a
floating pill-shaped bar at the bottom; on the web, a top header with the tabs.
`brandName` (and `webHeaderRight`, for extra actions) only show up in the web header.

## The screen with `ScreenLayout`

Update the tasks tab. The only change from the previous page is the container:

```tsx title="src/app/(tabs)/index.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useStyles, type AppTheme } from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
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
    <ScreenLayout edges={['top', 'left', 'right']}>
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
    </ScreenLayout>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    form: { gap: theme.spacing.md },
  });
```

`ScreenLayout` handles what every screen repeats:

- **Safe area** on the `edges` borders (default: all four). On a tab, leave the bottom edge
  out: the tab bar takes care of it.
- **Scrolling**: `scrollable` is `true` by default (with
  `keyboardShouldPersistTaps="handled"`, so buttons work with the keyboard open).
- **Spacing**: `padded` (default `true`) applies the theme padding and a `gap` between
  children. That's why the `screen` style from the previous page is gone.
- **Max width** for the content, centered, for tablets and the web.
- **Background** in the theme `background` color.

## The settings tab

Just a skeleton for now. You will fill it in on [Preferences and storage](preferences.md):

```tsx title="src/app/(tabs)/settings.tsx"
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export default function SettingsScreen() {
  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Settings</ThemedText>
      <ThemedText>Coming soon.</ThemedText>
    </ScreenLayout>
  );
}
```

??? tip "A loading screen for boot: `BootScreen`"
    `/layouts` also exports `BootScreen`, a full screen with the theme background and a
    loading indicator. You will use it in [Preferences and storage](preferences.md) to
    wait while saved preferences are read.

!!! check "Did it work?"
    The tab bar shows up; switching between **Tasks** and **Settings** changes the screen,
    and everything follows the light/dark theme.

## Recap

- A `(tabs)` group with a `_layout.tsx` using `AppTabs` creates tab navigation.
- `AppTabItem` = `name` + `href` + `label` + `renderIcon`.
- `ScreenLayout` handles safe area, scrolling, padding, max width and background.

Next: fetching tasks from an API with [Data with /http and /query](data.md). 🌐
