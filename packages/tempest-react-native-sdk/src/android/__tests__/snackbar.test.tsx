import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform, Pressable, Text, ToastAndroid } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import {
  MaterialSnackbarProvider,
  showAndroidToast,
  useMaterialSnackbar,
} from '../components/MaterialSnackbar';
import { snackbarCalls } from '../__mocks__/jetpackCompose';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../__mocks__/jetpackCompose'));
jest.setTimeout(20_000);

const originalOS = Platform.OS;
const globals = globalThis as unknown as { __DEV__: boolean };

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

function Trigger({ onResult }: { onResult: (result: string) => void }) {
  const { show } = useMaterialSnackbar();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => show({ message: 'Item removido', actionLabel: 'Desfazer' }).then(onResult)}>
      <Text>Remover</Text>
    </Pressable>
  );
}

beforeEach(() => {
  setOS('android');
  snackbarCalls.length = 0;
});
afterEach(() => {
  setOS(originalOS);
  globals.__DEV__ = true;
  jest.restoreAllMocks();
});

test('show() forwards the options to the Compose host and resolves its result', async () => {
  const onResult = jest.fn();
  const { getByRole, getByTestId } = await render(
    <MaterialSnackbarProvider containerColor="#000000" dismissActionContentColor="#FFFFFF">
      <Trigger onResult={onResult} />
    </MaterialSnackbarProvider>
  );
  expect(getByTestId('compose-snackbar').props.containerColor).toBe('#000000');
  expect(getByTestId('compose-snackbar').props.dismissActionContentColor).toBe('#FFFFFF');
  await act(async () => {
    fireEvent.press(getByRole('button', { name: 'Remover' }));
  });
  expect(snackbarCalls).toEqual([{ message: 'Item removido', actionLabel: 'Desfazer' }]);
  expect(onResult).toHaveBeenCalledWith('actionPerformed');
});

test('useMaterialSnackbar outside the provider throws on Android', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  await expect(render(<Trigger onResult={jest.fn()} />)).rejects.toThrow(
    'useMaterialSnackbar must be used inside a MaterialSnackbarProvider.'
  );
});

test('in production off Android the provider keeps children and show resolves dismissed', async () => {
  setOS('ios');
  globals.__DEV__ = false;
  const onResult = jest.fn();
  const { getByRole, queryByTestId } = await render(
    <MaterialSnackbarProvider>
      <Trigger onResult={onResult} />
    </MaterialSnackbarProvider>
  );
  expect(queryByTestId('compose-host')).toBeNull();
  await act(async () => {
    fireEvent.press(getByRole('button', { name: 'Remover' }));
  });
  expect(onResult).toHaveBeenCalledWith('dismissed');
});

test('showAndroidToast maps the duration to ToastAndroid', () => {
  const show = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
  showAndroidToast('Salvo', 'long');
  expect(show).toHaveBeenCalledWith('Salvo', ToastAndroid.LONG);
});

test('showAndroidToast throws on iOS in development', () => {
  setOS('ios');
  expect(() => showAndroidToast('Salvo')).toThrow('showAndroidToast is Android-only');
});

test.each([
  [48, 48],
  [0, 16],
])('with a bottom inset of %d the snackbar sits %d above the edge', async (inset, bottom) => {
  const { getByTestId } = await render(
    <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: inset }}>
      <MaterialSnackbarProvider>
        <Text>App</Text>
      </MaterialSnackbarProvider>
    </SafeAreaInsetsContext.Provider>
  );
  expect(getByTestId('material-snackbar-layer')).toHaveStyle({ bottom });
});
