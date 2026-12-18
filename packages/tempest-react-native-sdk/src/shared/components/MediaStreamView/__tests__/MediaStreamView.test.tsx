import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { FakeStream, FakeTrack } from '../../../../services/webrtc/__testUtils__/fakeWebRtc';
import { MediaStreamView } from '..';

jest.mock('react-native-webrtc', () =>
  require('../../../../services/webrtc/__testUtils__/fakeWebRtc').fakeWebRtc
);

describe('MediaStreamView', () => {
  it('renders RTCView with the stream URL and the display props', async () => {
    const stream = new FakeStream([new FakeTrack('video')]);
    await render(<MediaStreamView stream={stream} mirror objectFit="contain" zOrder={1} testID="self" />);
    const view = screen.getByTestId('self');
    expect(view.props.streamURL).toBe(`stream:${stream.id}`);
    expect(view.props.mirror).toBe(true);
    expect(view.props.objectFit).toBe('contain');
    expect(view.props.zOrder).toBe(1);
  });

  it('renders nothing without a stream', async () => {
    await render(<MediaStreamView stream={null} fallback={<Text>no video</Text>} />);
    expect(screen.queryByTestId('rtc-view')).toBeNull();
    expect(screen.queryByText('no video')).toBeNull();
  });
});
