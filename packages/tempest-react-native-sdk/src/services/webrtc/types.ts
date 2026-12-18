/**
 * Anything `setLocalDescription` can be called on: a browser
 * `RTCPeerConnection` on web, a `react-native-webrtc` one on Android/iOS.
 *
 * Structural on purpose: this SDK does not depend on `react-native-webrtc`,
 * and its classes are not the DOM ones, so a nominal `RTCPeerConnection`
 * parameter would reject them at the type level for no runtime reason.
 */
export interface WebRtcDescriptionTarget {
  /** Applies a local description. */
  setLocalDescription(description: RTCSessionDescriptionInit): Promise<void>;
}

/**
 * One encoding of a sender's parameters, as far as the SDK writes it.
 *
 * `null` is allowed because `react-native-webrtc`'s encodings report an unset
 * cap as `null` where the DOM leaves the member out.
 */
export interface WebRtcEncodingLike {
  /** Bitrate ceiling, in bits per second. */
  maxBitrate?: number | null;
  /** Frame-rate ceiling. */
  maxFramerate?: number | null;
}

/**
 * Send parameters, structurally: what both a DOM `RTCRtpSendParameters` and a
 * `react-native-webrtc` one carry and the SDK reads or writes.
 */
export interface WebRtcSendParametersLike {
  /** One entry per encoding; empty before negotiation. */
  encodings?: WebRtcEncodingLike[];
  /** What a video encoder gives up first; `null` in `react-native-webrtc` when unset. */
  degradationPreference?: string | null;
}

/** The part of an `RTCRtpSender` that `setSenderBitrate` touches. */
export interface WebRtcSenderLike {
  /** Reads the current send parameters. */
  getParameters(): WebRtcSendParametersLike;
  /** Writes back the object `getParameters` returned. */
  setParameters(parameters: WebRtcSendParametersLike): Promise<void>;
}

/**
 * A stats report: the `Map`-like object `getStats()` resolves with, both in
 * browsers and in `react-native-webrtc`. Only `forEach` is read.
 */
export interface WebRtcStatsReportLike {
  /** Visits every stats entry. */
  forEach(callback: (value: unknown) => void): void;
}

/** The part of a peer connection that link sampling reads. */
export interface WebRtcStatsSource {
  /** Resolves with a stats report. */
  getStats(): Promise<WebRtcStatsReportLike>;
  /** The connection state; sampling only runs while it is `"connected"`. */
  readonly connectionState?: string;
}

/** Encoder limits, before the room divides them. Same shape as the web SDK. */
export interface MeshQuality {
  /** Cap per video slot, in kbps. `null` leaves that slot uncapped. Divided by the size of the room. */
  video?: Record<string, number | null>;
  /** Cap per audio slot, in **bps**, matching `setSenderBitrate`. Never divided. */
  audio?: Record<string, number>;
  /** Frame ceiling written onto every video encoding. */
  maxFramerate?: number;
  /** What a video encoder gives up first. */
  degradationPreference?: RTCDegradationPreference;
  /**
   * Which video slot decides whether `maintain-framerate` still holds.
   * Without it the largest cap across every video slot decides.
   */
  degradationAnchor?: string;
  /** Total uplink to divide among the peers, in kbps. */
  uplinkBudgetKbps?: number;
  /** Floor each video slot keeps after the division, in kbps. */
  minVideoKbps?: number;
  /** Budget below which `maintain-framerate` is overridden. */
  fluidFloorKbps?: number;
}
