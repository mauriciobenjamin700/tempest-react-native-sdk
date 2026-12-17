import type { StateMunicipalities } from './geo';
import type { UF } from './locations';

type GeoModule = { default?: unknown };

const LOADERS: Record<UF, () => GeoModule> = {
  AC: () => require('./data/mun/AC.json'),
  AL: () => require('./data/mun/AL.json'),
  AP: () => require('./data/mun/AP.json'),
  AM: () => require('./data/mun/AM.json'),
  BA: () => require('./data/mun/BA.json'),
  CE: () => require('./data/mun/CE.json'),
  DF: () => require('./data/mun/DF.json'),
  ES: () => require('./data/mun/ES.json'),
  GO: () => require('./data/mun/GO.json'),
  MA: () => require('./data/mun/MA.json'),
  MT: () => require('./data/mun/MT.json'),
  MS: () => require('./data/mun/MS.json'),
  MG: () => require('./data/mun/MG.json'),
  PA: () => require('./data/mun/PA.json'),
  PB: () => require('./data/mun/PB.json'),
  PR: () => require('./data/mun/PR.json'),
  PE: () => require('./data/mun/PE.json'),
  PI: () => require('./data/mun/PI.json'),
  RJ: () => require('./data/mun/RJ.json'),
  RN: () => require('./data/mun/RN.json'),
  RS: () => require('./data/mun/RS.json'),
  RO: () => require('./data/mun/RO.json'),
  RR: () => require('./data/mun/RR.json'),
  SC: () => require('./data/mun/SC.json'),
  SP: () => require('./data/mun/SP.json'),
  SE: () => require('./data/mun/SE.json'),
  TO: () => require('./data/mun/TO.json'),
};

/**
 * Loads the simplified municipality GeoJSON of a federative unit. Same data
 * and contract as the web SDK. Divergence: on Android/iOS Metro has no lazy
 * chunks, so the per-state files (~2.4 MB in total) live in the app bundle;
 * each one is read with a lazy `require` and only evaluated on first call.
 *
 * @example
 * const sp = await loadStateMunicipalities('SP');
 * sp?.features.length; // 645
 *
 * @param uf - Federative unit acronym.
 * @returns The municipality collection, or `null` for an unknown UF.
 */
export async function loadStateMunicipalities(uf: UF): Promise<StateMunicipalities | null> {
  const loader = LOADERS[uf];
  if (!loader) return null;
  const mod = loader();
  return (mod.default ?? mod) as StateMunicipalities;
}
