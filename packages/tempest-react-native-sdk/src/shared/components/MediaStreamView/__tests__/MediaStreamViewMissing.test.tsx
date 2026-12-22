import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { WebRtcUnavailableError } from '../../../../services/webrtc/runtime';
import type { WebRtcMediaStreamLike } from '../../../../services/webrtc/runtimeTypes';
import { MediaStreamView } from '..';

const stream = { toURL: () => 'stream-1' } as unknown as WebRtcMediaStreamLike;

jest.mock('react-native-webrtc', () => {
  throw new Error("Cannot find module 'react-native-webrtc'");
});

describe('MediaStreamView without react-native-webrtc', () => {
  it('renders the fallback when one is given', async () => {
    await render(<MediaStreamView stream={null} fallback={<Text>Calls need a development build</Text>} />);
    expect(screen.getByText('Calls need a development build')).toBeTruthy();
  });

  it('renders nothing for a null stream without a fallback, without loading the library', async () => {
    const view = await render(<MediaStreamView stream={null} />);
    expect(view.toJSON()).toBeNull();
  });

  it('throws the typed error for a stream without a fallback', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<MediaStreamView stream={stream} />)).rejects.toThrow(WebRtcUnavailableError);
  });
});
