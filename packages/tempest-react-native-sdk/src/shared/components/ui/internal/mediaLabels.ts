/** Texts of `AudioPlayer`; each defaults to its `tempest.audioPlayer.*` key. */
export type AudioPlayerLabels = {
  play: string;
  pause: string;
  seek: string;
};

/** Texts of `AudioRecorder`; each defaults to its `tempest.audioRecorder.*` key. */
export type AudioRecorderLabels = {
  record: string;
  stop: string;
  pause: string;
  resume: string;
  retake: string;
  level: string;
  asking: string;
  denied: string;
  idleHint: string;
  recording: string;
  paused: string;
};

/** Texts of `VideoPlayer`; each defaults to its `tempest.videoPlayer.*` key. */
export type VideoPlayerLabels = {
  play: string;
  pause: string;
  seek: string;
  mute: string;
  unmute: string;
  rate: string;
  enterFullscreen: string;
};

/** Texts of `BarcodeScanner`; each defaults to its `tempest.barcodeScanner.*` key. `found` fills `{value}`. */
export type BarcodeScannerLabels = {
  paused: string;
  hint: string;
  found: string;
  torchOn: string;
  torchOff: string;
};
