import { fireEvent, render } from '@testing-library/react-native';
import { BackHandler, Platform } from 'react-native';

import { AndroidPlatformDemo } from '../components/demos/AndroidPlatformDemo';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../../../../../../packages/tempest-react-native-sdk/src/android/__mocks__/jetpackCompose'));

const originalOS = Platform.OS;

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

afterEach(() => {
  setOS(originalOS);
  jest.restoreAllMocks();
});

test('explains the Android-only entry on other platforms', async () => {
  setOS('ios');
  const { getByTestId, getByText } = await render(<AndroidPlatformDemo />);
  expect(getByTestId('android-platform-notice')).toBeTruthy();
  expect(getByText('Disponível só no Android')).toBeTruthy();
});

test('renders the Material showcase on Android and wires the back handler toggle', async () => {
  setOS('android');
  const add = jest.spyOn(BackHandler, 'addEventListener');
  const { getByText, getByRole, getAllByTestId } = await render(<AndroidPlatformDemo />);
  expect(getByText('Material You')).toBeTruthy();
  expect(getAllByTestId('compose-filter-chip')).toHaveLength(3);
  expect(getByRole('button', { name: 'Novo' })).toBeTruthy();
  expect(add).not.toHaveBeenCalled();
  await fireEvent.press(getByRole('switch', { name: 'Interceptar o botão voltar' }));
  expect(add).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));
});
