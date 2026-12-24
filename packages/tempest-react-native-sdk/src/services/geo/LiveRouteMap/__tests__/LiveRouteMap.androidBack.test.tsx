import 'react-native-gesture-handler/jestSetup';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { BackHandler, Platform, Text } from 'react-native';

import { renderWithTempestProviders } from '../../../testing';
import { LiveRouteMap } from '../index';

const ROUTE = [
  { latitude: -23.5505, longitude: -46.6333 },
  { latitude: -23.555, longitude: -46.64 },
];

const MARKERS = [
  {
    id: 'origin',
    latitude: -23.5505,
    longitude: -46.6333,
    label: 'Praça da Sé',
    kind: 'origin' as const,
    content: <Text>3 embarcam</Text>,
  },
  {
    id: 'stop-no-content',
    latitude: -23.555,
    longitude: -46.64,
    label: 'Estação Luz',
    kind: 'destination' as const,
  },
];

type BackPressHandler = () => boolean | null | undefined;

const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');

function setPlatformOs(os: 'android' | 'ios') {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
}

describe('LiveRouteMap Android back handling', () => {
  let capturedHandler: BackPressHandler | undefined;
  let removeMock: jest.Mock;
  let addListenerSpy: jest.SpyInstance;

  beforeEach(() => {
    capturedHandler = undefined;
    removeMock = jest.fn();
    addListenerSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_event, handler) => {
        capturedHandler = handler as BackPressHandler;
        return { remove: removeMock };
      });
  });

  afterEach(() => {
    if (originalPlatformDescriptor) {
      Object.defineProperty(Platform, 'OS', originalPlatformDescriptor);
    }
    jest.restoreAllMocks();
  });

  it('closes the open marker panel, calls onMarkerOpenChange(null), and returns true on Android back', async () => {
    setPlatformOs('android');
    const onMarkerOpenChange = jest.fn();

    await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} markers={MARKERS} onMarkerOpenChange={onMarkerOpenChange} />,
    );

    await fireEvent.press(screen.getByTestId('live-route-marker-origin'));
    expect(screen.getByTestId('live-route-marker-panel')).toBeOnTheScreen();
    expect(addListenerSpy).toHaveBeenCalledTimes(1);
    expect(addListenerSpy).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));

    let handled: boolean | null | undefined;
    await act(async () => {
      handled = capturedHandler?.();
    });

    expect(handled).toBe(true);
    expect(onMarkerOpenChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByTestId('live-route-marker-panel')).toBeNull();
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('does not register a back listener on Android when the panel is closed', async () => {
    setPlatformOs('android');

    await renderWithTempestProviders(<LiveRouteMap route={ROUTE} markers={MARKERS} />);

    expect(addListenerSpy).not.toHaveBeenCalled();
  });

  it('does not register a back listener on Android when pressing a marker without content', async () => {
    setPlatformOs('android');

    await renderWithTempestProviders(<LiveRouteMap route={ROUTE} markers={MARKERS} />);

    await fireEvent.press(screen.getByTestId('live-route-marker-stop-no-content'));
    expect(screen.queryByTestId('live-route-marker-panel')).toBeNull();
    expect(addListenerSpy).not.toHaveBeenCalled();
  });

  it('removes the back listener when closing the panel with the close button', async () => {
    setPlatformOs('android');

    await renderWithTempestProviders(<LiveRouteMap route={ROUTE} markers={MARKERS} />);

    await fireEvent.press(screen.getByTestId('live-route-marker-origin'));
    expect(addListenerSpy).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('live-route-panel-close'));
    expect(screen.queryByTestId('live-route-marker-panel')).toBeNull();
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('removes the back listener when unmounting with an open panel', async () => {
    setPlatformOs('android');

    const { unmount } = await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} markers={MARKERS} />,
    );

    await fireEvent.press(screen.getByTestId('live-route-marker-origin'));
    expect(addListenerSpy).toHaveBeenCalledTimes(1);

    await unmount();
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('does not register a back listener on iOS when the panel is open', async () => {
    setPlatformOs('ios');

    await renderWithTempestProviders(<LiveRouteMap route={ROUTE} markers={MARKERS} />);

    await fireEvent.press(screen.getByTestId('live-route-marker-origin'));
    expect(screen.getByTestId('live-route-marker-panel')).toBeOnTheScreen();
    expect(addListenerSpy).not.toHaveBeenCalled();
  });
});
