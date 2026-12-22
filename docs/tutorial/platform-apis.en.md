# Platform APIs

Almost everything in the SDK works the same on Android, iOS and the web. But some things
only exist (or only exist properly) on one platform: the iPhone haptic, the Android back
button, the Material FAB. They live in two separate subpaths:
`tempest-react-native-sdk/ios` and `tempest-react-native-sdk/android`. 🍎🤖

On this page you add three native touches to the to-do app.

## Install the peers

```bash
npx expo install @expo/ui expo-glass-effect expo-haptics expo-symbols
```

`/ios` uses all four; `/android` only uses `@expo/ui`. Metro bundles the same code for
every platform, so install them even if you only run on one.

!!! note "Expo Go or development build"
    The native controls use modules such as `@expo/ui`. If the Expo Go for your version
    doesn't include one of them, create a *development build*
    (`npx expo run:android|ios` or `npx eas-cli@latest build --profile development`).

## The golden rule

An `/ios` component or hook rendered on Android (or vice versa) **throws an error in
development** and does nothing in production. So every call needs a guard. There are two
ways:

1. **`Platform.OS`** at the call site, for small things.
2. **Platform files** (`Name.android.tsx`, `Name.ios.tsx`), which Metro picks on its own,
   for whole components.

You will use both.

## 1. Haptic on save (iOS)

Create a helper with the `Platform.OS` guard:

```ts title="src/lib/feedback.ts"
import { Platform } from 'react-native';

import { triggerHaptic } from 'tempest-react-native-sdk/ios';

export async function successFeedback(): Promise<void> {
  if (Platform.OS === 'ios') {
    await triggerHaptic('success');
  }
}
```

`triggerHaptic(preset)` takes meaningful presets, not raw intensities: `'selection'`,
`'success'`, `'warning'`, `'error'`, `'light'`, `'medium'`... The `HAPTIC_PRESETS` table
describes when to use each one.

Call it in the new task modal, right after saving:

```tsx title="src/app/new-task.tsx"
import { router } from 'expo-router';

import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Input, useToast } from 'tempest-react-native-sdk/ui';

import { useCreateTodo, type NewTodo } from '../api/todos';
import { successFeedback } from '../lib/feedback';

export default function NewTaskScreen() {
  const toast = useToast();
  const createTodo = useCreateTodo();
  const form = useForm<NewTodo>({ defaultValues: { title: '' }, mode: 'onBlur' });

  async function save(values: NewTodo) {
    try {
      await createTodo.mutateAsync({ title: values.title.trim() });
      void successFeedback();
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

## 2. FAB on Android, button elsewhere

On Android, a list's main action is usually a *floating action button*. Create two
versions of the same component. The default one, used on iOS and the web:

```tsx title="src/components/AddTaskButton.tsx"
import { router } from 'expo-router';

import { Button } from 'tempest-react-native-sdk/ui';

export function AddTaskButton() {
  return <Button label="New task" onPress={() => router.push('/new-task')} />;
}
```

And the Android one, with the same name and signature:

```tsx title="src/components/AddTaskButton.android.tsx"
import { router } from 'expo-router';
import { Text } from 'react-native';

import { MaterialFloatingActionButton } from 'tempest-react-native-sdk/android';

export function AddTaskButton() {
  return (
    <MaterialFloatingActionButton
      icon={<Text style={{ color: 'white', fontSize: 24 }}>+</Text>}
      label="New task"
      accessibilityLabel="New task"
      onPress={() => router.push('/new-task')}
    />
  );
}
```

Whoever imports `./AddTaskButton` doesn't know there are two: Metro serves the
`.android.tsx` on Android and the `.tsx` elsewhere. The FAB positions itself in the corner
(`position`, default `'bottom-right'`); `size` and `variant` (`'primary'` or `'surface'`)
tweak the look.

## 3. Press back twice to exit (Android)

Hooks can't be called conditionally, so the guard here is by file too. The Android version
uses the hook:

```tsx title="src/components/DoubleBackToExit.android.tsx"
import { useAndroidDoubleBackToExit } from 'tempest-react-native-sdk/android';

export function DoubleBackToExit() {
  useAndroidDoubleBackToExit({ message: 'Press back again to exit' });
  return null;
}
```

The default version does nothing:

```tsx title="src/components/DoubleBackToExit.tsx"
export function DoubleBackToExit() {
  return null;
}
```

## Putting it together on the tasks tab

```tsx title="src/app/(tabs)/index.tsx"
import { StyleSheet, View } from 'react-native';

import { describeApiError } from 'tempest-react-native-sdk/http';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import {
  Badge,
  ErrorState,
  ListSection,
  ListTile,
  Spinner,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { useTodos } from '../../api/todos';
import { AddTaskButton } from '../../components/AddTaskButton';
import { DoubleBackToExit } from '../../components/DoubleBackToExit';

export default function TasksScreen() {
  const todos = useTodos();

  return (
    <View style={styles.root}>
      <DoubleBackToExit />
      <ScreenLayout edges={['top', 'left', 'right']}>
        <ThemedText type="title">My tasks</ThemedText>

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
      <AddTaskButton />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
```

??? info "What else is in `/ios`"
    Real SwiftUI controls via `@expo/ui`: `DatePicker`, `Select`, `Switch` and
    `ContextMenu`; `NativeSheet`, the SwiftUI sheet with detents (`medium`, `large`, a
    fraction or a fixed height), grabber and swipe to dismiss; `GlassSurface` and
    `useLiquidGlass` for iOS 26 Liquid Glass; `SFSymbol`
    with typed names (a typo doesn't compile).

??? info "What else is in `/android`"
    Jetpack Compose controls: `MaterialDatePicker` and `MaterialChipGroup`; snackbar
    (`MaterialSnackbarProvider` + `useMaterialSnackbar`) and `showAndroidToast`;
    `useAndroidBackHandler` to handle back presses; and `useMaterialYouThemeOverrides`,
    which turns the device's dynamic colors into theme overrides.

!!! tip "The full contract"
    Which rules apply to the platform subpaths, and why the root never imports them, is in
    [Platform contract](../advanced/platform-contract.md).

!!! check "Did it work?"
    On Android: the FAB shows in the corner, and pressing back on the list shows the
    warning before exiting. On iPhone: saving a task gives a success tap. On the web: the
    regular button is still there.

## 4. Charts, auth, tabular and WebRTC (new in 0.2.0)

Beyond platform APIs, four domain subpaths gained new building blocks:

- **`/charts` (`RadarChart` + scales):**
  `RadarChart` plots series on a polygonal `react-native-svg` grid, and
  `sequentialScale` / `divergingScale` / `scaleSteps` return resolved hex colors for
  the active theme (`light` or `dark`) instead of CSS variables.
- **`/auth` (`createTempestAuth`):**
  turn-key preset wiring `createAuthStore`, `createApiClient` and `createSecureStorage`
  (Keychain/Keystore via `expo-secure-store`). Strictly validates `access_token`, runs
  `parseUser` before committing the session and awaits in-flight refreshes on `logout()`.
- **`/tabular` (`loadEdgePackage`):**
  reads and validates `manifest.json` (`SUPPORTED_MANIFEST_SCHEMA`), caches in memory
  and selects `compact` or `onnx` (falling back to `compact` when
  `onnxruntime-react-native` is absent).
- **`/webrtc` (data channels):**
  `createPeerMesh` now exposes `openDataChannel(peerId, label, init)` plus
  `onDataChannel` and `onDataMessage` callbacks. Offerers open an internal bootstrap
  channel (`BOOTSTRAP_DATA_CHANNEL_LABEL = '__tempest_bootstrap__'`) so SCTP is in the
  initial offer; a web peer answering offers from this SDK should ignore that same label
  in its `ondatachannel` handler.

```tsx
import { createTempestAuth } from 'tempest-react-native-sdk/auth';
import { RadarChart, sequentialScale } from 'tempest-react-native-sdk/charts';
import { loadEdgePackage } from 'tempest-react-native-sdk/tabular';
import { createPeerMesh } from 'tempest-react-native-sdk/webrtc';

const color = sequentialScale({ min: 0, max: 100, theme: 'dark' });
const auth = createTempestAuth({ baseURL: 'https://api.example.com', mePath: '/api/auth/me' });
const pkg = await loadEdgePackage('https://cdn.example.com/models/risk');
const mesh = createPeerMesh({
  slots: [{ name: 'mic', kind: 'audio' }],
  send,
  onDataMessage: (peerId, label, data) => console.log(peerId, label, data),
});
```

## Charts and live trip maps (`/charts` and `/geo`)

Cartesian charts (`AreaChart`, `BarChart`, `LineChart`) support `xAxisFormatter`,
`tooltipLabelFormatter`, `referenceLines` (extending the Y domain) and `seriesStyle`
(`dashed`, `strokeWidth`). All five charts (`Area`, `Bar`, `Line`, `Pie`, `Radar`) accept
`loading` and `emptyState` without mounting `<Svg>`:

```tsx
import { LineChart } from 'tempest-react-native-sdk/charts';

<LineChart
  data={metrics}
  index="ts"
  categories={['p50', 'p95']}
  xAxisFormatter={(raw) => new Date(Number(raw)).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
  referenceLines={[{ y: 250, label: 'SLA 250 ms' }]}
  seriesStyle={{ p95: { dashed: true, strokeWidth: 2 } }}
  loading={isLoading}
/>
```

For live tracking, use `LiveRouteMap` and `LiveRouteMapLegend` from `/geo`:

```tsx
import { LiveRouteMap, LiveRouteMapLegend } from 'tempest-react-native-sdk/geo';

<LiveRouteMap
  route={route}
  trail={trail}
  markers={markers}
  vehicle={{ position, heading, label: 'Bus 42' }}
  follow
  etaLabel="Estimated arrival in 6 minutes"
/>
<LiveRouteMapLegend />
```

!!! tip "Dragging and follow mode"
    Dragging the map while `follow` is active pauses auto-panning and shows the
    **Recenter** button. Inside a vertical `ScrollView`, pass `panEnabled={false}` so
    dragging does not fight scrolling. When `roads` is provided, both vehicle and trail
    snap to the road graph offline via HMM matching.

## Recap

- Single-platform APIs come from `/ios` or `/android`.
- Off their platform they throw in development: always guard the call.
- `Platform.OS` for one-off calls; `.android.tsx`/`.ios.tsx` files for components and
  hooks.

🎉 **Congratulations, you finished the tutorial!** Your app has its own theme, tabs, API
data, a validated form, saved preferences and native touches on each platform.

From here, the [Advanced guide](../advanced/subpaths.md) digs into subpaths, testing and
the development workflow, and the [Reference](../reference/subpaths.md) lists everything
the package exports.
