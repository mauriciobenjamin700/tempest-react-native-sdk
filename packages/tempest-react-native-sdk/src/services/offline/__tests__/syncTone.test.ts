import { syncToneFromState as badgeTone } from '../../../shared/components/ui/SyncStatusBadge/types';
import { syncToneFromState } from '../syncTone';

describe('syncToneFromState, the one tone rule of useSyncStatus and SyncStatusBadge (#99)', () => {
  test('the badge reuses the offline rule', () => {
    expect(badgeTone).toBe(syncToneFromState);
  });

  test.each([
    [{ phase: 'syncing', pending: 3 }, 'syncing'],
    [{ phase: 'offline', pending: 3 }, 'offline'],
    [{ phase: 'error', pending: 3 }, 'error'],
    [{ phase: 'idle', pending: 2 }, 'pending'],
    [{ phase: 'idle', pending: 0 }, 'idle'],
    [{ phase: 'paused', pending: 0 }, 'idle'],
    [{ phase: 'paused', pending: 1 }, 'pending'],
  ])('%p reads as %p', (state, tone) => {
    expect(syncToneFromState(state)).toBe(tone);
  });
});
