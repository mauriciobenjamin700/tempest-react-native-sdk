import {
  geocodeMunicipality,
  municipalityCentroid,
  municipalitySeat,
  nearestMunicipality,
  reverseGeocode,
  searchMunicipalities,
  stateCentroid,
} from '../geocode';
import { loadBrUfGeoJson } from '../geo';
import { loadStateMunicipalities } from '../stateGeo';

describe('br geocode', () => {
  test('nearestMunicipality ranks by seat and reports the distance', async () => {
    const near = await nearestMunicipality({ latitude: -23.55, longitude: -46.63 });
    expect(near?.uf).toBe('SP');
    expect(near?.point).toBe('seat');
    expect(near?.distanceKm).toBeLessThan(30);
  });

  test('reverseGeocode finds the containing municipality, scoped or not', async () => {
    expect(await reverseGeocode({ latitude: -23.5505, longitude: -46.6333 })).toEqual({ id: '3550308', name: 'São Paulo', uf: 'SP' });
    expect((await reverseGeocode({ latitude: -19.9167, longitude: -43.9345 }, { uf: 'MG' }))?.name).toBe('Belo Horizonte');
    expect(await reverseGeocode({ latitude: -25, longitude: -35 })).not.toBeNull();
  });

  test('reverseGeocode with uf never answers with a municipality of another state', async () => {
    const outside = await reverseGeocode({ latitude: -23.5505, longitude: -46.6333 }, { uf: 'RJ' });
    expect(outside?.uf).toBe('RJ');
    const offshore = await reverseGeocode({ latitude: -25, longitude: -35 }, { uf: 'MG' });
    expect(offshore?.uf).toBe('MG');
  });

  test('geocodeMunicipality matches accent-insensitively across states', async () => {
    expect((await geocodeMunicipality('sao paulo')).some((m) => m.id === '3550308')).toBe(true);
    const bonito = await geocodeMunicipality('Bonito');
    expect(new Set(bonito.map((m) => m.uf)).size).toBeGreaterThan(1);
    expect(await geocodeMunicipality('Xyzzy Não Existe')).toEqual([]);
    const [picos] = await geocodeMunicipality('Picos', 'PI');
    expect(picos).toMatchObject({ id: '2208007', latitude: -7.07721, longitude: -41.467, point: 'seat' });
  });

  test('searchMunicipalities ranks prefix matches first and honours limit and uf', async () => {
    const hits = await searchMunicipalities('são pa', { limit: 5 });
    expect(hits.length).toBeLessThanOrEqual(5);
    expect(hits[0].name.startsWith('São Pa')).toBe(true);
    expect((await searchMunicipalities('campo', { uf: 'SP' })).every((m) => m.uf === 'SP')).toBe(true);
    expect(await searchMunicipalities('')).toEqual([]);
  });

  test('seat, centroid and state centroid lookups', async () => {
    expect(await municipalitySeat('2208007')).toMatchObject({ name: 'Picos', uf: 'PI', point: 'seat' });
    expect(await municipalityCentroid('3550308')).toMatchObject({ name: 'São Paulo', point: 'centroid' });
    expect(await municipalityCentroid('0000000')).toBeNull();
    expect((await stateCentroid('SP'))?.latitude).toBeLessThan(0);
    expect(await stateCentroid('XX' as never)).toBeNull();
  });

  test('geometry loaders return the bundled GeoJSON', async () => {
    expect((await loadBrUfGeoJson()).features).toHaveLength(27);
    const sp = await loadStateMunicipalities('SP');
    expect(sp?.uf).toBe('SP');
    expect(sp?.features.length).toBeGreaterThan(600);
    expect(await loadStateMunicipalities('XX' as never)).toBeNull();
  });
});
