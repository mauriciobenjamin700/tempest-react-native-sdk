import { createElement, type ReactElement } from 'react';
import { View } from 'react-native';

import type {
  WebRtcConfiguration,
  WebRtcDisplayMediaConstraints,
  WebRtcMediaConstraints,
  WebRtcMediaStreamLike,
  WebRtcMediaStreamTrackLike,
  WebRtcPeerConnectionLike,
  WebRtcTransceiverLike,
  WebRtcViewProps,
  WebRtcSessionDescriptionInit,
} from '../runtimeTypes';
import type { WebRtcSendParametersLike } from '../types';

let nextId = 0;

/**
 * Return a fresh id with a prefix.
 *
 * @param prefix - Readable prefix.
 * @returns The id.
 */
function id(prefix: string): string {
  nextId += 1;
  return `${prefix}-${nextId}`;
}

/** A track that records `stop()`. */
export class FakeTrack implements WebRtcMediaStreamTrackLike {
  readonly id: string = id('track');
  enabled = true;
  readyState = 'live';
  onended: ((event: never) => void) | null = null;
  stopped = false;

  constructor(public readonly kind: string) {}

  stop(): void {
    this.stopped = true;
    this.readyState = 'ended';
  }

  /** Simulates the remote side ending the track. */
  end(): void {
    this.readyState = 'ended';
    (this.onended as ((event: unknown) => void) | null)?.({});
  }
}

/** A stream over fake tracks; `toURL()` is `stream:<id>`. */
export class FakeStream implements WebRtcMediaStreamLike {
  readonly id: string = id('stream');

  constructor(public readonly tracks: WebRtcMediaStreamTrackLike[]) {}

  getTracks(): WebRtcMediaStreamTrackLike[] {
    return [...this.tracks];
  }

  getAudioTracks(): WebRtcMediaStreamTrackLike[] {
    return this.tracks.filter((track) => track.kind === 'audio');
  }

  getVideoTracks(): WebRtcMediaStreamTrackLike[] {
    return this.tracks.filter((track) => track.kind === 'video');
  }

  toURL(): string {
    return `stream:${this.id}`;
  }
}

/** A sender that records the tracks and parameters written on it. */
export class FakeSender {
  track: WebRtcMediaStreamTrackLike | null = null;
  replaced: (WebRtcMediaStreamTrackLike | null)[] = [];
  parameters: WebRtcSendParametersLike = { encodings: [] };

  getParameters(): WebRtcSendParametersLike {
    return JSON.parse(JSON.stringify(this.parameters)) as WebRtcSendParametersLike;
  }

  async setParameters(parameters: WebRtcSendParametersLike): Promise<void> {
    this.parameters = parameters;
  }

  async replaceTrack(track: WebRtcMediaStreamTrackLike | null): Promise<void> {
    this.track = track;
    this.replaced.push(track);
  }
}

/** A transceiver; `mid` is filled in when a description is applied. */
export class FakeTransceiver implements WebRtcTransceiverLike {
  mid: string | null = null;
  direction: string;
  readonly sender = new FakeSender();

  constructor(
    public readonly kind: 'audio' | 'video',
    direction: string
  ) {
    this.direction = direction;
  }
}

/**
 * Build the SDP a fake connection produces: one `m=` line per transceiver,
 * which is all the fake answerer reads back.
 *
 * @param kind - `offer` or `answer`.
 * @param transceivers - The transceivers in order.
 * @returns The SDP text.
 */
function fakeSdp(kind: string, transceivers: FakeTransceiver[]): string {
  return [`v=0 ${kind}`, ...transceivers.map((t) => `m=${t.kind} 9 UDP/TLS/RTP/SAVPF 111`)].join(
    '\r\n'
  );
}

/** A peer connection that negotiates against another fake through SDP text. */
export class FakePeerConnection implements WebRtcPeerConnectionLike {
  connectionState: RTCPeerConnectionState = 'new';
  localDescription: { type: string; sdp: string } | null = null;
  remoteDescription: WebRtcSessionDescriptionInit | null = null;
  transceivers: FakeTransceiver[] = [];
  candidates: RTCIceCandidateInit[] = [];
  closed = false;
  onicecandidate: ((event: never) => void) | null = null;
  ontrack: ((event: never) => void) | null = null;
  onconnectionstatechange: ((event: never) => void) | null = null;
  onnegotiationneeded: ((event: never) => void) | null = null;

  constructor(public readonly configuration?: WebRtcConfiguration) {
    fakeWebRtc.connections.push(this);
  }

  async createOffer(): Promise<WebRtcSessionDescriptionInit> {
    return { type: 'offer', sdp: fakeSdp('offer', this.transceivers) };
  }

  async createAnswer(): Promise<WebRtcSessionDescriptionInit> {
    return { type: 'answer', sdp: fakeSdp('answer', this.transceivers) };
  }

  async setLocalDescription(description: WebRtcSessionDescriptionInit): Promise<void> {
    this.transceivers.forEach((transceiver, index) => {
      transceiver.mid ??= String(index);
    });
    this.localDescription = { type: description.type, sdp: description.sdp };
  }

  async setRemoteDescription(description: WebRtcSessionDescriptionInit): Promise<void> {
    this.remoteDescription = description;
    if (description.type !== 'offer' || this.transceivers.length > 0) return;
    const kinds = description.sdp.match(/^m=(audio|video)/gm) ?? [];
    this.transceivers = kinds.map((line, index) => {
      const transceiver = new FakeTransceiver(line.slice(2) as 'audio' | 'video', 'recvonly');
      transceiver.mid = String(index);
      return transceiver;
    });
  }

  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (this.remoteDescription === null) throw new Error('InvalidStateError: no remote description');
    this.candidates.push(candidate);
  }

  addTransceiver(kind: 'audio' | 'video', init: { direction: 'sendrecv' }): FakeTransceiver {
    const transceiver = new FakeTransceiver(kind, init.direction);
    this.transceivers.push(transceiver);
    return transceiver;
  }

  getTransceivers(): FakeTransceiver[] {
    return [...this.transceivers];
  }

  async getStats(): Promise<Map<string, unknown>> {
    return new Map<string, unknown>([
      ['cp', { type: 'candidate-pair', nominated: true, state: 'succeeded', currentRoundTripTime: 0.05 }],
    ]);
  }

  close(): void {
    this.closed = true;
    this.connectionState = 'closed';
  }

  /**
   * Moves to a connection state and fires the handler.
   *
   * @param state - The new state.
   */
  setState(state: RTCPeerConnectionState): void {
    this.connectionState = state;
    (this.onconnectionstatechange as ((event: unknown) => void) | null)?.({});
  }

  /**
   * Fires `onicecandidate`.
   *
   * @param candidate - The candidate, or `null` for end of gathering.
   */
  emitCandidate(candidate: { candidate: string; sdpMid: string; sdpMLineIndex: number } | null): void {
    (this.onicecandidate as ((event: unknown) => void) | null)?.({ candidate });
  }

  /**
   * Fires `ontrack` for the transceiver at `index`.
   *
   * @param index - Transceiver position.
   * @param track - The inbound track.
   * @param streams - The streams the sender named.
   */
  emitTrack(index: number, track: FakeTrack, streams: FakeStream[] = []): void {
    const transceiver = this.transceivers[index];
    (this.ontrack as ((event: unknown) => void) | null)?.({ transceiver, track, streams });
  }
}

/**
 * Renders a `View` carrying the props, so tests can read `streamURL`.
 *
 * @param props - `RTCView` props.
 * @returns A view.
 */
function FakeRTCView(props: WebRtcViewProps): ReactElement {
  return createElement(View, { ...props, testID: props.testID ?? 'rtc-view' });
}

/**
 * Stand-in for the `react-native-webrtc` module namespace.
 *
 * Install it with
 * `jest.doMock('react-native-webrtc', () => require('<path>/fakeWebRtc').fakeWebRtc)`
 * after `jest.resetModules()`, and call {@link fakeWebRtc.reset} between tests.
 */
export const fakeWebRtc = {
  connections: [] as FakePeerConnection[],
  userMediaError: null as unknown,
  userMediaCalls: [] as WebRtcMediaConstraints[],
  displayMediaError: null as unknown,
  displayMediaCalls: [] as (WebRtcDisplayMediaConstraints | undefined)[],
  displayMediaImpl: null as ((constraints?: WebRtcDisplayMediaConstraints) => Promise<FakeStream>) | null,
  streams: [] as FakeStream[],
  reset(): void {
    this.connections = [];
    this.userMediaError = null;
    this.userMediaCalls = [];
    this.displayMediaError = null;
    this.displayMediaCalls = [];
    this.displayMediaImpl = null;
    this.streams = [];
  },
  RTCPeerConnection: FakePeerConnection,
  MediaStream: FakeStream,
  RTCView: FakeRTCView,
  mediaDevices: {
    async getUserMedia(constraints: WebRtcMediaConstraints): Promise<FakeStream> {
      fakeWebRtc.userMediaCalls.push(constraints);
      if (fakeWebRtc.userMediaError !== null) throw fakeWebRtc.userMediaError;
      const tracks: FakeTrack[] = [];
      if (constraints.audio) tracks.push(new FakeTrack('audio'));
      if (constraints.video) tracks.push(new FakeTrack('video'));
      const stream = new FakeStream(tracks);
      fakeWebRtc.streams.push(stream);
      return stream;
    },
    async getDisplayMedia(constraints?: WebRtcDisplayMediaConstraints): Promise<FakeStream> {
      fakeWebRtc.displayMediaCalls.push(constraints);
      if (fakeWebRtc.displayMediaImpl !== null) return fakeWebRtc.displayMediaImpl(constraints);
      if (fakeWebRtc.displayMediaError !== null) throw fakeWebRtc.displayMediaError;
      const stream = new FakeStream([new FakeTrack('video')]);
      fakeWebRtc.streams.push(stream);
      return stream;
    },
    async enumerateDevices(): Promise<unknown> {
      return [
        { deviceId: 'cam-front', groupId: 'g1', kind: 'videoinput', label: 'Front', facing: 'front' },
        { deviceId: 'mic', groupId: 'g2', kind: 'audioinput', label: 'Mic' },
      ];
    },
  },
};
