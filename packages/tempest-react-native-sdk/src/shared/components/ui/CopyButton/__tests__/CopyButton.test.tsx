import { act, fireEvent, render } from '@testing-library/react-native';
import { setStringAsync } from 'expo-clipboard';

import { CopyButton } from '../index';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

const setString = setStringAsync as jest.MockedFunction<typeof setStringAsync>;

describe('CopyButton', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setString.mockReset();
    setString.mockResolvedValue(true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('writes the value, flips to "Copied" and resets after the timeout', async () => {
    const onCopied = jest.fn();
    const onPress = jest.fn();
    const { getByRole, getByText } = await render(
      <CopyButton value="npm i x" locale="en" timeout={1000} onCopied={onCopied} onPress={onPress} />
    );

    await fireEvent.press(getByRole('button', { name: 'Copy' }));
    expect(setString).toHaveBeenCalledWith('npm i x');
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(getByText('Copied')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(getByText('Copy')).toBeTruthy();
  });

  test('pt-BR labels', async () => {
    const { getByRole, getByText } = await render(<CopyButton value="x" locale="pt-BR" />);
    await fireEvent.press(getByRole('button', { name: 'Copiar' }));
    expect(getByText('Copiado')).toBeTruthy();
  });

  test('stays in the idle state when the write fails or is refused', async () => {
    const onCopied = jest.fn();
    setString.mockRejectedValueOnce(new Error('denied'));
    const { getByRole, getByText } = await render(<CopyButton value="x" locale="en" onCopied={onCopied} />);
    await fireEvent.press(getByRole('button'));
    setString.mockResolvedValueOnce(false);
    await fireEvent.press(getByRole('button'));
    expect(onCopied).not.toHaveBeenCalled();
    expect(getByText('Copy')).toBeTruthy();
  });

  test('custom children render in both states', async () => {
    const { getByRole, getByText } = await render(<CopyButton value="x">Copiar token</CopyButton>);
    await fireEvent.press(getByRole('button'));
    expect(getByText('Copiar token')).toBeTruthy();
  });

  test('a write that settles after unmount schedules no reset timer', async () => {
    let resolveWrite: (saved: boolean) => void = () => undefined;
    setString.mockReturnValueOnce(new Promise<boolean>((resolve) => (resolveWrite = resolve)));
    const onCopied = jest.fn();
    const schedule = jest.spyOn(globalThis, 'setTimeout');
    const { getByRole, unmount } = await render(<CopyButton value="x" timeout={4321} onCopied={onCopied} />);
    const pressed = fireEvent.press(getByRole('button'));
    await unmount();
    await act(async () => {
      resolveWrite(true);
      await pressed;
    });
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(schedule.mock.calls.some((call) => call[1] === 4321)).toBe(false);
    schedule.mockRestore();
  });
});
