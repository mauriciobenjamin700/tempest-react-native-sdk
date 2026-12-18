import { render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { IOSNativeDemo } from '../index';

jest.mock('tempest-react-native-sdk/ios', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const stub = (name: string) => {
    function IOSComponentStub() {
      return createElement(Text, null, `ios:${name}`);
    }
    return IOSComponentStub;
  };
  return {
    ContextMenu: stub('ContextMenu'),
    DatePicker: stub('DatePicker'),
    GlassSurface: stub('GlassSurface'),
    NativeSheet: stub('NativeSheet'),
    Select: stub('Select'),
    SFSymbol: stub('SFSymbol'),
    Switch: stub('Switch'),
    HAPTIC_PRESETS: { selection: 'tick' },
    triggerHaptic: jest.fn(),
  };
});

describe('IOSNativeDemo', () => {
  afterEach(() => jest.restoreAllMocks());

  test('renders the iOS stage on iOS', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    const { getByText, getAllByText, queryByText } = await render(<IOSNativeDemo />);

    expect(getByText('ios:GlassSurface')).toBeTruthy();
    expect(getByText('ios:DatePicker')).toBeTruthy();
    expect(getAllByText('ios:Select')).toHaveLength(2);
    expect(getByText('ios:ContextMenu')).toBeTruthy();
    expect(getByText('ios:NativeSheet')).toBeTruthy();
    expect(queryByText('Disponível apenas no iOS')).toBeNull();
  });

  test.each(['android', 'web'] as const)('explains instead of rendering on %s', async (os) => {
    jest.replaceProperty(Platform, 'OS', os);

    const { getByText, queryByText } = await render(<IOSNativeDemo />);

    expect(getByText('Disponível apenas no iOS')).toBeTruthy();
    expect(getByText(new RegExp(`Você está em "${os}"`))).toBeTruthy();
    expect(queryByText('ios:DatePicker')).toBeNull();
  });
});
