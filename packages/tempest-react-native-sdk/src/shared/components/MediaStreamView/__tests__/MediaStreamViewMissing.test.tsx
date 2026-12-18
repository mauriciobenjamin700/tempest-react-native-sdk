import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { WebRtcUnavailableError } from '../../../../services/webrtc/runtime';
import { MediaStreamView } from '..';

jest.mock('react-native-webrtc', () => {
  throw new Error("Cannot find module 'react-native-webrtc'");
});

describe('MediaStreamView without react-native-webrtc', () => {
  it('renders the fallback when one is given', async () => {
    await render(<MediaStreamView stream={null} fallback={<Text>Calls need a development build</Text>} />);
    expect(screen.getByText('Calls need a development build')).toBeTruthy();
  });

  it('throws the typed error without a fallback', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<MediaStreamView stream={null} />)).rejects.toThrow(WebRtcUnavailableError);
  });
});
