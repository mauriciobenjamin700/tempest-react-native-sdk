import type { BrUfGeometry, Ring } from './geo';
import type { UF } from './locations';
import { loadStateMunicipalities } from './stateGeo';

/** WGS84 point, structurally the `Coordinate` of the web SDK's geo module. */
interface LatLon {
  latitude: number;
  longitude: number;
}

/**
 * Which coordinate of a municipality a lookup answers with: `"seat"` (*sede*,
 * where the town hall and the people are: markers, distances, "nearest to
 * me") or `"centroid"` (middle of the territory: framing, labels).
 */
export type MunicipalityPointKind = 'seat' | 'centroid';

/** A municipality with one representative coordinate. */
export interface MunicipalityPoint {
  id: string;
  name: string;
  uf: UF;
  latitude: number;
  longitude: number;
  /** What the coordinate is; a seat lookup answers `"centroid"` for the five seats outside their boundary. */
  point: MunicipalityPointKind;
}

/** @deprecated Use {@link MunicipalityPoint}; kept for web SDK parity. */
export type MunicipalityCentroid = MunicipalityPoint;

/** Options of the lookups that can answer either coordinate. */
export interface MunicipalityPointOptions {
  /** Default `"seat"`. */
  point?: MunicipalityPointKind;
}

/** {@link MunicipalityPoint} plus the great-circle distance from the query, in km. */
export interface NearestMunicipality extends MunicipalityPoint {
  distanceKm: number;
}

/** The municipality that contains a coordinate. */
export interface ReverseGeocodeResult {
  id: string;
  name: string;
  uf: UF;
}

type RawRow = [string, string, string, number, number];

interface PointIndex {
  states: Partial<Record<UF, LatLon>>;
  municipalities: MunicipalityPoint[];
}

const EARTH_RADIUS_KM = 6371.0088;
const CENTROID: MunicipalityPointOptions = { point: 'centroid' };
const indexes: Partial<Record<MunicipalityPointKind, Promise<PointIndex>>> = {};

/**
 * Great-circle distance. Ported from tempest-react-sdk's `haversineKm`.
 *
 * @param a - Origin.
 * @param b - Destination.
 * @returns Kilometers.
 */
function haversineKm(a: LatLon, b: LatLon): number {
  const rad = (deg: number): number => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * Accent-insensitive, lowercase form of a name.
 *
 * @param value - Name.
 * @returns Normalized name.
 */
function normalizeName(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
}

/**
 * Turns compact `[id, name, uf, lon, lat]` rows into points.
 *
 * @param rows - Raw rows.
 * @param kindOf - Point kind per id.
 * @returns The points.
 */
function toPoints(rows: RawRow[], kindOf: (id: string) => MunicipalityPointKind): MunicipalityPoint[] {
  return rows.map(([id, name, uf, lon, lat]) => ({ id, name, uf: uf as UF, latitude: lat, longitude: lon, point: kindOf(id) }));
}

/**
 * Loads and caches one point index (seats or centroids, ~280 KB each).
 *
 * @param kind - Index to load.
 * @returns The index.
 */
function loadIndex(kind: MunicipalityPointKind): Promise<PointIndex> {
  const cached = indexes[kind];
  if (cached) return cached;
  const pending: Promise<PointIndex> =
    kind === 'seat'
      ? Promise.resolve().then(() => {
          const mod: unknown = require('./data/br-seats.json');
          const raw = ((mod as { default?: unknown }).default ?? mod) as { centroidFallback: string[]; municipalities: RawRow[] };
          const fallback = new Set(raw.centroidFallback);
          return { states: {}, municipalities: toPoints(raw.municipalities, (id) => (fallback.has(id) ? 'centroid' : 'seat')) };
        })
      : Promise.resolve().then(() => {
          const mod: unknown = require('./data/br-centroids.json');
          const raw = ((mod as { default?: unknown }).default ?? mod) as { states: Record<string, [number, number]>; municipalities: RawRow[] };
          const states: Partial<Record<UF, LatLon>> = {};
          for (const [uf, [lon, lat]] of Object.entries(raw.states)) states[uf as UF] = { latitude: lat, longitude: lon };
          return { states, municipalities: toPoints(raw.municipalities, () => 'centroid') };
        });
  indexes[kind] = pending;
  return pending;
}

/**
 * Nearest municipality to a coordinate, by its seat by default. Fast and
 * geometry-free; for the municipality that contains the point use
 * {@link reverseGeocode}. Same contract as the web SDK; on Android/iOS the
 * index ships in the app bundle and is evaluated on first use.
 *
 * @param coord - Query coordinate.
 * @param options - `point`: `"seat"` (default) or `"centroid"`.
 * @returns The nearest municipality with `distanceKm`, or `null`.
 */
export async function nearestMunicipality(coord: LatLon, options: MunicipalityPointOptions = {}): Promise<NearestMunicipality | null> {
  const { municipalities } = await loadIndex(options.point ?? 'seat');
  let best: MunicipalityPoint | null = null;
  let bestDistance = Infinity;
  for (const m of municipalities) {
    const d = haversineKm(coord, m);
    if (d < bestDistance) {
      bestDistance = d;
      best = m;
    }
  }
  return best ? { ...best, distanceKm: bestDistance } : null;
}

/**
 * Municipalities whose name matches exactly (accent-insensitive), optionally
 * in one UF. Several states share names ("Bonito").
 *
 * @param name - Municipality name.
 * @param uf - Optional UF.
 * @param options - `point`: `"seat"` (default) or `"centroid"`.
 * @returns Matches (empty when none).
 */
export async function geocodeMunicipality(name: string, uf?: UF, options: MunicipalityPointOptions = {}): Promise<MunicipalityPoint[]> {
  const { municipalities } = await loadIndex(options.point ?? 'seat');
  const target = normalizeName(name);
  return municipalities.filter((m) => (!uf || m.uf === uf) && normalizeName(m.name) === target);
}

/**
 * Substring search over names (accent-insensitive) for autocomplete, ranked
 * prefix-first then alphabetically.
 *
 * @param query - Partial name.
 * @param options - `uf`, `limit` (default 20), `point` (default `"seat"`).
 * @returns Ranked matches.
 */
export async function searchMunicipalities(
  query: string,
  options: { uf?: UF; limit?: number } & MunicipalityPointOptions = {}
): Promise<MunicipalityPoint[]> {
  const { uf, limit = 20, point = 'seat' } = options;
  const q = normalizeName(query);
  if (!q) return [];
  const { municipalities } = await loadIndex(point);
  const prefix = (m: MunicipalityPoint): number => (normalizeName(m.name).startsWith(q) ? 0 : 1);
  return municipalities
    .filter((m) => (!uf || m.uf === uf) && normalizeName(m.name).includes(q))
    .sort((a, b) => prefix(a) - prefix(b) || a.name.localeCompare(b.name, 'pt-BR'))
    .slice(0, limit);
}

/**
 * Seat of a municipality by IBGE code.
 *
 * @param id - 7-digit IBGE code.
 * @returns The municipality at its seat, or `null`.
 */
export async function municipalitySeat(id: string): Promise<MunicipalityPoint | null> {
  const { municipalities } = await loadIndex('seat');
  return municipalities.find((m) => m.id === id) ?? null;
}

/**
 * Centroid of a municipality's territory by IBGE code.
 *
 * @param id - 7-digit IBGE code.
 * @returns The municipality at its centroid, or `null`.
 */
export async function municipalityCentroid(id: string): Promise<MunicipalityPoint | null> {
  const { municipalities } = await loadIndex('centroid');
  return municipalities.find((m) => m.id === id) ?? null;
}

/**
 * Centroid of a federative unit.
 *
 * @param uf - UF acronym.
 * @returns `{ latitude, longitude }`, or `null`.
 */
export async function stateCentroid(uf: UF): Promise<LatLon | null> {
  const { states } = await loadIndex('centroid');
  return states[uf] ?? null;
}

/**
 * Ray-casting point-in-ring test.
 *
 * @param lon - Longitude.
 * @param lat - Latitude.
 * @param ring - `[lon, lat]` pairs.
 * @returns Whether the point is inside.
 */
function pointInRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Whether a point is in a (multi)polygon: in an outer ring and in none of its holes.
 *
 * @param lon - Longitude.
 * @param lat - Latitude.
 * @param geom - Geometry.
 * @returns Whether it is inside.
 */
function pointInGeometry(lon: number, lat: number, geom: BrUfGeometry): boolean {
  const inPolygon = (rings: Ring[]): boolean =>
    rings.length > 0 && pointInRing(lon, lat, rings[0]) && !rings.slice(1).some((hole) => pointInRing(lon, lat, hole));
  return geom.type === 'Polygon' ? inPolygon(geom.coordinates as Ring[]) : (geom.coordinates as Ring[][]).some(inPolygon);
}

/**
 * The municipality whose simplified (~2 km) boundary contains the coordinate,
 * by point-in-polygon over one state's geometry; pass `uf` to skip the
 * centroid lookup that picks the state. A point inside no polygon falls back
 * to the nearest centroid, of that `uf` when one is given, so a forced state
 * is never answered with a municipality of another one. Same contract as the
 * web SDK.
 *
 * @example
 * await reverseGeocode({ latitude: -23.5505, longitude: -46.6333 }); // { id: '3550308', name: 'São Paulo', uf: 'SP' }
 *
 * @param coord - Query coordinate.
 * @param options - `uf` to force the state.
 * @returns The containing municipality, or `null`.
 */
export async function reverseGeocode(coord: LatLon, options: { uf?: UF } = {}): Promise<ReverseGeocodeResult | null> {
  const nearest = options.uf ? null : await nearestMunicipality(coord, CENTROID);
  const uf = options.uf ?? nearest?.uf;
  if (!uf) return null;
  const state = await loadStateMunicipalities(uf);
  const hit = state?.features.find((f) => pointInGeometry(coord.longitude, coord.latitude, f.geometry));
  if (hit) return { id: hit.properties.id, name: hit.properties.name, uf };
  const fallback = nearest ?? (await nearestCentroidIn(coord, uf));
  return fallback ? { id: fallback.id, name: fallback.name, uf: fallback.uf } : null;
}

/**
 * Municipality of one UF whose centroid is nearest to a coordinate: the
 * fallback of {@link reverseGeocode} when `uf` is forced, so the answer stays
 * in that state.
 *
 * @param coord - Query coordinate.
 * @param uf - The state to search.
 * @returns The nearest municipality of `uf`, or `null`.
 */
async function nearestCentroidIn(coord: LatLon, uf: UF): Promise<MunicipalityPoint | null> {
  const { municipalities } = await loadIndex('centroid');
  let best: MunicipalityPoint | null = null;
  let bestDistance = Infinity;
  for (const m of municipalities) {
    if (m.uf !== uf) continue;
    const d = haversineKm(coord, m);
    if (d < bestDistance) {
      bestDistance = d;
      best = m;
    }
  }
  return best;
}
