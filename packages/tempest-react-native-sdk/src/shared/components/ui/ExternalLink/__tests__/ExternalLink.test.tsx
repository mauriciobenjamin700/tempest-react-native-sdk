import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

import { ExternalLink, type ExternalLinkProps } from '..';

const mockOpen = jest.fn((_url: string, _options?: unknown) => Promise.resolve({ type: 'opened' }));

jest.mock('expo-web-browser', () => ({
  WebBrowserPresentationStyle: { AUTOMATIC: 'automatic' },
  openBrowserAsync: (url: string, options?: unknown) => mockOpen(url, options),
}));

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Link: ({ children, onPress }: { children?: ReactNode; onPress?: (event: GestureResponderEvent) => void }) => (
      <Text onPress={onPress}>{children}</Text>
    ),
  };
});

function pressEvent(): GestureResponderEvent {
  return {
    defaultPrevented: false,
    preventDefault(this: { defaultPrevented: boolean }) {
      this.defaultPrevented = true;
    },
  } as unknown as GestureResponderEvent;
}

const URL = 'https://tempest.dev';
const previousOs = process.env.EXPO_OS;

beforeEach(() => {
  mockOpen.mockClear();
  process.env.EXPO_OS = 'ios';
});

afterAll(() => {
  process.env.EXPO_OS = previousOs;
});

describe('ExternalLink', () => {
  test('calls the app onPress and then opens the in-app browser', async () => {
    const onPress = jest.fn();
    await render(<ExternalLink href={URL} onPress={onPress}>Site</ExternalLink>);

    fireEvent.press(screen.getByText('Site'), pressEvent());

    expect(onPress).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mockOpen).toHaveBeenCalledWith(URL, { presentationStyle: 'automatic' }));
  });

  test('does not open the browser when the app onPress prevents the default', async () => {
    const onPress = jest.fn<void, Parameters<NonNullable<ExternalLinkProps['onPress']>>>((event) => event.preventDefault());
    await render(<ExternalLink href={URL} onPress={onPress}>Site</ExternalLink>);

    fireEvent.press(screen.getByText('Site'), pressEvent());

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(mockOpen).not.toHaveBeenCalled();
  });
});
