import type { WebRtcStatsReportLike } from './types';

/**
 * The three field readers below take an entry the collector has already
 * established is an object.
 *
 * A report is a `Map` whose values the browser fills, and nothing says they
 * have to be objects — a polyfill or a mock can put anything in there. That
 * check belongs at the door of the one loop that walks the report, not repeated
 * in each reader: three copies of the same guard means three branches no test
 * can reach past the first, and a reader that silently returns `null` for a
 * primitive hides the case instead of skipping it.
 */
type StatsEntry = Record<string, unknown>;

function numberField(entry: StatsEntry, key: string): number | null {
  const value: unknown = entry[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function stringField(entry: StatsEntry, key: string): string | null {
  const value: unknown = entry[key];
  return typeof value === 'string' ? value : null;
}

function booleanField(entry: StatsEntry, key: string): boolean | null {
  const value: unknown = entry[key];
  return typeof value === 'boolean' ? value : null;
}

/**
 * Whether a string is one of the reasons the spec defines.
 *
 * `"none"` is deliberately not one of them here: the field it feeds reports
 * "nothing is limiting" as `null`, so a consumer never has to know that one of
 * the truthy strings means no.
 */
function isLimitationReason(value: string | null): value is RTCQualityLimitationReason {
  return value === 'bandwidth' || value === 'cpu' || value === 'other';
}

/**
 * Resolve the media an RTP entry carries.
 *
 * `kind` is the standard field and `mediaType` is what older Chrome reported;
 * both are still in the wild, and a sampler that reads only one of them
 * silently counts nothing on the browser that uses the other.
 */
function entryKind(entry: StatsEntry): string | null {
  return stringField(entry, 'kind') ?? stringField(entry, 'mediaType');
}

/** What one candidate pair says about the path it describes. */
interface PairFacts {
  id: string;
  /** `true` when the browser marks this pair as the chosen one non-standardly. */
  selected: boolean;
  state: string | null;
  rttMs: number | null;
  availableKbps: number | null;
  localCandidateId: string | null;
}

/** What one sender says about what it is sending. */
interface SenderFacts {
  kind: string | null;
  bytes: number;
  width: number;
  height: number;
  fps: number;
  limitedBy: RTCQualityLimitationReason | null;
}

/** Everything a single walk over a report yields. */
interface CollectedReport {
  namedPairId: string | null;
  pairs: PairFacts[];
  relayCandidateIds: Set<string>;
  senders: SenderFacts[];
}

/**
 * Reduce a report in **one** pass.
 *
 * One pass is the point rather than tidiness. Every field below lives in the
 * same report, and the pair the transport selected has to be resolved before
 * any of the path fields can be read — so a consumer that asks for round trip,
 * then throughput headroom, then whether the route is relayed, walks the same
 * report three times and resolves the same pair three times, per link, on every
 * tick. On a mesh of eight at one sample every two seconds that is the most
 * expensive recurring work in the call, on the device least able to pay it.
 *
 * @param report - A report from `RTCPeerConnection.getStats()`.
 * @returns The entries that matter, grouped.
 */
export function collect(report: WebRtcStatsReportLike): CollectedReport {
  let namedPairId: string | null = null;
  const pairs: PairFacts[] = [];
  const relayCandidateIds = new Set<string>();
  const senders: SenderFacts[] = [];

  report.forEach((raw: unknown) => {
    if (typeof raw !== 'object' || raw === null) return;
    const entry = raw as StatsEntry;
    const type = stringField(entry, 'type');
    if (type === 'transport') {
      namedPairId = stringField(entry, 'selectedCandidatePairId') ?? namedPairId;
      return;
    }
    if (type === 'candidate-pair') {
      const seconds = numberField(entry, 'currentRoundTripTime');
      const bps = numberField(entry, 'availableOutgoingBitrate');
      pairs.push({
        id: stringField(entry, 'id') ?? '',
        selected: booleanField(entry, 'selected') === true,
        state: stringField(entry, 'state'),
        rttMs: seconds === null ? null : seconds * 1000,
        availableKbps: bps === null ? null : Math.round(bps / 1000),
        localCandidateId: stringField(entry, 'localCandidateId'),
      });
      return;
    }
    if (type === 'local-candidate') {
      const id = stringField(entry, 'id');
      if (id !== null && stringField(entry, 'candidateType') === 'relay') {
        relayCandidateIds.add(id);
      }
      return;
    }
    if (type !== 'outbound-rtp') return;
    const reason = stringField(entry, 'qualityLimitationReason');
    senders.push({
      kind: entryKind(entry),
      bytes: numberField(entry, 'bytesSent') ?? 0,
      width: numberField(entry, 'frameWidth') ?? 0,
      height: numberField(entry, 'frameHeight') ?? 0,
      fps: Math.round(numberField(entry, 'framesPerSecond') ?? 0),
      limitedBy: isLimitationReason(reason) ? reason : null,
    });
  });

  return { namedPairId, pairs, relayCandidateIds, senders };
}

/**
 * The candidate pair carrying the link, and how sure we are that it is.
 *
 * A connection routinely keeps several viable pairs alive at once — host,
 * server-reflexive, relayed — and only one of them carries traffic. Reading the
 * first `succeeded` pair makes a reading jump between paths that are not being
 * travelled: 8 ms on an idle host pair alternating with 180 ms on the TURN pair
 * doing the work.
 *
 * The chain is `transport.selectedCandidatePairId` → a pair flagged
 * `selected: true` → the first `succeeded` one. The middle step is not in the
 * spec and is there because an engine that fills neither the transport field
 * nor it does not appear to exist, while one that fills only the flag does: a
 * reader that skips straight to `succeeded` silently answers about the wrong
 * path there. The last step is a guess, and `named` says so — the fields where
 * guessing would report something false refuse it.
 *
 * @param collected - A collected report.
 * @returns The pair and whether the browser actually named it.
 */
function carryingPair(collected: CollectedReport): { pair: PairFacts | null; named: boolean } {
  const byId =
    collected.namedPairId === null
      ? undefined
      : collected.pairs.find((pair) => pair.id === collected.namedPairId);
  if (byId !== undefined) return { pair: byId, named: true };

  const flagged = collected.pairs.find((pair) => pair.selected);
  if (flagged !== undefined) return { pair: flagged, named: true };

  const succeeded = collected.pairs.find((pair) => pair.state === 'succeeded');
  return { pair: succeeded ?? null, named: false };
}

/** Round trip of the carrying pair, in whole milliseconds. */
export function roundTripOf(collected: CollectedReport): number | null {
  const withTiming: CollectedReport = {
    ...collected,
    pairs: collected.pairs.filter((pair) => pair.rttMs !== null),
  };
  const { pair } = carryingPair(withTiming);
  return pair?.rttMs === undefined || pair.rttMs === null ? null : Math.round(pair.rttMs);
}

/** Estimated uplink of the carrying pair, in kbps. */
export function availableOf(collected: CollectedReport): number | null {
  const { pair } = carryingPair(collected);
  return pair?.availableKbps ?? null;
}

/** Whether the pair the browser named travels through a relay. */
export function relayedOf(collected: CollectedReport): boolean {
  const { pair, named } = carryingPair(collected);
  if (!named || pair === null || pair.localCandidateId === null) return false;
  return collected.relayCandidateIds.has(pair.localCandidateId);
}

/** The strongest limitation any sender reports, with bandwidth winning. */
export function limitationOf(collected: CollectedReport): RTCQualityLimitationReason | null {
  let found: RTCQualityLimitationReason | null = null;
  for (const sender of collected.senders) {
    if (sender.limitedBy === null) continue;
    if (sender.limitedBy === 'bandwidth') return 'bandwidth';
    found = found ?? sender.limitedBy;
  }
  return found;
}
