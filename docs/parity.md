# Matriz de paridade com o tempest-react-sdk

> Arquivo gerado por `npm run parity:write` (`scripts/check-parity.mjs`). Não edite à mão:
> altere `scripts/parity-status.json` ou exporte o item num entry de `packages/tempest-react-native-sdk/src/sdk/`.

Legenda: ✅ portado · 🔁 equivalente nativo · 🍎 só iOS · 🤖 só Android · ⛔ não se aplica · ⏳ pendente.

## Resumo

| Categoria | Total | ✅ | 🔁 | 🍎 | 🤖 | ⛔ | ⏳ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Componentes | 147 | 119 | 7 | 0 | 0 | 21 | 0 |
| Hooks | 57 | 39 | 0 | 0 | 0 | 18 | 0 |
| Módulos | 42 | 34 | 3 | 0 | 0 | 5 | 0 |

## Componentes

| Item | Status | Observação |
| --- | --- | --- |
| Accordion | ✅ portado | exportado por `src/sdk` |
| AIChat | ✅ portado | exportado por `src/sdk` |
| Alert | ✅ portado | exportado por `src/sdk` |
| AppBar | ✅ portado | exportado por `src/sdk` |
| AppShell | ✅ portado | exportado por `src/sdk` |
| AspectRatio | ✅ portado | exportado por `src/sdk` |
| AudioPlayer | ✅ portado | exportado por `src/sdk` |
| AudioRecorder | ✅ portado | exportado por `src/sdk` |
| AuthForm | ✅ portado | exportado por `src/sdk` |
| AuthPage | ✅ portado | exportado por `src/sdk` |
| Avatar | ✅ portado | exportado por `src/sdk` |
| AvatarGroup | ✅ portado | exportado por `src/sdk` |
| Badge | ✅ portado | exportado por `src/sdk` |
| Banner | ✅ portado | exportado por `src/sdk` |
| BarcodeScanner | ✅ portado | exportado por `src/sdk` |
| BarList | ✅ portado | exportado por `src/sdk` |
| BottomNavigation | ✅ portado | exportado por `src/sdk` |
| BottomSheet | ✅ portado | exportado por `src/sdk` |
| Breadcrumbs | ⛔ não se aplica | Padrão web; no mobile a navegação é por stack com botão voltar. |
| Button | ✅ portado | exportado por `src/sdk` |
| Calendar | ✅ portado | exportado por `src/sdk` |
| Card | ✅ portado | exportado por `src/sdk` |
| Carousel | ✅ portado | exportado por `src/sdk` |
| Center | ✅ portado | exportado por `src/sdk` |
| Chat | ✅ portado | exportado por `src/sdk` |
| Checkbox | ✅ portado | exportado por `src/sdk` |
| ChipInput | ✅ portado | exportado por `src/sdk` |
| ClickOutside | ⛔ não se aplica | Conceito de DOM; no toque use Pressable/Modal com onRequestClose. |
| CodeBlock | ✅ portado | exportado por `src/sdk` |
| Collapsible | ✅ portado | exportado por `src/sdk` |
| Combobox | ✅ portado | exportado por `src/sdk` |
| Command | ⛔ não se aplica | Paleta de comandos guiada por teclado. |
| ConditionalWrapper | ✅ portado | exportado por `src/sdk` |
| ConfirmDialog | ✅ portado | exportado por `src/sdk` |
| ContextMenu | ✅ portado | exportado por `src/sdk` |
| CopyButton | ✅ portado | exportado por `src/sdk` |
| DataList | ✅ portado | exportado por `src/sdk` |
| DataTable | 🔁 equivalente nativo | `DataList` — Tabela com colunas não cabe no celular; cada linha vira um item da DataList (use applyFilters/FilterBar para filtrar). Suporta renderExpanded (controlado/não controlado) e helper formatCell(value, format, locale) (assinatura mais simples que o web formatCell(format, value, row, locale), pois não há conceito de coluna/linha tabular). |
| DatePicker | ✅ portado | exportado por `src/sdk` |
| DateRangePicker | ✅ portado | exportado por `src/sdk` |
| DescriptionList | ✅ portado | exportado por `src/sdk` |
| Divider | ✅ portado | exportado por `src/sdk` |
| Drawer | ✅ portado | exportado por `src/sdk` |
| DropdownMenu | ✅ portado | exportado por `src/sdk` |
| Dropzone | ⛔ não se aplica | Arrastar e soltar arquivos; no mobile use FileUpload/seletor de arquivos. |
| EmptyState | ✅ portado | exportado por `src/sdk` |
| ErrorPage | ✅ portado | exportado por `src/sdk` |
| ErrorState | ✅ portado | exportado por `src/sdk` |
| ErrorText | ✅ portado | exportado por `src/sdk` |
| FileUpload | ✅ portado | exportado por `src/sdk` |
| FilterBar | ✅ portado | exportado por `src/sdk` |
| FilterPanel | ✅ portado | exportado por `src/sdk` |
| FloatingActionButton | ✅ portado | exportado por `src/sdk` |
| Footer | ⛔ não se aplica | Rodapé de site; no app use AppTabs ou ações na tela. |
| For | ✅ portado | exportado por `src/sdk` |
| ForceUpdatePage | ✅ portado | exportado por `src/sdk` |
| Form | ✅ portado | exportado por `src/sdk` |
| HoverCard | ⛔ não se aplica | Não há hover em telas de toque. |
| Image | ✅ portado | exportado por `src/sdk` |
| ImageCropper | ✅ portado | exportado por `src/sdk` |
| Input | ✅ portado | exportado por `src/sdk` |
| InstallBanner | ⛔ não se aplica | Instalação de PWA; o app nativo vem da loja. |
| InstallButton | ⛔ não se aplica | Instalação de PWA; o app nativo vem da loja. |
| Kanban | ✅ portado | exportado por `src/sdk` |
| Kbd | ⛔ não se aplica | Atalhos de teclado físico não se aplicam ao mobile. |
| Label | ✅ portado | exportado por `src/sdk` |
| Layout | 🔁 equivalente nativo | `Container / Stack / Grid` — Mesmos nomes do web: a pasta Layout exporta Container, Stack e Grid. Grid usa linhas flex com peso por coluna (sem CSS grid no nativo). |
| Lightbox | ✅ portado | exportado por `src/sdk` |
| ListTile | ✅ portado | exportado por `src/sdk` |
| MaintenancePage | ✅ portado | exportado por `src/sdk` |
| Markdown | ✅ portado | exportado por `src/sdk` |
| Masonry | ✅ portado | exportado por `src/sdk` |
| Menubar | ⛔ não se aplica | Barra de menus de desktop; sem equivalente mobile. |
| Modal | ✅ portado | exportado por `src/sdk` |
| ModalsManager | 🔁 equivalente nativo | `ModalsProvider / useModals` — A pasta web exporta ModalsProvider e useModals; mesmos nomes e mesma API aqui, cada entrada é um Modal nativo. |
| Money | ✅ portado | exportado por `src/sdk` |
| MultiSelect | ✅ portado | exportado por `src/sdk` |
| Navbar | ⛔ não se aplica | Use AppBar. |
| NavigationMenu | ⛔ não se aplica | Navegação de site; no app use Expo Router (AppTabs/stack). |
| NavigationRail | ✅ portado | exportado por `src/sdk` |
| NotFoundPage | ✅ portado | exportado por `src/sdk` |
| NotificationCenter | ✅ portado | exportado por `src/sdk` |
| NProgress | ⛔ não se aplica | Barra de progresso de navegação de página web. |
| OfflineIndicator | ✅ portado | exportado por `src/sdk` |
| Page | ✅ portado | exportado por `src/sdk` |
| Pagination | ✅ portado | exportado por `src/sdk` |
| PasswordInput | ✅ portado | exportado por `src/sdk` |
| PerfHud | ⛔ não se aplica | Métricas de navegador; use as ferramentas de dev do React Native. |
| PermissionPage | ✅ portado | exportado por `src/sdk` |
| PinInput | ✅ portado | exportado por `src/sdk` |
| Popover | ✅ portado | exportado por `src/sdk` |
| Portal | ⛔ não se aplica | Sem DOM; overlays usam Modal ou o host do navegador. |
| PostInstallPrompt | ⛔ não se aplica | Instalação de PWA; o app nativo vem da loja. |
| ProfilePage | ✅ portado | exportado por `src/sdk` |
| Progress | ✅ portado | exportado por `src/sdk` |
| QRCode | ✅ portado | exportado por `src/sdk` |
| Radio | ✅ portado | exportado por `src/sdk` |
| RangeSlider | ✅ portado | exportado por `src/sdk` |
| RatingStars | ✅ portado | exportado por `src/sdk` |
| RefreshIndicator | ✅ portado | exportado por `src/sdk` |
| RelativeTime | ✅ portado | exportado por `src/sdk` |
| Resizable | ⛔ não se aplica | Painéis redimensionáveis por ponteiro não se aplicam ao mobile. |
| Responsive | 🔁 equivalente nativo | `Show / Hide` — Mesmos nomes do web: a pasta Responsive exporta Show e Hide, lidos de useWindowDimensions. |
| Reveal | ✅ portado | exportado por `src/sdk` |
| SafeArea | ✅ portado | exportado por `src/sdk` |
| Scheduler | ✅ portado | exportado por `src/sdk` |
| ScrollArea | ⛔ não se aplica | ScrollView/FlatList já fazem a rolagem nativa. |
| SearchBar | ✅ portado | exportado por `src/sdk` |
| SectionHeader | ✅ portado | exportado por `src/sdk` |
| SegmentedControl | ✅ portado | exportado por `src/sdk` |
| Select | ✅ portado | exportado por `src/sdk` |
| ShareActions | ✅ portado | exportado por `src/sdk` |
| ShareButton | ✅ portado | exportado por `src/sdk` |
| Sidebar | ✅ portado | exportado por `src/sdk` |
| SignaturePad | ✅ portado | exportado por `src/sdk` |
| Skeleton | ✅ portado | exportado por `src/sdk` |
| Slider | ✅ portado | exportado por `src/sdk` |
| Spacer | ✅ portado | exportado por `src/sdk` |
| Sparkline | ✅ portado | exportado por `src/sdk` |
| Spinner | ✅ portado | exportado por `src/sdk` |
| Stat | ✅ portado | exportado por `src/sdk` |
| StatusPage | ✅ portado | exportado por `src/sdk` |
| Stepper | ✅ portado | exportado por `src/sdk` |
| StepperInput | ✅ portado | exportado por `src/sdk` |
| StorageUsage | ⛔ não se aplica | Depende da Storage API do navegador. |
| Switch | ✅ portado | exportado por `src/sdk` |
| SyncStatusBadge | ✅ portado | exportado por `src/sdk` |
| Table | 🔁 equivalente nativo | `DataList` — Tabela vira lista: cada linha é um item renderizado por renderItem. |
| Tabs | ✅ portado | exportado por `src/sdk` |
| Tag | ✅ portado | exportado por `src/sdk` |
| Textarea | ✅ portado | exportado por `src/sdk` |
| Timeline | ✅ portado | exportado por `src/sdk` |
| TimePicker | ✅ portado | exportado por `src/sdk` |
| Toast | 🔁 equivalente nativo | `ToastProvider / useToast` — A pasta web exporta ToastProvider e useToast; mesmos nomes e mesma API aqui, pilha sem portal. A mais: showAccentBorder (provider e por toast) esconde a faixa colorida da esquerda. |
| Toggle | ✅ portado | exportado por `src/sdk` |
| ToggleGroup | ✅ portado | exportado por `src/sdk` |
| Tooltip | ✅ portado | exportado por `src/sdk` |
| Tour | ✅ portado | exportado por `src/sdk` |
| Transfer | ✅ portado | exportado por `src/sdk` |
| TreeView | ✅ portado | exportado por `src/sdk` |
| TruncateText | ✅ portado | exportado por `src/sdk` |
| UpdatePrompt | ⛔ não se aplica | Atualização de service worker; no nativo use expo-updates. |
| VideoPlayer | ✅ portado | exportado por `src/sdk` |
| VirtualList | ✅ portado | exportado por `src/sdk` |
| VirtualTable | 🔁 equivalente nativo | `DataList` — Linhas viram itens de lista como na DataList; para milhares de linhas use VirtualList (FlatList). |
| VisuallyHidden | ⛔ não se aplica | Use accessibilityLabel/accessibilityHint. |
| Wizard | ✅ portado | exportado por `src/sdk` |

## Hooks

| Item | Status | Observação |
| --- | --- | --- |
| useAnnounce | ✅ portado | exportado por `src/sdk` |
| useAsync | ✅ portado | exportado por `src/sdk` |
| useBeforeInstallPrompt | ⛔ não se aplica | Instalação de PWA. |
| useBreakpoint | ✅ portado | exportado por `src/sdk` |
| useClickOutside | ⛔ não se aplica | Conceito de DOM; use Pressable/Modal. |
| useClientFilter | ✅ portado | exportado por `src/sdk` |
| useClipboard | ✅ portado | exportado por `src/sdk` |
| useCountdown | ✅ portado | exportado por `src/sdk` |
| useCounter | ✅ portado | exportado por `src/sdk` |
| useDebounce | ✅ portado | exportado por `src/sdk` |
| useDeepMemo | ✅ portado | exportado por `src/sdk` |
| useDisclosure | ✅ portado | exportado por `src/sdk` |
| useDocumentTitle | ⛔ não se aplica | Não há título de documento; o título vem do header do Expo Router. |
| useDocumentVisibility | ✅ portado | exportado por `src/sdk` |
| useDraftFilters | ✅ portado | exportado por `src/sdk` |
| useEventListener | ⛔ não se aplica | Eventos de DOM; no nativo use as APIs de cada módulo. |
| useFavicon | ⛔ não se aplica | Não há favicon no app nativo. |
| useFocusTrap | ⛔ não se aplica | Modal nativo já isola o foco de acessibilidade. |
| useFullscreen | ⛔ não se aplica | Fullscreen API do navegador. |
| useFullscreenElement | ⛔ não se aplica | Depende da Fullscreen API do navegador (document.fullscreenElement); no app nativo a tela já é cheia e o modo imersivo é configurado pelo app/StatusBar. |
| useGeolocation | ✅ portado | exportado por `src/sdk` |
| useHover | ⛔ não se aplica | Não há hover em telas de toque. |
| useIdle | ✅ portado | exportado por `src/sdk` |
| useInstallPrompt | ⛔ não se aplica | Instalação de PWA. |
| useIntersectionObserver | ⛔ não se aplica | Use onViewableItemsChanged do FlatList. |
| useInterval | ✅ portado | exportado por `src/sdk` |
| useIsFirstRender | ✅ portado | exportado por `src/sdk` |
| useKeyboardShortcut | ⛔ não se aplica | Atalhos de teclado físico não se aplicam ao mobile. |
| useLatestRef | ✅ portado | exportado por `src/sdk` |
| useListState | ✅ portado | exportado por `src/sdk` |
| useLocalStorage | ✅ portado | exportado por `src/sdk` |
| useLongPress | ✅ portado | exportado por `src/sdk` |
| useLongPressHandlers | ✅ portado | exportado por `src/sdk` |
| useMap | ✅ portado | exportado por `src/sdk` |
| useMediaDevices | ✅ portado | exportado por `src/sdk` |
| useMediaPermission | ✅ portado | exportado por `src/sdk` |
| useMediaQuery | ✅ portado | exportado por `src/sdk` |
| useObjectUrl | ⛔ não se aplica | Blob URLs do navegador; no nativo use URIs de arquivo. |
| useOnline | ✅ portado | exportado por `src/sdk` |
| usePagination | ✅ portado | exportado por `src/sdk` |
| usePermissionStatus | ✅ portado | exportado por `src/sdk` |
| usePrevious | ✅ portado | exportado por `src/sdk` |
| usePushToTalk | ✅ portado | exportado por `src/sdk` |
| useQueue | ✅ portado | exportado por `src/sdk` |
| useResizeObserver | ⛔ não se aplica | Use onLayout. |
| useScrollLock | ⛔ não se aplica | Use scrollEnabled no ScrollView. |
| useScrollOverflow | ⛔ não se aplica | Use onContentSizeChange/onLayout do ScrollView. |
| useServiceWorkerUpdate | ⛔ não se aplica | Service worker não existe no nativo; use expo-updates. |
| useSet | ✅ portado | exportado por `src/sdk` |
| useSortable | ✅ portado | exportado por `src/sdk` |
| useStableCallback | ✅ portado | exportado por `src/sdk` |
| useStorageEstimate | ⛔ não se aplica | Depende da Storage API do navegador. |
| useThrottle | ✅ portado | exportado por `src/sdk` |
| useTimeout | ✅ portado | exportado por `src/sdk` |
| useToggle | ✅ portado | exportado por `src/sdk` |
| useTypewriter | ✅ portado | exportado por `src/sdk` |
| useWindowSize | ✅ portado | exportado por `src/sdk` |

## Módulos

| Item | Status | Observação |
| --- | --- | --- |
| access | ✅ portado |  |
| app | ✅ portado | AppProviders compõe errorBoundary → query → theme → i18n como no web, com as mesmas props. A camada theme é o TempestProvider (theme aceita defaultTheme e themeOverrides; storage, camera e defaultProfile ficam na raiz); storageKey, target, attribute e themeColor do web são de DOM e não existem: a preferência persiste pelo adapter storage. O tema de navegação do Expo Router, a status bar e o ToastProvider ficam sempre montados; a prop toast (só no nativo) repassa as props do ToastProvider, como showAccentBorder. |
| audio | ✅ portado |  |
| auth | ✅ portado | Portado em src/services/auth, incluindo createTempestAuth sobre createSecureStorage (Keychain/Keystore via expo-secure-store). Passkeys (createPasskeyClient, usePasskey* e helpers WebAuthn) não se aplicam: são o encanamento de navigator.credentials, e no Android/iOS passkey passa por Credential Manager/ASAuthorization (módulo nativo não instalado). Detalhes no JSDoc de src/services/auth/index.ts. |
| br | ✅ portado |  |
| capture | ✅ portado |  |
| charts | 🔁 equivalente nativo | `AreaChart, BarChart, LineChart, PieChart, RadarChart, sequentialScale, divergingScale` — Exportados por /charts e desenhados com react-native-svg (sem recharts). Escalas sequentialScale/divergingScale retornam hex do tema (light/dark) em vez de CSS vars. |
| data | ✅ portado |  |
| editor | ⛔ não se aplica | Editor rich text baseado em DOM. |
| error-boundary | ✅ portado |  |
| feature-flags | ✅ portado |  |
| forms | ✅ portado |  |
| geo | ✅ portado | Portado em src/services/geo, incluindo TrajectoryMap, LiveRouteMap e LiveRouteMapLegend (react-native-svg + react-native-gesture-handler). |
| http | ✅ portado |  |
| i18n | ✅ portado |  |
| icons | ✅ portado | Mesmos nomes e props (Icon, IconPicker, registerIcons, fromMaterialSymbol...). Os slugs de iconNames (inclui todo alvo de materialToLucide) são desenhados com glifos Solar; outro slug do lucide só renderiza após registerIcons/IconProvider. loadIcon/preloadIcons são no-op (ícones vêm no bundle) e size é só numérico. |
| imaging | ✅ portado |  |
| logger | ✅ portado |  |
| neural | ⛔ não se aplica | Supressor de ruído RNNoise roda em AudioWorklet + WebAssembly no navegador; o React Native não tem AudioWorklet nem um grafo de áudio programável (expo-audio não expõe DSP). |
| node-css-loader | ⛔ não se aplica | Loader de CSS para Node; o app não usa CSS. |
| oauth | ✅ portado |  |
| offline | ✅ portado | Portado em src/services/offline. createOfflineStore/ALL_OWNERS/createOfflineDatabase e os tipos de anexo do outbox não se aplicam: a superfície é o Dexie/IndexedDB, que não existe no Android/iOS (o outbox nativo persiste em AsyncStorage, sem anexos). Detalhes no JSDoc de src/services/offline/index.ts. |
| payments | ✅ portado |  |
| perf | ✅ portado | Mesma API. No Android/iOS os long frames vêm de um amostrador de gaps de requestAnimationFrame (thread JS, gaps que atravessam background são descartados) e deviceMemoryGb vem do expo-device; hardwareConcurrency e jsHeapUsedMb ficam null fora do web. |
| push | ✅ portado |  |
| query | ✅ portado | Subconjunto: o QueryClient é do próprio SDK (sem @tanstack/react-query), com useQuery, useMutation, QueryClient, QueryClientProvider e as opções documentadas no /query. Não existem useInfiniteQuery (use useCursorQuery), useQueries, useSuspenseQuery, devtools, networkMode, useOfflineMutation e persistQueryClientOffline; fila de escrita offline fica no /offline. |
| router | 🔁 equivalente nativo | `expo-router + RouteGuard / useReturnTo / useUrlState` — Roteamento por arquivos do Expo Router substitui AppRouter/defineRoutes e as reexportações do react-router; RouteGuard, useReturnTo e useUrlState mantêm a API (from viaja como search param, escrita sempre in-place). |
| share | ✅ portado | exportado por `src/sdk` |
| speech | ✅ portado |  |
| sse | ✅ portado |  |
| store | ✅ portado |  |
| styles | 🔁 equivalente nativo | `createStyles / useStyles + tokens de src/styles` — O módulo web entrega CSS; no nativo os estilos são StyleSheet tipado a partir dos mesmos tokens. |
| sw | ⛔ não se aplica | Service worker não existe no nativo. |
| tabular | ✅ portado | CompactPredictor (JS puro), manifest/loadEdgePackage, TabularPredictor e useTabularPredictor sobre onnxruntime-react-native (peer opcional, carregado sob demanda; exige development build). Provider padrão cpu (não wasm). O cache de modelo (fetchModelBytes, isModelCached, cacheModelBytes, clearModelCache) é só em memória: o SDK não depende de expo-file-system. Os assets WASM do ORT (configureOrtAssets) não se aplicam. |
| telemetry | ✅ portado | Mesma API (adapters, createAppErrorReporter, createDeviceFacts...). A reconexão vem do expo-network; a fila de erros aceita também um StorageAdapter assíncrono (createExpoStorage) para persistir no nativo; o modelo do aparelho vem do expo-device. |
| testing | ✅ portado | createMockHandlers e renderWithTempestProviders sobre @testing-library/react-native (render é assíncrono). |
| theme | ✅ portado | createTheme aceita o formato de override do web SDK; tokens do web SDK expostos como aliases em theme.colors. |
| utils | ✅ portado |  |
| vision | ✅ portado | Inferência ONNX no dispositivo sobre onnxruntime-react-native (peer opcional, carregado sob demanda; exige development build): OrtSession, Classifier, Detector, Segmenter, resultados, pré/pós-processamento e metadados do modelo com a mesma API. Diferenças: predict() recebe pixels (RGBImage ou { data, width, height } RGB/RGBA/BGR/BGRA), não URL/Blob/elemento DOM, porque o Expo não expõe pixels decodificados; reamostragem bilinear em JS no lugar do canvas; providers nativos (cpu/xnnpack/coreml/nnapi) sem fallback de WebGPU; cache do modelo só em memória; sem entrada float16. DetectClassify (pipeline fundido) e o hook de câmera/luminância não foram portados. |
| vite | ⛔ não se aplica | Plugin de build do Vite; o app usa Metro. |
| webrtc | ✅ portado | createPeerMesh (mesma API e mesmos tipos de mensagem do web SDK, incluindo openDataChannel e callbacks onDataChannel/onDataMessage), ajuste de SDP Opus, bitrate, estatísticas de link, qualidade de mesh e useLinkStats, captura (getUserMedia, getDisplayMedia, isScreenCaptureSupported, ScreenCaptureUnavailableError, enumerateMediaDevices, stopMediaStream, useUserMedia, useScreenCapture) e MediaStreamView (RTCView) sobre react-native-webrtc (peer opcional, carregado sob demanda; exige o config plugin @config-plugins/react-native-webrtc e development build). Diferenças: tipos estruturais (WebRtcPeerConnectionLike, WebRtcMediaStreamLike) no lugar dos tipos DOM; stream renderizado por MediaStreamView em vez de <video srcObject>. Captura de tela exige foreground service mediaProjection no Android e Broadcast Upload Extension assinada no iOS. Pendente: PiP do iOS (RTCPIPView usa findNodeHandle/dispatchViewManagerCommand legados; adiado até validar em build iOS real). |
| ws | ✅ portado |  |
