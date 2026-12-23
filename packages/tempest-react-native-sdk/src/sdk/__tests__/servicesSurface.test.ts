import * as FeatureFlags from '../feature-flags';
import * as Hooks from '../hooks';
import * as Media from '../media';
import * as Push from '../push';
import * as Telemetry from '../telemetry';
import * as Ui from '../ui';
import * as WebRtc from '../webrtc';

describe('services surface (#100)', () => {
  it('re-exports the flag hooks from /feature-flags, the same functions as /hooks', () => {
    expect(FeatureFlags.useFeatureFlag).toBe(Hooks.useFeatureFlag);
    expect(FeatureFlags.useFlagValue).toBe(Hooks.useFlagValue);
  });

  it('exports the Markdown parsers next to Markdown in /ui', () => {
    expect(Ui.parseMarkdown('# Title')).toEqual([
      expect.objectContaining({ type: 'heading', level: 1 }),
    ]);
    expect(typeof Ui.parseInline).toBe('function');
  });

  it('exports the new service helpers from their subpaths', () => {
    expect(typeof Telemetry.combineTelemetryAdapters).toBe('function');
    expect(typeof Push.getInitialPushResponse).toBe('function');
    expect(typeof Media.createUploadFormData).toBe('function');
    expect(WebRtc.MESH_DATA_QUEUE_LIMIT).toBeGreaterThan(0);
  });
});
