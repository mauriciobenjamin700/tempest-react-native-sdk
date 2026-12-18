import type { MeshQuality } from './types';

/** Uplink assumed available when the caller names no budget, in kbps. */
const DEFAULT_UPLINK_BUDGET_KBPS = 6000;

/** Floor a video slot keeps after the division, in kbps. */
const DEFAULT_MIN_VIDEO_KBPS = 300;

/** Budget below which `maintain-framerate` stops being worth holding, in kbps. */
const DEFAULT_FLUID_FLOOR_KBPS = 900;

/**
 * Divide the video caps by the size of the room.
 *
 * A mesh sends one copy of everything per participant, so the uplink is the
 * shared resource and the caps are what compete for it. Nothing is divided while
 * the caller is alone with one peer — that is the case the largest sizes exist
 * for, and dividing a budget that is not being shared would make them
 * unreachable in the only call where they fit.
 *
 * The floor is what keeps the division honest: without it a busy room allocates
 * tens of kbps per stream, and everybody loses the picture instead of the excess
 * giving way.
 *
 * @param quality - The caps as asked for.
 * @param peers - How many links are live.
 * @returns The caps to actually apply. The input is never mutated, so a room
 *     that empties out climbs back to what was asked for.
 */
export function scaleForRoom(quality: MeshQuality, peers: number): MeshQuality {
  const video = quality.video ?? {};
  if (peers <= 1) return quality;

  const asked = Object.values(video).reduce<number>((sum, cap) => sum + (cap ?? 0), 0);
  if (asked === 0) return quality;

  const perPeer = (quality.uplinkBudgetKbps ?? DEFAULT_UPLINK_BUDGET_KBPS) / peers;
  if (asked <= perPeer) return quality;

  const floor = quality.minVideoKbps ?? DEFAULT_MIN_VIDEO_KBPS;
  const factor = perPeer / asked;
  const scaled: Record<string, number | null> = {};
  for (const [slot, cap] of Object.entries(video)) {
    scaled[slot] = cap === null ? null : Math.max(floor, Math.round(cap * factor));
  }
  return { ...quality, video: scaled };
}

/**
 * Decide what the encoder gives up, letting physics override the preference.
 *
 * `maintain-framerate` is honoured while there are bits enough for the frames to
 * be worth keeping. Once the room's division has taken the budget below the
 * fluid floor, holding the rate halves what each frame receives and the picture
 * is worse than the lower rate it replaced — so below that line the preference
 * is overridden rather than obeyed.
 *
 * Two things decide *which* budget answers that question:
 *
 * - **`null` is the most generous case, not the absent one.** A slot with no cap
 *   is unbounded, which is exactly where fluidity should hold. Reading it as
 *   missing — and then deciding from a modest camera beside it — is the answer
 *   backwards.
 * - **{@link MeshQuality.degradationAnchor} names the slot the choice was
 *   about.** Without it the largest cap across the video slots answers, which
 *   is right when the slots are interchangeable and wrong when they are not.
 *
 * @param quality - What was asked for, including the anchor and the floor.
 * @param effective - What the room's share actually allows.
 * @returns The degradation preference to write onto the senders, or `undefined`
 *     when the caller expressed no preference.
 */
export function resolveDegradation(
  quality: MeshQuality,
  effective: MeshQuality
): RTCDegradationPreference | undefined {
  const asked = quality.degradationPreference;
  if (asked !== 'maintain-framerate') return asked;

  const video = effective.video ?? {};
  const floor = quality.fluidFloorKbps ?? DEFAULT_FLUID_FLOOR_KBPS;
  const anchor = quality.degradationAnchor;

  if (anchor !== undefined) {
    if (!(anchor in video)) return asked;
    const cap = video[anchor];
    if (cap === null) return asked;
    return cap >= floor ? 'maintain-framerate' : 'maintain-resolution';
  }

  const caps = Object.values(video);
  if (caps.length === 0) return asked;
  if (caps.some((cap) => cap === null)) return asked;

  const budget = Math.max(...caps.filter((cap): cap is number => cap !== null));
  return budget >= floor ? 'maintain-framerate' : 'maintain-resolution';
}
