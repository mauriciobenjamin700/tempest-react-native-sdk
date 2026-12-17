import type { BrRegion, UF } from './locations';

/** A ring of `[longitude, latitude]` pairs. */
export type Ring = [number, number][];

/** GeoJSON geometry of a federative unit or municipality: a (multi)polygon. */
export interface BrUfGeometry {
  type: 'Polygon' | 'MultiPolygon';
  /** `Polygon` -> `Ring[]`; `MultiPolygon` -> `Ring[][]`. */
  coordinates: Ring[] | Ring[][];
}

/** One federative unit feature. */
export interface BrUfFeature {
  type: 'Feature';
  properties: {
    uf: UF;
    name: string;
    region: BrRegion;
    /** Area-weighted centroid `[longitude, latitude]`. */
    centroid: [number, number];
  };
  geometry: BrUfGeometry;
}

/** The bundled, simplified GeoJSON of the 27 UF boundaries. */
export interface BrUfFeatureCollection {
  type: 'FeatureCollection';
  features: BrUfFeature[];
}

/** One municipality feature within a state. */
export interface MunicipalityFeature {
  type: 'Feature';
  properties: {
    /** 7-digit IBGE code. */
    id: string;
    name: string;
    /** Area-weighted centroid `[longitude, latitude]`. */
    centroid: [number, number];
  };
  geometry: BrUfGeometry;
}

/** Municipality boundaries of one federative unit. */
export interface StateMunicipalities {
  type: 'FeatureCollection';
  uf: UF;
  features: MunicipalityFeature[];
}

/**
 * Loads the simplified (~2 km Douglas-Peucker) public-domain GeoJSON of the 27
 * UF boundaries, derived from IBGE data. Same data and contract as the web
 * SDK. On Android/iOS Metro ships the JSON inside the app bundle (~100 KB) and
 * only evaluates it on the first call.
 *
 * @returns The feature collection.
 */
export async function loadBrUfGeoJson(): Promise<BrUfFeatureCollection> {
  const mod = require('./data/br-uf-geo.json') as { default?: BrUfFeatureCollection };
  return (mod.default ?? mod) as BrUfFeatureCollection;
}
