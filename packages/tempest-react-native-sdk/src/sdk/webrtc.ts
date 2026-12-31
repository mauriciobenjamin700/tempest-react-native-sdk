/**
 * `tempest-react-native-sdk/webrtc` entry.
 *
 * Media capture, peer connections and the mesh run on `react-native-webrtc`,
 * an optional peer dependency loaded on first use: without it this entry
 * still bundles and the pure helpers (Opus SDP tuning, sender bitrate, link
 * stats, mesh quality) work, while capturing or connecting throws
 * `WebRtcUnavailableError`. Installing it takes
 * `npx expo install react-native-webrtc @config-plugins/react-native-webrtc`,
 * the `"@config-plugins/react-native-webrtc"` entry in the `plugins` of
 * app.json, and a development build (Expo Go does not include it).
 */
export { type MediaAccessError, type MediaAccessErrorKind } from '../services/audio/microphone';
export {
  classifyMediaError,
  enumerateMediaDevices,
  getUserMedia,
  stopMediaStream,
  type MediaDeviceKindLabel,
} from '../services/webrtc/capture';
export {
  createLinkStatsSampler,
  readAvailableOutgoingKbps,
  readQualityLimitation,
  readRelayed,
  readRoundTripMs,
  type LinkStats,
  type LinkStatsKind,
  type LinkStatsSampler,
  type LinkStatsSamplerOptions,
} from '../services/webrtc/linkStats';
export { resolveDegradation, scaleForRoom } from '../services/webrtc/meshQuality';
export {
  MESH_DATA_QUEUE_LIMIT,
  type MeshData,
  type MeshDataListener,
} from '../services/webrtc/meshData';
export {
  type MeshMessage,
  type MeshPeer,
  type MeshSlot,
  type MeshSlotKind,
  type MeshState,
  type MeshStatsOptions,
  type PeerMeshOptions,
} from '../services/webrtc/meshTypes';
export {
  BOOTSTRAP_DATA_CHANNEL_LABEL,
  createPeerMesh,
  type PeerMesh,
} from '../services/webrtc/peerMesh';
export {
  isWebRtcAvailable,
  WEBRTC_CONFIG_PLUGIN,
  WEBRTC_PACKAGE,
  WebRtcUnavailableError,
} from '../services/webrtc/runtime';
export {
  type WebRtcConfiguration,
  type WebRtcDataChannelEventLike,
  type WebRtcDataChannelInit,
  type WebRtcDataChannelLike,
  type WebRtcDisplayMediaConstraints,
  type WebRtcEventHandler,
  type WebRtcIceCandidateEventLike,
  type WebRtcMediaConstraints,
  type WebRtcMediaDeviceInfo,
  type WebRtcMediaStreamLike,
  type WebRtcMediaStreamTrackLike,
  type WebRtcPeerConnectionLike,
  type WebRtcRtpSenderLike,
  type WebRtcSessionDescriptionInit,
  type WebRtcSessionDescriptionLike,
  type WebRtcTrackConstraints,
  type WebRtcTrackEventLike,
  type WebRtcTransceiverLike,
} from '../services/webrtc/runtimeTypes';
export {
  getDisplayMedia,
  isScreenCaptureSupported,
  ScreenCaptureUnavailableError,
} from '../services/webrtc/screenCapture';
export { setSenderBitrate } from '../services/webrtc/senderBitrate';
export {
  setTunedLocalDescription,
  tuneOpus,
  type OpusProfile,
  type OpusProfileMap,
  type TunedDescriptionResult,
} from '../services/webrtc/opusSdp';
export {
  type MeshQuality,
  type WebRtcDescriptionTarget,
  type WebRtcEncodingLike,
  type WebRtcSenderLike,
  type WebRtcSendParametersLike,
  type WebRtcStatsReportLike,
  type WebRtcStatsSource,
} from '../services/webrtc/types';
export {
  MediaStreamView,
  type MediaStreamViewProps,
} from '../shared/components/MediaStreamView';
export { useLinkStats, type UseLinkStatsOptions } from '../shared/hooks/useLinkStats';
export {
  useScreenCapture,
  type ScreenCaptureStatus,
  type UseScreenCaptureOptions,
  type UseScreenCaptureResult,
} from '../shared/hooks/useScreenCapture';
export {
  useUserMedia,
  type UseUserMediaApi,
  type UseUserMediaOptions,
  type UserMediaStatus,
} from '../shared/hooks/useUserMedia';
