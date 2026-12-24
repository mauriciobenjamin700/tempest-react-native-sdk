# Geolocalização (`/geo`)

O subpath `tempest-react-native-sdk/geo` reúne tudo o que envolve latitude e longitude:
ler a posição do aparelho, gravar uma trajetória, calcular distâncias, estimar tempo de
viagem, encaixar um trajeto GPS nas ruas (*map-matching*) e desenhar mapas — **sem API
paga e sem servidor externo**. Os mapas são SVG desenhados com `react-native-svg`, sem
biblioteca de mapa; tiles só aparecem se você apontar para um servidor **seu**.

Os tipos e a matemática espelham o módulo `geo` do `tempest-fastapi-sdk`, então distância
e estimativa calculadas no app batem com as do backend.

```tsx
import { haversineKm, LiveRouteMap, usePositionTracker } from 'tempest-react-native-sdk/geo';
```

O [tutorial de APIs de plataforma](../tutorial/platform-apis.md) mostra o `LiveRouteMap`
num exemplo curto. Esta página é a referência completa do subpath.

## Instalação

```bash
npx expo install expo-location
```

| Dependência | Para quê | Opcional? |
| --- | --- | --- |
| `expo-location` | `useGeolocation`, `usePositionTracker`, `createPositionTracker` | Sim: só esses três a usam, e ela é carregada no primeiro uso |
| `react-native-svg` | `TrajectoryMap`, `LiveRouteMap`, `LiveRouteMapLegend` | Não: peer obrigatória do SDK |
| `react-native-gesture-handler` | arrastar o `LiveRouteMap` | Não: peer obrigatória do SDK |

!!! info "`expo-location` só é carregada quando você lê a posição"
    O `/geo` não importa `expo-location` no topo do módulo: um app que só usa `haversineKm`,
    `estimateTravel` ou o casamento com ruas empacota e roda sem ela. Sem a peer,
    `useGeolocation` e o tracker reportam `POSITION_UNAVAILABLE` com uma mensagem que traz o
    `npx expo install expo-location`.

As mensagens de permissão ficam no config plugin do `expo-location`, no `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "Usamos sua localização para mostrar a rota da entrega."
        }
      ]
    ]
  }
}
```

!!! info "Expo Go funciona"
    `expo-location`, `react-native-svg` e `react-native-gesture-handler` vêm no Expo Go, então
    este subpath roda sem *development build*. Você só precisa de um build próprio para
    mudar as mensagens de permissão do iOS (elas vão no `Info.plist` gerado no prebuild).

!!! tip "Gestos precisam de raiz"
    O `LiveRouteMap` usa `react-native-gesture-handler`. O `TempestProvider` (e o
    `AppProviders`) já envolve o app num `GestureHandlerRootView`. Se você não usa esses
    providers, envolva a raiz você mesmo.

## Tipos — `Coordinate`, `TrackPoint`, `GeoMarker`, `TravelEstimate`

| Tipo | Campos | Uso |
| --- | --- | --- |
| `Coordinate` | `latitude`, `longitude` (graus WGS84) | Qualquer ponto |
| `TrackPoint` | `Coordinate` + `timestamp` (ms epoch), `accuracy?` (m), `speed?` (m/s ou `null`), `heading?` (graus ou `null`) | Uma amostra de trajetória |
| `GeoMarker` | `Coordinate` + `id?`, `label?`, `color?`, `radius?` (padrão `6`) | Pino no `TrajectoryMap` |
| `GeoBounds` | `minLatitude`, `maxLatitude`, `minLongitude`, `maxLongitude` | Caixa envolvente |
| `TravelMode` | `'car' \| 'motorcycle' \| 'bus'` | Modo de viagem |
| `TravelEstimate` | `mode`, `distance_km`, `duration_minutes`, `source` (`'heuristic' \| 'osrm'`) | Estimativa, em snake_case para desserializar direto da API |

E os validadores:

| Função | O que faz |
| --- | --- |
| `isValidLatitude(value)` | `true` se for número finito em `[-90, 90]` |
| `isValidLongitude(value)` | `true` se for número finito em `[-180, 180]` |
| `isCoordinate(value)` | *Type guard*: objeto com latitude e longitude válidas |
| `clampLatitude(lat)` | Limita a `[-90, 90]` |
| `normalizeLongitude(lon)` | Dá a volta no antimeridiano (`190` → `-170`) |

```tsx
import { Text } from 'react-native';

import {
  clampLatitude,
  isCoordinate,
  normalizeLongitude,
  type Coordinate,
  type TrackPoint,
  type TravelMode,
} from 'tempest-react-native-sdk/geo';

export function TypesExample() {
  const sp: Coordinate = { latitude: -23.5505, longitude: -46.6333 };
  const ponto: TrackPoint = { ...sp, timestamp: Date.now(), accuracy: 12, speed: 8.3, heading: 90 };
  const modo: TravelMode = 'car';
  const fromApi: unknown = JSON.parse('{"latitude": -5.09, "longitude": -42.8}');
  const valid = isCoordinate(fromApi);
  return (
    <Text>
      {ponto.timestamp} {modo} {String(valid)} {clampLatitude(95)} {normalizeLongitude(190)}
    </Text>
  );
}
```

!!! note "`speed` está em m/s"
    Multiplique por `3.6` para km/h. O tracker devolve `null` (nunca `-1` nem `NaN`) quando o
    aparelho não informa velocidade ou direção — o iOS reporta `-1` e o SDK normaliza.

## Distância — `haversineKm`, `pathLengthKm`, `bearingDeg`

Matemática pura, sem rede, com o mesmo raio da Terra do servidor (`EARTH_RADIUS_KM =
6371.0088`).

| Função | Retorno |
| --- | --- |
| `haversineKm(origin, destination)` | Distância em linha reta (grande círculo), em km |
| `pathLengthKm(points)` | Soma dos trechos consecutivos, em km (`0` para 0 ou 1 ponto) |
| `bearingDeg(origin, destination)` | Rumo inicial em graus, `[0, 360)`, 0 = norte, sentido horário |
| `toRadians(degrees)` | Graus → radianos |

```tsx
import { Text, View } from 'react-native';

import {
  bearingDeg,
  EARTH_RADIUS_KM,
  haversineKm,
  pathLengthKm,
  toRadians,
  type Coordinate,
} from 'tempest-react-native-sdk/geo';

const SP: Coordinate = { latitude: -23.5505, longitude: -46.6333 };
const RIO: Coordinate = { latitude: -22.9068, longitude: -43.1729 };

export function DistanceCard() {
  const direta = haversineKm(SP, RIO);
  const percurso = pathLengthKm([SP, { latitude: -23.2, longitude: -45 }, RIO]);
  const rumo = bearingDeg(SP, RIO);
  const umGrau = EARTH_RADIUS_KM * toRadians(1);

  return (
    <View>
      <Text>Linha reta: {direta.toFixed(1)} km</Text>
      <Text>Percurso: {percurso.toFixed(1)} km</Text>
      <Text>Rumo inicial: {rumo.toFixed(0)}°</Text>
      <Text>1° de latitude ≈ {umGrau.toFixed(1)} km</Text>
    </View>
  );
}
```

## Enquadrar pontos — `boundingBox`, `boundsCenter`, `expandBounds`

| Função | O que faz |
| --- | --- |
| `boundingBox(points)` | `GeoBounds` que contém todos os pontos, ou `null` para lista vazia |
| `boundsCenter(bounds)` | Centro geométrico da caixa |
| `expandBounds(bounds, ratio = 0.1)` | Cresce a caixa `ratio` do próprio tamanho em cada lado; caixa de um ponto só ganha uma folga mínima |

```tsx
import { Text } from 'react-native';

import { boundingBox, boundsCenter, expandBounds, type Coordinate } from 'tempest-react-native-sdk/geo';

export function BoundsExample({ points }: { points: Coordinate[] }) {
  const box = boundingBox(points);
  if (!box) return <Text>Nenhum ponto ainda.</Text>;
  const comFolga = expandBounds(box, 0.1);
  const centro = boundsCenter(comFolga);
  return (
    <Text>
      Centro: {centro.latitude.toFixed(4)}, {centro.longitude.toFixed(4)}
    </Text>
  );
}
```

!!! tip "Por que `null`?"
    Não existe caixa em volta de nenhum ponto. Uma caixa zerada jogaria o mapa em
    `(0, 0)`, no meio do Atlântico. Trate o `null` como "ainda sem dados".

## Estimativa offline — `estimateTravel`

`estimateTravel(origin, destination, mode = 'car', options?)` não faz request: distância
em linha reta × fator de sinuosidade, duração pela velocidade média ajustada ao modo.
Devolve um `TravelEstimate` com `source: 'heuristic'`.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `circuityFactor` | `number` | `1.3` (`DEFAULT_CIRCUITY_FACTOR`) | Quanto a estrada é maior que a reta |
| `carSpeedKmh` | `number` | `50` (`DEFAULT_CAR_SPEED_KMH`) | Velocidade média do carro |
| `modeDurationFactors` | `Partial<Record<TravelMode, number>>` | `DEFAULT_MODE_DURATION_FACTORS` (`car: 1`, `motorcycle: 0.95`, `bus: 1.6`) | Multiplicador da duração por modo, mesclado sobre o padrão |

```tsx
import { Text, View } from 'react-native';

import {
  DEFAULT_MODE_DURATION_FACTORS,
  estimateTravel,
  type Coordinate,
} from 'tempest-react-native-sdk/geo';

const SP: Coordinate = { latitude: -23.5505, longitude: -46.6333 };
const RIO: Coordinate = { latitude: -22.9068, longitude: -43.1729 };

export function EstimateExample() {
  const carro = estimateTravel(SP, RIO, 'car');
  const onibus = estimateTravel(SP, RIO, 'bus');
  const ajustado = estimateTravel(SP, RIO, 'car', { circuityFactor: 1.4, carSpeedKmh: 60 });
  return (
    <View>
      <Text>
        Carro: {carro.distance_km.toFixed(0)} km, {Math.round(carro.duration_minutes)} min
      </Text>
      <Text>Ônibus: {Math.round(onibus.duration_minutes)} min</Text>
      <Text>Ajustado: {Math.round(ajustado.duration_minutes)} min</Text>
      <Text>Fator do ônibus: {DEFAULT_MODE_DURATION_FACTORS.bus}</Text>
    </View>
  );
}
```

!!! warning "Erros"
    `carSpeedKmh <= 0` ou `circuityFactor <= 0` lançam `RangeError`.

## Rota real (opt-in) — `createOSRMBackend`

Quando você **hospeda um OSRM** e quer o caminho pelas ruas, crie um backend com a URL do
seu servidor. É o único ponto do subpath que faz request, e só depois que você o cria.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `baseUrl` | `string` | — (obrigatória) | URL do seu OSRM. Não há padrão de propósito |
| `fetch` | `typeof fetch` | `globalThis.fetch` | Troque para testar ou para injetar headers |
| `modeDurationFactors` | `Partial<Record<TravelMode, number>>` | padrão do SDK | O OSRM só tem perfil de carro; moto e ônibus escalam essa duração |

O retorno implementa `RoutingBackend` (`route(origin, destination, { mode }) =>
Promise<TravelEstimate>`) com `source: 'osrm'`. Para usar Valhalla ou GraphHopper,
implemente essa interface você mesmo.

```tsx
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  createOSRMBackend,
  estimateTravel,
  type Coordinate,
  type RoutingBackend,
  type TravelEstimate,
} from 'tempest-react-native-sdk/geo';

const backend: RoutingBackend = createOSRMBackend({ baseUrl: 'https://osrm.minha-empresa.com.br' });

export function RouteEstimate({ origin, destination }: { origin: Coordinate; destination: Coordinate }) {
  const [estimate, setEstimate] = useState<TravelEstimate | null>(null);

  useEffect(() => {
    let cancelled = false;
    backend
      .route(origin, destination, { mode: 'car' })
      .catch(() => estimateTravel(origin, destination, 'car'))
      .then((result) => {
        if (!cancelled) setEstimate(result);
      });
    return () => {
      cancelled = true;
    };
  }, [origin, destination]);

  if (!estimate) return <Text>Calculando…</Text>;
  return (
    <Text>
      {Math.round(estimate.duration_minutes)} min ({estimate.source})
    </Text>
  );
}
```

### Erros — `RoutingError`

Toda falha de `route()` rejeita com `RoutingError`, então você distingue os casos com
`instanceof` e lê os campos em vez de interpretar a mensagem:

| Situação | `status` | `code` | `cause` |
| --- | --- | --- | --- |
| Falha de rede (sem resposta) | `undefined` | — | erro original do `fetch` |
| Resposta não-2xx (o `NoRoute` do OSRM vem como 400; inclui página HTML de um proxy) | HTTP | `code` do OSRM, se o corpo tiver | — |
| Corpo que não é JSON | HTTP | — | erro do parse |
| 2xx sem rota (`code` diferente de `Ok`) | HTTP | `code` do OSRM | — |

```tsx
import { createOSRMBackend, estimateTravel, RoutingError, type Coordinate } from 'tempest-react-native-sdk/geo';

const backend = createOSRMBackend({ baseUrl: 'https://osrm.minha-empresa.com.br' });

export async function routeOrEstimate(origin: Coordinate, destination: Coordinate) {
  try {
    return await backend.route(origin, destination, { mode: 'car' });
  } catch (error) {
    if (error instanceof RoutingError && error.code === 'NoRoute') {
      return null;
    }
    return estimateTravel(origin, destination, 'car');
  }
}
```

!!! tip "Sem rota não é o mesmo que servidor fora"
    `code === 'NoRoute'` diz que os pontos não se ligam pelas ruas: estimar em linha reta
    engana o usuário. Já `status === undefined` (rede) ou `status >= 500` são passageiros, e
    cair para `estimateTravel` mantém a tela útil.

## Posição atual — `useGeolocation`

Lê a posição uma vez (ou acompanha, com `watch`) e devolve o mesmo `GeolocationState` do
SDK web: `{ loading, error, coords, timestamp }`.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `enableHighAccuracy` | `boolean` | `false` | `Accuracy.High` em vez de `Accuracy.Balanced` |
| `maximumAge` | `number` (ms) | — | Aceita a última posição conhecida até essa idade antes de ler de novo |
| `timeout` | `number` (ms) | — | Desiste da leitura única depois disso (`POSITION_TIMEOUT`) |
| `watch` | `boolean` | `false` | Acompanha a posição em vez de ler uma vez |
| `disabled` | `boolean` | `false` | Desliga o hook sem desmontar |

`coords` tem `latitude`, `longitude`, `accuracy`, `altitude`, `altitudeAccuracy`,
`heading` e `speed` — todos exceto latitude/longitude podem ser `null`. `error.code` é um
`GeolocationErrorCode`, o mesmo tipo do `PositionTrackerError.code`; compare com as
constantes:

| Constante | Valor | Quando |
| --- | --- | --- |
| `POSITION_PERMISSION_DENIED` | `1` | Permissão negada |
| `POSITION_UNAVAILABLE` | `2` | Posição indisponível, ou `expo-location` não instalada |
| `POSITION_TIMEOUT` | `3` | A leitura única passou do `timeout` |

```tsx
import { Linking, Text } from 'react-native';

import { POSITION_PERMISSION_DENIED, useGeolocation } from 'tempest-react-native-sdk/geo';
import { Button } from 'tempest-react-native-sdk/ui';

export function WhereAmI() {
  const { loading, error, coords } = useGeolocation({ enableHighAccuracy: true, timeout: 10_000 });

  if (loading) return <Text>Localizando…</Text>;
  if (error?.code === POSITION_PERMISSION_DENIED) {
    return <Button label="Abrir ajustes" onPress={() => void Linking.openSettings()} />;
  }
  if (error) return <Text>Não foi possível ler a posição: {error.message}</Text>;
  if (!coords) return null;

  return (
    <Text>
      {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
      {coords.accuracy !== null ? ` (±${Math.round(coords.accuracy)} m)` : ''}
    </Text>
  );
}
```

Com `watch`, o estado é atualizado a cada leitura:

```tsx
import { Text } from 'react-native';

import { useGeolocation } from 'tempest-react-native-sdk/geo';

export function LiveSpeed() {
  const { coords } = useGeolocation({ watch: true });
  const kmh = coords?.speed != null ? coords.speed * 3.6 : null;
  return <Text>{kmh !== null ? `${kmh.toFixed(0)} km/h` : '—'}</Text>;
}
```

!!! info "Diferença do web"
    O navegador pede permissão sozinho; aqui o hook chama
    `requestForegroundPermissionsAsync` antes de ler, e a recusa vira
    `POSITION_PERMISSION_DENIED`.
    `coords.accuracy` pode ser `null` (o web sempre informa). Só há permissão de primeiro
    plano: o `watch` para de receber atualizações com o app em segundo plano.

## Gravar trajetória — `usePositionTracker`

Grava uma trajetória ao vivo, filtra o tremido do GPS parado e soma a distância. O watch
é encerrado quando o componente desmonta.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `autoStart` | `boolean` | `false` | Começa a gravar ao montar |
| `minDistanceKm` | `number` | `0.005` (5 m) | Descarta leituras mais perto que isso do último ponto mantido |
| `maxPoints` | `number` | `Infinity` | Mantém só os N pontos mais recentes (a distância continua cobrindo o percurso todo) |
| `positionOptions` | `LocationOptions` do `expo-location` | `{ accuracy: Accuracy.High }` | Repassado ao `watchPositionAsync` |
| `onPoint` | `(point: TrackPoint) => void` | — | Chamado para cada ponto mantido |
| `onError` | `(error: PositionTrackerError) => void` | — | Chamado em todo erro |

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `points` | `readonly TrackPoint[]` | Trajetória (mais novo por último) |
| `lastPoint` | `TrackPoint \| null` | Último ponto |
| `distanceKm` | `number` | Distância total |
| `status` | `'idle' \| 'tracking' \| 'error'` | Estado do tracker |
| `lastError` | `PositionTrackerError \| null` | Erro do estado `'error'` |
| `isTracking` | `boolean` | `status === 'tracking'` |
| `start` / `stop` / `clear` | `() => void` | Começa (pede permissão antes), pausa mantendo os pontos, zera |

```tsx
import { Text, View } from 'react-native';

import { POSITION_PERMISSION_DENIED, TrajectoryMap, usePositionTracker } from 'tempest-react-native-sdk/geo';
import { Button } from 'tempest-react-native-sdk/ui';

export function RunScreen() {
  const { points, lastPoint, distanceKm, isTracking, lastError, start, stop, clear } =
    usePositionTracker({ minDistanceKm: 0.01, maxPoints: 2000 });

  return (
    <View style={{ gap: 12, padding: 16 }}>
      <TrajectoryMap points={points} current={lastPoint} height={320} />
      <Text>{distanceKm.toFixed(2)} km</Text>
      {lastError?.code === POSITION_PERMISSION_DENIED ? (
        <Text>Permita o acesso à localização nos ajustes do aparelho.</Text>
      ) : null}
      <Button label={isTracking ? 'Pausar' : 'Iniciar'} onPress={isTracking ? stop : start} />
      <Button label="Zerar" variant="secondary" onPress={clear} />
    </View>
  );
}
```

### Erros: `POSITION_PERMISSION_DENIED` e `POSITION_UNAVAILABLE`

`PositionTrackerError` é um objeto `{ code, message }` (não uma classe — não use
`instanceof`). Compare o `code` com as constantes:

| Constante | Valor | Quando | Recupera sozinho? |
| --- | --- | --- | --- |
| `POSITION_PERMISSION_DENIED` | `1` | O usuário negou a permissão | Não: o tracker para; chame `start()` de novo depois que o usuário liberar |
| `POSITION_UNAVAILABLE` | `2` | Sinal perdido ou falha do aparelho | Sim: o watch continua e a próxima leitura volta o status para `'tracking'` |
| `POSITION_UNAVAILABLE` | `2` | `expo-location` não instalada | Não: instale a peer e gere o app de novo |

O tracker nunca reporta `POSITION_TIMEOUT`: um watch não tem prazo.

!!! warning "Opções são lidas uma vez"
    O hook lê as opções na montagem. Trocar `minDistanceKm` no meio da gravação não tem
    efeito — recriar o tracker perderia a trajetória. `onPoint` e `onError` são lidos
    sempre do render mais recente.

!!! info "Diferença do web"
    `positionOptions` recebe as `LocationOptions` do `expo-location` (`accuracy`,
    `timeInterval`, `distanceInterval`), não as `PositionOptions` do navegador. `start()`
    pede a permissão antes, então o watch começa de forma assíncrona.

### Versão imperativa — `createPositionTracker`

Fora do React (num store, num serviço), use a fábrica. Ela aceita as mesmas opções do hook
(menos `autoStart`) mais `onUpdate(points)` e `onStatusChange(status)`, e devolve
`{ start, stop, clear, points, distanceKm, status, lastError }` com getters ao vivo.

```tsx
import { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import * as Location from 'expo-location';

import { createPositionTracker, type TrackPoint } from 'tempest-react-native-sdk/geo';

export function useDeliveryTracker(onPoint: (point: TrackPoint) => void) {
  const trackerRef = useRef(
    createPositionTracker({
      minDistanceKm: 0.02,
      positionOptions: { accuracy: Location.Accuracy.Balanced, timeInterval: 5000 },
      onPoint,
      onError: (error) => console.warn(error.code, error.message),
    })
  );
  useEffect(() => {
    const tracker = trackerRef.current;
    tracker.start();
    return () => tracker.stop();
  }, []);
  return trackerRef.current;
}

export function TrackerUser() {
  const tracker = useDeliveryTracker((point) => console.log(point.latitude, point.longitude));
  return <Text>{tracker.status}</Text>;
}
```

!!! note "Os getters não re-renderizam"
    `tracker.status` e `tracker.points` são lidos na hora; mudar não dispara render. Para
    UI reativa, use `usePositionTracker` ou guarde o valor em estado no `onStatusChange`.

## Mapa de trajetória — `TrajectoryMap`

Desenha a trajetória num SVG em projeção Web Mercator, enquadrado automaticamente nos
pontos e marcadores, com grade e barra de escala opcionais. Sem `tileUrl`, não faz
nenhum request.

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `points` | `readonly Coordinate[]` | — | Trajetória em ordem |
| `current` | `Coordinate \| null` | — | Marcador de "posição atual" |
| `height` | `number` | `320` | Altura em px (a largura vem do layout) |
| `padding` | `number` | `24` | Margem interna em px |
| `showGrid` | `boolean` | `true` | Grade de referência quando não há tiles |
| `showScale` | `boolean` | `true` | Barra de escala |
| `strokeColor` | `string` | cor primária do tema | Cor da linha |
| `tileUrl` | `string` | — | Template `{z}/{x}/{y}` de um servidor de tiles **seu** |
| `tileAttribution` | `string` | — | Atribuição exibida sobre os tiles |
| `tileMaxZoom` | `number` | `19` | Zoom máximo do servidor |
| `label` | `string` | `'Trajetória'` | Nome acessível do mapa |
| `emptyLabel` | `string` | `'Sem pontos de trajetória ainda.'` | Texto sem pontos |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão (`tempest.trajectoryMap.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `markers` | `readonly GeoMarker[]` | — | Pinos extras, incluídos no enquadramento |
| `onMarkerClick` | `(marker, index) => void` | — | Toque num pino; cada pino vira um botão de 44 px |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner |

```tsx
import { useState } from 'react';
import { Text, View } from 'react-native';

import { TrajectoryMap, type Coordinate, type GeoMarker } from 'tempest-react-native-sdk/geo';

const PARADAS: GeoMarker[] = [
  { id: 'coleta', latitude: -23.5505, longitude: -46.6333, label: 'Coleta', color: '#16a34a' },
  { id: 'entrega', latitude: -23.5614, longitude: -46.6559, label: 'Entrega', radius: 8 },
];

export function DeliveryMap({ points }: { points: Coordinate[] }) {
  const [selected, setSelected] = useState<GeoMarker | null>(null);
  return (
    <View>
      <TrajectoryMap
        points={points}
        markers={PARADAS}
        onMarkerClick={(marker) => setSelected(marker)}
        height={280}
        showGrid={false}
        label="Rota da entrega"
        tileUrl="https://tiles.minha-empresa.com.br/{z}/{x}/{y}.png"
        tileAttribution="© OpenStreetMap"
        tileMaxZoom={18}
      />
      {selected ? <Text>Selecionado: {selected.label}</Text> : null}
    </View>
  );
}
```

!!! info "Diferença do web"
    `className` vira `style`, e a largura vem do `onLayout` (600 px até o primeiro layout)
    em vez de um `ResizeObserver`. Sem pontos, o mapa mostra o texto fixo "Sem pontos de
    trajetória ainda.".

!!! tip "Acessibilidade"
    Sem `onMarkerClick`, o mapa é uma imagem nomeada por `label`. Com ele, vira uma região
    e cada pino um botão nomeado pelo `label` do marcador — dê `label` a todo marcador.

## Projeção — `projectMercator`, `unprojectMercator`, `fitProjection`

Para desenhar o seu próprio gráfico geográfico com `react-native-svg`:

| Função | O que faz |
| --- | --- |
| `projectMercator(coord)` | Coordenada → plano Web Mercator unitário `{ x, y }` em `[0, 1]` (`y` cresce para o sul) |
| `unprojectMercator(point)` | Inverso: plano unitário → coordenada |
| `fitProjection(bounds, width, height, { padding = 16 })` | `FittedProjection` com `project(coord) => PixelPoint`, `scale`, `width`, `height`, mantendo a proporção |

```tsx
import { Text } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import {
  boundingBox,
  expandBounds,
  fitProjection,
  projectMercator,
  unprojectMercator,
  type Coordinate,
} from 'tempest-react-native-sdk/geo';

export function MiniPlot({ points }: { points: Coordinate[] }) {
  const width = 240;
  const height = 160;
  const box = boundingBox(points);
  if (!box) return null;
  const { project } = fitProjection(expandBounds(box), width, height, { padding: 8 });
  const line = points
    .map(project)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');
  const last = project(points[points.length - 1]);

  return (
    <Svg width={width} height={height}>
      <Polyline points={line} fill="none" stroke="#2563eb" strokeWidth={3} />
      <Circle cx={last.x} cy={last.y} r={5} fill="#2563eb" />
    </Svg>
  );
}

export function MercatorRoundTrip() {
  const xy = projectMercator({ latitude: -23.55, longitude: -46.63 });
  const back = unprojectMercator(xy);
  return <Text>{back.latitude.toFixed(2)}</Text>;
}
```

A latitude é limitada a ±85,05° antes de projetar (o limite dos mapas de tiles).

## Viagem ao vivo — `LiveRouteMap`

Mapa de acompanhamento de viagem: rota planejada tracejada, trajeto percorrido sólido,
veículo com direção que desliza entre as posições, pontos de embarque que abrem um painel ao toque, modo
"seguir" e botão **Recentralizar**. Desenhado com `react-native-svg` e
`react-native-gesture-handler`.

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `route` | `readonly Coordinate[]` | — | Rota planejada (tracejada); define o enquadramento inicial |
| `trail` | `readonly RoadFix[]` | — | Trajeto já percorrido (sólido) |
| `vehicle` | `LiveVehicle \| null` | — | Veículo; ausente ou `null` esconde |
| `markers` | `readonly LiveRouteMarker[]` | `[]` | Origem, paradas e destino; entram no enquadramento |
| `follow` | `boolean` | `false` | Mantém o veículo visível, deslocando só quando ele chega perto da borda |
| `panEnabled` | `boolean` | `true` | Arrastar para mover o mapa |
| `etaLabel` | `string` | — | Texto anunciado educadamente ao leitor de tela (ex.: previsão de chegada) |
| `height` | `number` | `360` | Altura em px |
| `padding` | `number` | `32` | Margem do enquadramento inicial |
| `label` | `string` | `'Mapa da viagem'` | Nome acessível da região |
| `recenterLabel` | `string` | `'Recentralizar'` | Texto do botão que volta a seguir após arrastar |
| `closeLabel` | `string` | `'Fechar'` | Botão de fechar do painel do marcador. No Android, o voltar do sistema também fecha |
| `kindLabels` | `Partial<Record<LiveRouteMarkerKind, string>>` | `origem`, `parada`, `destino` | Nome falado de cada tipo |
| `visitedLabel` | `string` | `'visita concluída'` | Sufixo acessível de marcador `visited` |
| `emptyLabel` | `string` | `'Sem rota para mostrar ainda.'` | Texto sem pontos |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão (`tempest.liveRouteMap.*`); `kindLabels` mescla chave a chave. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `markerScale` | `number` | `1` | Multiplicador do tamanho dos glifos (alvo de toque fica ≥ 44 px) |
| `animationMs` | `number` | `600` | Duração do deslize do veículo entre duas posições. `0` pula |
| `showScale` | `boolean` | `true` | Barra de escala |
| `tileUrl` / `tileAttribution` / `tileMaxZoom` | `string` / `string` / `number` | — / — / `19` | Tiles de um servidor seu |
| `onMarkerOpenChange` | `(id: string \| null) => void` | — | Painel de marcador abriu (`id`) ou fechou (`null`, inclusive pelo voltar do Android) |
| `roads` | `RoadGraph<E>` | — | Grafo viário: desenha as ruas e encaixa veículo e trajeto nelas |
| `onMatch` | `(match: MatchedFix<E> \| null) => void` | — | Cada nova posição do veículo encaixada (só com `roads`) |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner |

`LiveRouteMarker`: `id`, `label`, `latitude`, `longitude` e opcionais `kind`
(`'origin' | 'stop' | 'destination'`, padrão `'stop'`), `badge` (número no glifo),
`emphasis` (1,4× e halo), `glyphText` (texto dentro do glifo), `icon` (SVG 24×24),
`content` (painel ao tocar) e `visited` (cor apagada + `visitedLabel`).

`LiveVehicle`: `position` (`RoadFix`, com `timestamp` opcional), `heading` (graus),
`label` (padrão `'Veículo'`), `stale` (posição velha: cor apagada, sem halo) e
`staleLabel` (padrão `'posição desatualizada'`).

```tsx
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import {
  LiveRouteMap,
  LiveRouteMapLegend,
  type Coordinate,
  type LiveRouteMarker,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

const ROUTE: Coordinate[] = [
  { latitude: -23.5505, longitude: -46.6333 },
  { latitude: -23.553, longitude: -46.6371 },
  { latitude: -23.5558, longitude: -46.6406 },
];

const MARKERS: LiveRouteMarker[] = [
  { id: 'origem', ...ROUTE[0], label: 'Praça da Sé', kind: 'origin', badge: 3, visited: true },
  {
    id: 'embarque',
    ...ROUTE[1],
    label: 'Seu embarque',
    kind: 'stop',
    emphasis: true,
    glyphText: '1',
    content: <Text>Previsão de chegada em 4 min.</Text>,
  },
  { id: 'destino', ...ROUTE[2], label: 'Estação Luz', kind: 'destination' },
];

export function TripScreen({ position, heading, updatedAt }: { position: Coordinate; heading: number; updatedAt: number }) {
  const [trail, setTrail] = useState<TrackPoint[]>([]);
  useEffect(() => {
    setTrail((prev) => [...prev, { ...position, timestamp: updatedAt }]);
  }, [position, updatedAt]);
  const stale = Date.now() - updatedAt > 60_000;

  return (
    <ScrollView contentContainerStyle={{ gap: 12, padding: 16 }}>
      <LiveRouteMap
        route={ROUTE}
        trail={trail}
        markers={MARKERS}
        vehicle={{ position: { ...position, timestamp: updatedAt }, heading, label: 'Ônibus 42', stale }}
        follow
        panEnabled={false}
        height={300}
        etaLabel="Chegada estimada em 6 minutos"
        onMarkerOpenChange={(id) => console.log('painel', id)}
      />
      <LiveRouteMapLegend
        items={[
          { symbol: 'origin', label: 'Origem' },
          { symbol: 'stop', label: 'Seu embarque', emphasis: true, glyphText: '1' },
          { symbol: 'destination', label: 'Destino' },
          { symbol: 'vehicle', label: 'Ônibus' },
          { symbol: 'badge', label: 'Passageiros embarcando', badge: 3 },
          { symbol: 'route', label: 'Rota planejada' },
          { symbol: 'trail', label: 'Trajeto percorrido' },
        ]}
      />
    </ScrollView>
  );
}
```

!!! warning "`panEnabled={false}` dentro de `ScrollView`"
    O arrasto do mapa disputa o gesto com a rolagem vertical: o usuário tenta rolar a tela
    e acaba movendo o mapa. Dentro de um `ScrollView` (como acima), desligue o arrasto.
    Fora dele, mantenha o padrão `true`.

!!! tip "Seguir e recentralizar"
    Com `follow`, arrastar o mapa pausa o acompanhamento e mostra o botão
    **Recentralizar** (`recenterLabel`). Tocar nele volta a seguir o veículo.

!!! info "Diferença do web"
    Não há variáveis CSS: as cores vêm dos tokens semânticos do tema (`useTheme`). O
    `etaLabel` vira uma região viva (`accessibilityLiveRegion="polite"`) no Android e um
    anúncio do VoiceOver no iOS. Sem rota, marcadores nem veículo, o mapa mostra "Sem rota
    para mostrar ainda.".

!!! info "Cores dos glifos"
    Cada preenchimento tem a sua tinta, como no web: origem `successFg` com glifo em
    `surface`, parada `infoSolid` / `infoOnSolid`, destino `dangerSolid` / `dangerOnSolid`,
    visitado `textSecondary` com glifo em `surface` e contador `neutralSolid` /
    `neutralOnSolid`. O `glyphText` passa 4,5:1 sobre todos eles nos dois temas. O veículo
    parado (`stale`) também usa `textSecondary`.

!!! info "O veículo desliza"
    A cada nova posição, o veículo desliza por `animationMs` (600 ms por padrão) até ela,
    com a direção girando pelo menor arco. Com "Reduzir movimento" ligado no sistema
    (iOS/Android) ele pula direto, sem você fazer nada; `animationMs={0}` desliga para todo
    mundo. A animação roda no thread JS e não exige `react-native-reanimated`.

!!! tip "Voltar do Android fecha o painel"
    Com o painel de um marcador aberto, o botão/gesto de voltar do Android fecha o painel
    (e chama `onMarkerOpenChange(null)`) em vez de sair da tela. Com o painel fechado, o
    voltar segue para o navegador normalmente.

### Legenda — `LiveRouteMapLegend`

Desenha os mesmos glifos e cores do mapa. Sem `items`, mostra as seis entradas padrão no
idioma resolvido (pt-BR: Origem, Parada, Destino, Veículo, Rota planejada, Trajeto percorrido).

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `items` | `readonly LiveRouteLegendItem[]` | 6 entradas no idioma resolvido | Entradas em ordem |
| `markerScale` | `number` | `1` | Use o mesmo valor do mapa |
| `label` | `string` | `'Legenda do mapa'` | Nome acessível (é uma lista) |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma das entradas padrão e do `label` (`tempest.liveRouteMap.legend.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner |

Cada `LiveRouteLegendItem` tem `symbol` (`'origin' | 'stop' | 'destination' | 'vehicle' |
'route' | 'trail' | 'badge'`), `label` e, opcionalmente, `emphasis`, `glyphText`, `icon`,
`visited`, `stale` e `badge` (padrão `1`) para casar com o que o mapa mostra.

## Encaixe nas ruas (map-matching)

O GPS erra alguns metros. Encaixar cada leitura na rua mais próxima falha justamente onde
importa: numa rua paralela a poucos metros ou no lado errado de um cruzamento. O SDK
implementa o modelo oculto de Markov de Newson & Krumm (2009): cada leitura tem como
candidatas as ruas próximas, e a sequência mais provável vence — uma rua que o veículo não
poderia ter alcançado em um segundo perde para a que ele está percorrendo.

Tudo roda no aparelho, sem rede, sobre um grafo viário que **você** fornece.

### O grafo — `createRoadGraph`

`createRoadGraph({ nodes, edges, twoWay? })` recebe os nós (coordenadas) e as arestas
(`from`/`to` são **índices** em `nodes`) e monta um índice espacial (grade de 50 m) e a
adjacência. Monte uma vez por região e reaproveite: montar é a parte cara.

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `nodes` | `readonly Coordinate[]` | — | Vértices da malha |
| `edges` | `readonly E[]` (`E extends RoadEdge`) | — | Segmentos; qualquer campo extra seu (`id`, nome, limite) volta intacto nos resultados |
| `twoWay` | `boolean` | `false` | Padrão para arestas sem `twoWay` próprio |

`RoadEdge` é `{ from: number; to: number; twoWay?: boolean }`. Uma rua desenhada como
polilinha vira várias arestas, uma por par de vértices consecutivos. O retorno
(`RoadGraph<E>`) expõe `nodes`, `edges` e `directedEdgeCount`.

!!! warning "Erros e limites"
    Nó que não é coordenada finita ou aresta apontando para índice inexistente lança
    `RangeError`. Grafos que cruzam o antimeridiano não são suportados — divida-os.

### Trajeto gravado — `matchToRoads`

`matchToRoads(fixes, graph, options?)` processa o trajeto inteiro de uma vez (síncrono). As
leituras são `RoadFix` (`Coordinate` + `timestamp?`); um `TrackPoint` serve como está.

| Resultado | Tipo | Descrição |
| --- | --- | --- |
| `matches` | `(MatchedFix<E> \| null)[]` | Um por leitura, na mesma ordem; `null` sem rua ao alcance |
| `routes` | `MatchedRoute<E>[]` | O caminho percorrido, um por trecho contínuo, incluindo as ruas entre leituras |
| `breaks` | `number` | Quantas vezes a cadeia quebrou e recomeçou |
| `dropped` | `number` | Leituras puladas por `minSpacingM` (com `inferred: true`) |
| `unmatched` | `number` | Leituras sem rua dentro de `radiusM` |

`MatchedFix` traz `edge` (sua aresta), `edgeIndex`, `reversed`, `point` (a leitura
projetada na rua), `distanceM`, `offsetM` e `inferred`.

```tsx
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import {
  createRoadGraph,
  matchToRoads,
  ROAD_MATCH_DEFAULTS,
  type RoadEdge,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

interface Street extends RoadEdge {
  id: string;
  name: string;
}

const graph = createRoadGraph<Street>({
  nodes: [
    { latitude: -5.09, longitude: -42.8 },
    { latitude: -5.09, longitude: -42.79 },
    { latitude: -5.08, longitude: -42.79 },
  ],
  edges: [
    { from: 0, to: 1, twoWay: true, id: 'way/1', name: 'Av. Frei Serafim' },
    { from: 1, to: 2, id: 'way/2', name: 'Rua Areolino de Abreu' },
  ],
});

export function MatchedTrip({ fixes }: { fixes: TrackPoint[] }) {
  const result = useMemo(() => matchToRoads(fixes, graph, { sigmaM: 10 }), [fixes]);
  const streets = result.routes.flatMap((route) => route.edges.map((step) => step.edge.name));
  return (
    <View>
      <Text>Ruas: {streets.join(' → ')}</Text>
      <Text>
        Quebras: {result.breaks} · sem rua: {result.unmatched} · descartados: {result.dropped}
      </Text>
      <Text>σ padrão: {ROAD_MATCH_DEFAULTS.sigmaM} m</Text>
    </View>
  );
}
```

### Ajuste do modelo — `ROAD_MATCH_DEFAULTS`

Os padrões foram medidos em 100 viagens reais (~247 mil leituras a ~1 Hz) e estão em
`ROAD_MATCH_DEFAULTS` (objeto congelado).

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `sigmaM` | `7` | Ruído do GPS (desvio padrão, m) |
| `betaM` | `3` | Escala da transição (m); menor pune mais os desvios |
| `radiusM` | `200` | Ruas mais longe que isso não são candidatas |
| `maxCandidates` | `16` | Máximo de ruas candidatas por leitura |
| `minSpacingM` | `2 * sigmaM` | Leitura mais perto que isso da anterior não passa pelo modelo |
| `maxDetourM` | `100` | Desvio máximo entre rede e linha reta (m) |
| `detourPerSecondM` | `2` | Desvio extra por segundo entre leituras com `timestamp`; `0` desliga |
| `maxIntervalS` | `60` | Intervalos maiores que isso não ganham mais folga |

!!! tip "Fonte esparsa: mande o `timestamp`"
    Com uma leitura a cada 5–30 s, o veículo vira esquinas entre leituras e a cadeia
    quebra. Com `timestamp` em cada leitura, a folga cresce com o intervalo
    (`detourPerSecondM`) e o trajeto continua encadeado.

Opção fora da faixa lança `RangeError`; um `graph` que não veio de `createRoadGraph` lança
`TypeError`.

### Ao vivo — `createRoadMatcher`

O mesmo modelo, uma leitura por vez. `push(fix)` devolve `{ index, current, committed }`:
`current` é o melhor palpite agora (bom para desenhar o veículo, pode mudar) e
`committed` traz as leituras que ficaram definitivas. Uma leitura vira definitiva depois
que `lag` leituras mais novas "votaram" nela (padrão `ROAD_MATCHER_DEFAULT_LAG = 5`; `0`
confirma na hora). `flush()` confirma o que estiver pendente e começa uma nova cadeia;
`breaks`, `dropped` e `unmatched` (leituras sem rua dentro de `radiusM`, como no
`matchToRoads`) são contadores ao vivo.

```tsx
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import {
  createRoadGraph,
  createRoadMatcher,
  type MatchedFix,
  type RoadEdge,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

interface Street extends RoadEdge {
  name: string;
}

const graph = createRoadGraph<Street>({
  nodes: [
    { latitude: -5.09, longitude: -42.8 },
    { latitude: -5.09, longitude: -42.79 },
  ],
  edges: [{ from: 0, to: 1, twoWay: true, name: 'Av. Frei Serafim' }],
});

export function useSnappedVehicle(fix: TrackPoint | null) {
  const matcherRef = useRef(createRoadMatcher(graph, { lag: 3 }));
  const [snapped, setSnapped] = useState<MatchedFix<Street> | null>(null);
  useEffect(() => {
    if (!fix) return;
    const { current, committed } = matcherRef.current.push(fix);
    setSnapped(current);
    for (const { index, match } of committed) {
      console.log('fix', index, 'final em', match?.edge.name ?? 'nenhuma rua');
    }
  }, [fix]);
  return snapped;
}

export function SnappedLabel({ fix }: { fix: TrackPoint | null }) {
  const snapped = useSnappedVehicle(fix);
  return <Text>{snapped ? snapped.edge.name : '—'}</Text>;
}
```

!!! note "O que o matcher ao vivo não faz"
    Uma leitura confirmada nunca é revista, e as ruas **entre** leituras não são
    reconstruídas. Para o caminho completo, rode `matchToRoads` no trajeto terminado.

### No mapa — a prop `roads`

O jeito mais curto: passe o grafo ao `LiveRouteMap`. Ele desenha as ruas, encaixa veículo
e trajeto nelas e avisa cada encaixe em `onMatch`.

```tsx
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  createRoadGraph,
  LiveRouteMap,
  type RoadEdge,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

interface Street extends RoadEdge {
  name: string;
}

const graph = createRoadGraph<Street>({
  nodes: [
    { latitude: -5.09, longitude: -42.8 },
    { latitude: -5.09, longitude: -42.79 },
  ],
  edges: [{ from: 0, to: 1, twoWay: true, name: 'Av. Frei Serafim' }],
});

export function LiveOnRoads({ vehicle }: { vehicle: TrackPoint }) {
  const [street, setStreet] = useState<string>('—');
  return (
    <View>
      <LiveRouteMap
        route={graph.nodes}
        vehicle={{ position: vehicle, heading: vehicle.heading }}
        roads={graph}
        onMatch={(match) => setStreet(match?.edge.name ?? 'fora da malha')}
        follow
      />
      <Text>Rua atual: {street}</Text>
    </View>
  );
}
```

!!! tip "De onde vem o grafo"
    Do seu backend: um recorte do OpenStreetMap (ou de tiles vetoriais) serializado como
    `{ nodes, edges }` da região da viagem. O SDK não baixa nada sozinho.

## Pré-pedido de localização

`useGeolocation({ prompt: true })` e `usePositionTracker({ prompt: true })` (com um
`ModalsProvider`), ou `createPositionTracker({ prompt: ask })` com o `ask` do
`usePermissionPrompt`, mostram o modal estilizado do SDK antes do diálogo do sistema.
"Agora não" não chama o sistema e chega como `POSITION_PERMISSION_DENIED`. Um objeto no
lugar de `true` aceita as opções do prompt (`title`, `rationale`, `presentation`...).
Sem `prompt`, nada muda. Detalhes em [Pedir permissão com contexto](../tutorial/permission-prompt.md).

## Recapitulando

- `expo-location` só é carregada quando você lê a posição; as funções puras funcionam sem
  ela. Mapas usam `react-native-svg` e `react-native-gesture-handler`. Tudo roda no Expo Go.
- Matemática pura e offline: `haversineKm`, `pathLengthKm`, `bearingDeg`, `boundingBox`,
  `expandBounds`, `estimateTravel`. Rede só no `createOSRMBackend`, com URL sua.
- `useGeolocation` lê a posição; `usePositionTracker` / `createPositionTracker` gravam a
  trajetória. Erros são objetos `{ code, message }`: `POSITION_PERMISSION_DENIED` (terminal),
  `POSITION_UNAVAILABLE` (sinal perdido, recupera sozinho) e, só no hook,
  `POSITION_TIMEOUT`.
- `TrajectoryMap` desenha a trajetória; `LiveRouteMap` + `LiveRouteMapLegend` acompanham
  uma viagem ao vivo. Dentro de `ScrollView`, use `panEnabled={false}`.
- `createRoadGraph` + `matchToRoads` (trajeto pronto) ou `createRoadMatcher` / `roads`
  (ao vivo) encaixam o GPS nas ruas sem rede.
