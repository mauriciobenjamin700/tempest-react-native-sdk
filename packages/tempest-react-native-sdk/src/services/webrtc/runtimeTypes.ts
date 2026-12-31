import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { WebRtcSenderLike, WebRtcStatsSource } from './types';

/**
 * An event-handler slot on a `react-native-webrtc` object (`ontrack`,
 * `onicecandidate`, `onended`, ...).
 *
 * The parameter is `never` on purpose. The library types every handler as
 * `CallbackFunction<this, Event<string>>`, so a precise parameter type here
 * (`(event: WebRtcTrackEventLike) => void`) would make its classes fail this
 * structural contract for no runtime reason. With `never`, the library's
 * handlers fit and any handler written against the `...Like` event types can
 * still be assigned; the event shapes themselves are checked against the
 * library's real classes in the test suite.
 */
export type WebRtcEventHandler = ((event: never) => void) | null;

/** One local or remote media track. Structural view of `react-native-webrtc`'s `MediaStreamTrack`. */
export interface WebRtcMediaStreamTrackLike {
  /** Unique id of the track. */
  readonly id: string;
  /** `"audio"` or `"video"`. */
  readonly kind: string;
  /** Whether the track produces media; `false` sends silence or black frames. */
  enabled: boolean;
  /** `"live"` or `"ended"`. */
  readonly readyState: string;
  /** Stops the track and releases the device behind it. */
  stop(): void;
  /** Called when the track ends, e.g. when the remote side stops sending it. */
  onended: WebRtcEventHandler;
}

/**
 * A group of tracks. Structural view of `react-native-webrtc`'s `MediaStream`.
 *
 * Unlike the DOM one it is rendered by URL: pass `toURL()` to `RTCView`'s
 * `streamURL`, or the stream itself to `MediaStreamView`.
 */
export interface WebRtcMediaStreamLike {
  /** Unique id of the stream. */
  readonly id: string;
  /** Every track of the stream. */
  getTracks(): WebRtcMediaStreamTrackLike[];
  /** The audio tracks only. */
  getAudioTracks(): WebRtcMediaStreamTrackLike[];
  /** The video tracks only. */
  getVideoTracks(): WebRtcMediaStreamTrackLike[];
  /** The URL `RTCView` renders the stream from. */
  toURL(): string;
}

/** The part of an `RTCRtpSender` the mesh writes to: bitrate caps plus track swaps. */
export interface WebRtcRtpSenderLike extends WebRtcSenderLike {
  /** Puts `track` on the sender without renegotiating; `null` stops sending. */
  replaceTrack(track: WebRtcMediaStreamTrackLike | null): Promise<void>;
}

/** One negotiated media lane. Structural view of `RTCRtpTransceiver`. */
export interface WebRtcTransceiverLike {
  /** The m-line id; `null` until negotiated. */
  readonly mid: string | null;
  /** The preferred direction (`"sendrecv"`, `"recvonly"`, ...). */
  direction: string;
  /** The sending half. */
  readonly sender: WebRtcRtpSenderLike;
}

/**
 * A description handed to `setLocalDescription` / `setRemoteDescription`.
 *
 * Narrower than the DOM `RTCSessionDescriptionInit` (`sdp` is required)
 * because that is what `react-native-webrtc` accepts.
 */
export interface WebRtcSessionDescriptionInit {
  /** `"offer"`, `"answer"`, `"pranswer"` or `"rollback"`. */
  type: RTCSdpType;
  /** The SDP text. */
  sdp: string;
}

/** A local or remote session description. */
export interface WebRtcSessionDescriptionLike {
  /** `"offer"`, `"answer"`, ... */
  readonly type: string | null;
  /** The SDP text. */
  readonly sdp: string;
}

/** What `onicecandidate` receives. Structural view of `RTCIceCandidateEvent`. */
export interface WebRtcIceCandidateEventLike {
  /** The candidate, or `null` once gathering is complete. */
  readonly candidate: {
    readonly candidate: string;
    readonly sdpMid?: string | null;
    readonly sdpMLineIndex?: number | null;
  } | null;
}

/** What `ontrack` receives. Structural view of `RTCTrackEvent`. */
export interface WebRtcTrackEventLike {
  /** The streams the sender grouped the track into; may be empty. */
  readonly streams: readonly WebRtcMediaStreamLike[];
  /** The transceiver the track arrived on, which names its slot. */
  readonly transceiver: WebRtcTransceiverLike;
  /** The inbound track. */
  readonly track: WebRtcMediaStreamTrackLike | null;
}

/** Options of a peer connection. Same as the DOM `RTCConfiguration` subset the library honours. */
export interface WebRtcConfiguration {
  /** STUN/TURN servers. */
  iceServers?: RTCIceServer[];
  /** How media is bundled onto transports. */
  bundlePolicy?: 'balanced' | 'max-compat' | 'max-bundle';
  /** Whether RTCP shares the RTP transport. */
  rtcpMuxPolicy?: 'negotiate' | 'require';
  /** `"relay"` forces TURN. */
  iceTransportPolicy?: 'all' | 'relay';
  /** How many candidates to pre-gather. */
  iceCandidatePoolSize?: number;
}

/** Options passed to `RTCPeerConnection.createDataChannel`. */
export interface WebRtcDataChannelInit {
  ordered?: boolean;
  maxPacketLifeTime?: number;
  maxRetransmits?: number;
  protocol?: string;
  negotiated?: boolean;
  id?: number;
}

/** Structural view of a WebRTC `RTCDataChannel`. */
export interface WebRtcDataChannelLike {
  readonly label: string;
  readonly readyState: string;
  send(data: string | ArrayBuffer | ArrayBufferView): void;
  close(): void;
  addEventListener?(
    type: string,
    listener: (event: { data: string | ArrayBuffer | ArrayBufferView }) => void,
  ): void;
  removeEventListener?(
    type: string,
    listener: (event: { data: string | ArrayBuffer | ArrayBufferView }) => void,
  ): void;
  onopen: WebRtcEventHandler;
  onclose: WebRtcEventHandler;
  onmessage: WebRtcEventHandler;
  onerror: WebRtcEventHandler;
}

/** What `ondatachannel` receives. */
export interface WebRtcDataChannelEventLike {
  readonly channel: WebRtcDataChannelLike;
}

/**
 * The part of a `react-native-webrtc` `RTCPeerConnection` this SDK drives.
 *
 * Structural, like the rest of `/webrtc`: the SDK never imports the
 * library's classes, so it bundles without it. Cast to the library's
 * `RTCPeerConnection` for anything this view leaves out (`restartIce`,
 * `getSenders`, ...). Data channels are covered, as the optional
 * `createDataChannel`/`ondatachannel`.
 */
export interface WebRtcPeerConnectionLike extends WebRtcStatsSource {
  /** The connection state. */
  readonly connectionState: RTCPeerConnectionState;
  /** The applied local description, or `null`. */
  readonly localDescription: WebRtcSessionDescriptionLike | null;
  /** Creates an SDP offer. */
  createOffer(): Promise<WebRtcSessionDescriptionInit>;
  /** Creates an SDP answer to the applied remote offer. */
  createAnswer(): Promise<WebRtcSessionDescriptionInit>;
  /** Applies a local description. */
  setLocalDescription(description: WebRtcSessionDescriptionInit): Promise<void>;
  /** Applies the remote side's description. */
  setRemoteDescription(description: WebRtcSessionDescriptionInit): Promise<void>;
  /** Adds a remote ICE candidate; rejects while no remote description is set. */
  addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
  /** Allocates one m-line of `kind`. */
  addTransceiver(kind: 'audio' | 'video', init: { direction: 'sendrecv' }): WebRtcTransceiverLike;
  /** Every transceiver, including the ones a remote offer created. */
  getTransceivers(): WebRtcTransceiverLike[];
  /** Opens a data channel on this peer connection when supported. */
  createDataChannel?(label: string, init?: WebRtcDataChannelInit): WebRtcDataChannelLike;
  /** Closes the connection for good. */
  close(): void;
  /** Receives {@link WebRtcIceCandidateEventLike}. */
  onicecandidate: WebRtcEventHandler;
  /** Receives {@link WebRtcTrackEventLike}. */
  ontrack: WebRtcEventHandler;
  /** Receives {@link WebRtcDataChannelEventLike}. */
  ondatachannel?: WebRtcEventHandler;
  /** Fires when {@link connectionState} changes. */
  onconnectionstatechange: WebRtcEventHandler;
  /** Fires when the transceivers need a new offer. */
  onnegotiationneeded: WebRtcEventHandler;
}

/** Capture constraints for one kind of track. Same keys `react-native-webrtc` reads. */
export interface WebRtcTrackConstraints {
  /** Width in pixels, or a range. */
  width?: number | { exact?: number; ideal?: number; min?: number; max?: number };
  /** Height in pixels, or a range. */
  height?: number | { exact?: number; ideal?: number; min?: number; max?: number };
  /** Frames per second, or a range. */
  frameRate?: number | { exact?: number; ideal?: number; min?: number; max?: number };
  /** `"user"` (front) or `"environment"` (back). */
  facingMode?: string | { exact?: string; ideal?: string };
  /** A device from `enumerateMediaDevices`. */
  deviceId?: string | { exact?: string; ideal?: string };
  /** A device group from `enumerateMediaDevices`. */
  groupId?: string | { exact?: string; ideal?: string };
}

/** What `getUserMedia` captures. At least one of `audio` and `video` must be set. */
export interface WebRtcMediaConstraints {
  /** `true` for the default microphone, or constraints. */
  audio?: boolean | WebRtcTrackConstraints;
  /** `true` for the default camera, or constraints. */
  video?: boolean | WebRtcTrackConstraints;
}

/** One capture device, as `enumerateDevices` reports it on Android and iOS. */
export interface WebRtcMediaDeviceInfo {
  /** Pass as `deviceId` in {@link WebRtcTrackConstraints}. */
  deviceId: string;
  /** Devices that share hardware share a group. */
  groupId: string;
  /** `"audioinput"`, `"videoinput"` or `"audiooutput"`. */
  kind: string;
  /** Human-readable name. */
  label: string;
  /** Cameras only: `"front"` or `"environment"`. */
  facing?: string;
}

/** Constraints accepted by `react-native-webrtc`'s `mediaDevices.getDisplayMedia`. */
export interface WebRtcDisplayMediaConstraints {
  /** Android projection options forwarded to `WebRTCModule.getDisplayMedia`. */
  android?: {
    createConfigForDefaultDisplay?: boolean;
    resolutionScale?: number;
  };
}

/** The library's `mediaDevices` singleton, structurally. */
export interface WebRtcMediaDevicesLike {
  /** Opens the camera and/or microphone; asks for the OS permissions first. */
  getUserMedia(constraints: WebRtcMediaConstraints): Promise<WebRtcMediaStreamLike>;
  /** Captures the device screen when the binary and platform support it. */
  getDisplayMedia?(constraints?: WebRtcDisplayMediaConstraints): Promise<WebRtcMediaStreamLike>;
  /** Lists the capture devices. */
  enumerateDevices(): Promise<unknown>;
}

/** Props `RTCView` accepts, as far as `MediaStreamView` forwards them. */
export interface WebRtcViewProps {
  /** What `MediaStream.toURL()` returned. */
  streamURL?: string;
  /** Flips the picture horizontally, for a front-camera preview. */
  mirror?: boolean;
  /** How the video fills the view. */
  objectFit?: 'contain' | 'cover';
  /** Stacking order of overlapping video surfaces (Android). */
  zOrder?: number;
  /** Layout style. */
  style?: StyleProp<ViewStyle>;
  /** Test id. */
  testID?: string;
}

/** The slice of the `react-native-webrtc` module namespace this SDK uses. */
export interface WebRtcRuntime {
  /** The peer connection class. */
  RTCPeerConnection: new (configuration?: WebRtcConfiguration) => WebRtcPeerConnectionLike;
  /** The stream class, used to wrap a remote track the sender named no stream for. */
  MediaStream: new (tracks: WebRtcMediaStreamTrackLike[]) => WebRtcMediaStreamLike;
  /** Camera, microphone and device listing. */
  mediaDevices: WebRtcMediaDevicesLike;
  /** The native video surface. */
  RTCView: ComponentType<WebRtcViewProps>;
}
