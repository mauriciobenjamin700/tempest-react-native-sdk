# Luminância da foto e tela de câmera — plano de implementação

**Goal:** validar a luz de uma foto com a mesma regra do SDK web (média BT.709, 0 a 255) e dar ao `CameraPreview` uma tela cheia própria no showcase.

**Architecture:** funções puras em `/capture` medem pixels já decodificados. Em `/imaging`, `measurePhotoLuminance(uri)` reduz a foto com `expo-image-manipulator`, decodifica o PNG com um decodificador interno em JS e chama a função pura. A tela nova usa isso na revisão da foto.

**Tech Stack:** Expo SDK 58, React Native, Expo Router, Jest.

**Spec:** issues #101 e #102; referência web: `tempest-react-sdk/src/capture/luminance.ts` (v0.107.0).

## Global Constraints

- Branch `feat/image-luminance`, já criada de `dev`. **Não commitar, não dar push, não trocar de branch, não instalar pacotes.** Deixe tudo no working tree; o revisor cuida dos commits.
- Nenhuma dependência nova. `pngjs`/`parse-png` são transitivas: não importar.
- `/capture` e `/vision` não podem passar a importar `expo-image-manipulator` (peer opcional), nem indiretamente.
- Antes de usar API do Expo, ler `https://docs.expo.dev/versions/v58.0.0/`.
- JSDoc em inglês em tudo que for exportado; textos de UI em PT-BR; cada `index.tsx` com no máximo 150 linhas.
- TDD: escrever o teste, ver falhar, implementar, ver passar.
- Máquina modesta: rodar só os testes dos arquivos alterados, com `--maxWorkers=2`. Pular suíte completa, build nativo e emulador. No fim, dizer o que não rodou.

## Review Focus

- PNG RGBA, RGB, cinza e de 16 bits: mesma medida para a mesma imagem (Tarefa 1).
- PNG truncado, corrompido ou entrelaçado: erro tipado, nunca laço infinito nem valor falso (Tarefa 1).
- Medição que falha depois da captura: a foto continua aparecendo e utilizável (Tarefa 3).
- Toque duplo no obturador: uma captura só (Tarefa 3).
- "Tirar outra" antes de a medição terminar: o resultado antigo não aparece na foto nova (Tarefa 3).

---

## Tarefa 1: luminância no SDK

Caminhos em `packages/tempest-react-native-sdk/src/`.

**Criar**
- `services/capture/luminance.ts`
- `services/imaging/png/inflate.ts` e `services/imaging/png/decodePng.ts` (internos, não exportar no subpath)
- `services/imaging/photoLuminance.ts`
- testes: `services/capture/__tests__/luminance.test.ts`, `services/imaging/__tests__/decodePng.test.ts`, `services/imaging/__tests__/photoLuminance.test.ts`

**Modificar:** `sdk/capture.ts`, `sdk/vision.ts`, `sdk/imaging.ts`, `services/capture/index.ts`, `sdk/__tests__/publicApi.test.ts`

**Interfaces**

```ts
// services/capture/luminance.ts — exportado em /capture e /vision, como no web
export const LUMINANCE_SAMPLE_MAX_EDGE = 256;
export type LuminanceSource = ImageInput; // de services/vision/image
export function computeImageLuminance(source: LuminanceSource): number;
export function isLuminanceAcceptable(luminance: number, threshold: number): boolean; // luminance >= threshold
export class LowLuminanceError extends Error { readonly luminance: number; readonly threshold: number }

// services/imaging/png/inflate.ts — RFC 1950/1951
export function inflateZlib(input: Uint8Array, expectedLength: number): Uint8Array;
// services/imaging/png/decodePng.ts
export function decodePng(bytes: Uint8Array): { data: Uint8Array; width: number; height: number; format: 'rgba' };

// services/imaging/photoLuminance.ts — exportado em /imaging
export function measurePhotoLuminance(source: ImageSource): Promise<number>;
```

Decisões:
- `computeImageLuminance`: `(0.2126*R + 0.7152*G + 0.0722*B)`, média sobre os pixels; `0` quando largura ou altura é `0` (como no web); formato inválido lança `ImageLoadError` (vem do `loadImageSource`). Não reduz a imagem: quem chama passa a imagem já reduzida. Diferença do web, documentar.
- `LowLuminanceError`: `name` literal e a mesma mensagem do web: `Image is too dark to analyse. Capture again in a brighter environment.`
- O limite é sempre obrigatório: sem valor padrão no SDK.
- `decodePng`: não entrelaçado, tipos de cor 0, 2, 4 e 6, 8 e 16 bits (em 16, usar o byte alto), os 5 filtros, vários blocos `IDAT`. O resto lança `ImageDecodeError` (`services/imaging/exceptions`) dizendo o que não é suportado.
- `inflateZlib`: blocos stored, Huffman fixo e dinâmico. Entrada que acaba antes, distância inválida ou saída diferente de `expectedLength` lança `ImageDecodeError`. Conferir largura/altura antes de alocar.
- `measurePhotoLuminance`: `resizeImage(source, { width: 256, height: 256, fit: 'contain', type: 'image/png' })`, base64 para bytes com `atob` (como `services/push/utils.ts`), `decodePng`, `computeImageLuminance`. O PNG reduzido fica no cache do app até o sistema limpar: documentar no JSDoc.

**Passos**
- [ ] Testes de `computeImageLuminance`: branco `toBeCloseTo(255)`, preto `0`, vermelho puro `toBeCloseTo(54.213)`, verde `toBeCloseTo(182.376)`, azul `toBeCloseTo(18.411)`, metade preto/metade branco `toBeCloseTo(127.5)`, RGB e RGBA iguais, `0x0` devolve `0`.
- [ ] Testes de `isLuminanceAcceptable(70, 70) === true`, `(69.9, 70) === false`; `LowLuminanceError(12, 70)` com `name`, `luminance` e `threshold`.
- [ ] Testes de `decodePng`: montar os PNGs no teste com `node:zlib` (`deflateSync` nos níveis 0, 1 e 9, mais `strategy: Z_FIXED`), cobrindo os 5 filtros, cores 0/2/4/6, 8 e 16 bits e dois `IDAT`. Uma imagem 256x256 com ruído determinístico volta idêntica. Assinatura errada, `IDAT` cortado ao meio e entrelaçado lançam `ImageDecodeError`.
- [ ] Testes de `measurePhotoLuminance` com o mock de `expo-image-manipulator` (ver `imaging.test.tsx`) devolvendo o base64 de um PNG real cinza 128: `toBeCloseTo(128)`; conferir que pediu PNG com maior lado 256; falha ao carregar rejeita com `ImageDecodeError`.
- [ ] Ver os testes falharem, implementar, ver passar:
  `cd packages/tempest-react-native-sdk && npx jest luminance decodePng photoLuminance publicApi --maxWorkers=2`

## Tarefa 2: documentação do SDK

**Modificar:** `docs/modules/camera.md`, `docs/modules/camera.en.md`, `docs/modules/vision.md`, `docs/modules/vision.en.md`, a página de `/imaging` nos dois idiomas, `CHANGELOG.md`; regenerar `docs/reference/subpaths*.md`.

- [ ] `camera`: seção "Validar a luz da foto" com `takePicture` → `measurePhotoLuminance(photo.uri)` → `isLuminanceAcceptable(valor, 70)` → `LowLuminanceError`. Dizer que 70 é só exemplo e que esta escala é a do web, enquanto `onLightLevel` estima lux e serve de aviso ao vivo.
- [ ] `vision`: corrigir os trechos que dizem que `computeImageLuminance` não existe no nativo. `useLiveLuminance` e `useCameraStream` continuam sem existir.
- [ ] CHANGELOG em `[Unreleased]` / `### Added`, em inglês, citando `(#102)`.
- [ ] `node scripts/gen-subpath-reference.mjs` e depois com `--check`: sai 0.

## Tarefa 3: tela de câmera no showcase

Hoje o preview fica espremido em 240 px dentro do playground. Passa a ter rota própria, em tela cheia.

Caminhos em `apps/showcase/src/`.

**Criar**
- `app/camera.tsx`: só renderiza `<CameraScreen />`
- `features/showcase/screens/CameraScreen/`: `index.tsx`, `styles.module.ts`, `useCameraScreen.ts` (estado), `CameraTopBar.tsx`, `CameraBottomBar.tsx`, `PhotoReview.tsx`
- `features/showcase/__tests__/CameraScreen.test.tsx`

**Modificar**
- `app/_layout.tsx`: `<Stack.Screen name="camera" />` dentro do `Stack.Protected`, sem header, `presentation: 'fullScreenModal'`
- `features/showcase/index.ts`: exportar `CameraScreen`
- `components/demos/CameraDemo/index.tsx` e `styles.module.ts`: o botão "Ativar CameraPreview" vira "Abrir câmera" (`router.push('/camera')`); remover os estilos sem uso
- `screens/FlowsHubScreen/index.tsx`: ação principal "Abrir câmera" vai para `/camera`; o playground fica como secundária
- `__tests__/Showcase.test.tsx`: atualizar o teste do CameraDemo
- `.maestro/catalog.yaml`: passo que abre `tempestnativesdk://camera`, se `maestroFlows.test.ts` permitir

**Apagar:** `components/demos/CameraDemo/LivePreviewPanel.tsx`

**Layout** (coluna, fundo preto nos dois temas, status bar clara)

```
[ X ]        [ Foto | QR ]        [ flash ]
+-----------------------------------------+
|             CameraPreview (flex 1)      |
|  Foto: pílula de luz no topo            |
|  QR: mira central e "Aponte para um QR" |
+-----------------------------------------+
[ última foto ]    ( obturador )    [ virar ]
```

- As barras ficam fora do preview, com `useSafeAreaInsets`; assim os botões da tela de permissão do `CameraPreview` seguem visíveis e tocáveis.
- Obturador: círculo branco de 72 px com anel. Demais botões: 48x48. Ícones de `@solar-icons/react-native/bold/*` (`close`, `bolt`, `camera-rotate`, `qr-code`), conferindo o nome do export. Cores sobre preto fixas nos estilos, porque não dependem do tema.
- `accessibilityLabel`: "Fechar câmera", "Flash: desligado|ligado|automático", "Tirar foto", "Virar câmera", "Ver última foto".
- Modo Foto (padrão): obturador, ciclo de flash `off → on → auto`, `onLightLevel`. Pílula: "Pouca luz" ou "Luz boa"; some com flash diferente de `off` ou ao trocar de modo ou de câmera.
- Modo QR: `enableBarcodeScanner`, sem medidor, flash `off` e obturador escondido. O resultado aparece embaixo, com "Ler outro".
- Obturador desabilitado e com indicador durante a captura. Usar uma ref além do estado para barrar toque duplo.
- Erros em PT-BR por `code`: `not-ready` "A câmera ainda está abrindo. Tente de novo."; `permission` "Permita o uso da câmera para tirar fotos."; `unavailable` "Câmera indisponível neste aparelho."; outros "Não foi possível tirar a foto. Tente de novo."
- Fechar: `router.canGoBack() ? router.back() : router.replace('/(tabs)')`, porque a rota abre por deep link.

**Revisão da foto** (`PhotoReview`, cobre a tela; `CameraPreview` com `active={false}`)
- Foto inteira (`contain`), tamanho em pixels e o resultado de `measurePhotoLuminance`.
- Medindo: "Medindo a luz...". Abaixo de `MIN_PHOTO_LUMINANCE = 70` (constante do showcase): aviso "Foto escura (N de 255). Procure mais luz e tire outra." Aceitável: "Luz boa (N de 255)". Falha: "Não foi possível medir a luz."
- Botões "Tirar outra" e "Usar foto". "Usar foto" guarda como última foto e volta ao preview. O voltar do Android na revisão equivale a "Tirar outra".
- Descartar o resultado da medição se a foto mudou ou a tela desmontou.

**Passos**
- [ ] Testes de `CameraScreen` (mock de `expo-camera` como em `CameraPreviewCapture.test.tsx`; mock de `measurePhotoLuminance`):
  - tirar foto abre a revisão; `40` mostra "Foto escura (40 de 255)", `120` mostra "Luz boa (120 de 255)";
  - medição rejeitada mostra "Não foi possível medir a luz." e "Usar foto" funciona;
  - dois toques seguidos no obturador chamam `takePictureAsync` uma vez;
  - "Tirar outra" com medição pendente e nova foto não mostra o valor antigo;
  - flash percorre os três valores; "Virar câmera" alterna `facing`;
  - modo QR esconde o obturador e mostra o código lido;
  - erro `not-ready` mostra o texto em PT-BR; fechar sem histórico usa `replace`.
- [ ] Ver falhar, implementar, ver passar:
  `cd apps/showcase && npx jest CameraScreen Showcase maestroFlows --maxWorkers=2`

## Verificação final

- [ ] Um por vez, na raiz: `npx eslint <arquivos alterados>`, `npm run typecheck`, `npm run check:sdk-boundary`, `npm run check:component-size`, `node scripts/gen-subpath-reference.mjs --check`
- [ ] `git status --short` e um resumo do que foi feito, do que não rodou e de qualquer desvio do plano.

Fica para teste em aparelho: tempo de `measurePhotoLuminance`, orientação da foto, flash e aparência da tela em Android e iOS.
