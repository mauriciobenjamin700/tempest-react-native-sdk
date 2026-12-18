/**
 * `tempest-react-native-sdk/webrtc` entry.
 */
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
  type WebRtcSenderLike,
  type WebRtcStatsReportLike,
  type WebRtcStatsSource,
} from '../services/webrtc/types';
