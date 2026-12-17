# Roadmap

O objetivo do `tempest-react-native-sdk` é **espelhar o [`tempest-react-sdk`](https://github.com/mauriciobenjamin700/tempest-react-sdk) para React Native**: os mesmos componentes, hooks e módulos, com o mesmo nome e as mesmas props, rodando em **Android, iOS e web** (via react-native-web).

O acompanhamento vive nas [milestones](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestones) e nas issues com a label [`roadmap`](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues?q=label%3Aroadmap). Este arquivo diz **para onde** vamos; as issues dizem **o que falta**.

## Contrato de plataforma

Todo componente, hook ou módulo cai num destes três lugares:

| Import | Quando | Exemplo |
| --- | --- | --- |
| `tempest-react-native-sdk` | Funciona em Android, iOS e web com a mesma API. Diferença visual entre plataformas fica interna, em `index.ios.tsx` / `index.android.tsx`. | `Button`, `Input`, `BottomSheet`, `useDebounce` |
| `tempest-react-native-sdk/ios` | Só existe (ou só existe de forma fiel) no iOS. | Liquid Glass, controles SwiftUI via `@expo/ui` |
| `tempest-react-native-sdk/android` | Só existe (ou só existe de forma fiel) no Android. | Material You, controles Jetpack Compose via `@expo/ui` |

Regras:

- **Mesmo nome e mesmas props** do `tempest-react-sdk`. Divergência só quando a plataforma obriga, registrada na matriz de paridade.
- **Espelhar, não depender:** o pacote não importa o `tempest-react-sdk` em runtime (ele traz `react-dom` e `vite` como peer). Lógica pura pode ser portada, com teste fixando o comportamento.
- A raiz nunca importa `/ios` nem `/android`; importar `/ios` ou `/android` na plataforma errada falha alto em dev.
- O que só faz sentido no navegador (DOM, PWA, service worker) fica fora: status ⛔ na matriz.

## Fases

| Milestone | Foco | Issues |
| --- | --- | --- |
| [v0.1 — Fundação do pacote](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/1) | Estabilizar o PR #2, virar pacote publicável com `./ios` e `./android`, contrato de plataforma, matriz de paridade, tema alinhado, build iOS de simulador | #4 #5 #6 #7 #8 #9 |
| [v0.2 — Primitivas](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/2) | Formulário e exibição | #10 #11 |
| [v0.3 — Overlays e navegação](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/3) | Modal, Toast, Drawer, menus · AppShell, AppBar, Tabs, pickers em JS | #12 #13 |
| [v0.4 — Dados, mídia e composições](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/4) | Listas, gráficos · áudio, vídeo, câmera, chat, auth | #14 #15 |
| [v0.5 — Hooks e serviços](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/5) | Hooks e módulos (`http`, `i18n`, `auth`, `push`, `offline`…) | #16 #17 |
| [v0.6 — APIs por plataforma](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/6) | `tempest-react-native-sdk/ios` e `tempest-react-native-sdk/android` | #18 #19 |
| [Pesquisa](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/milestone/7) | Simulador virtual de iPhone/macOS em Linux/WSL | #3 |

A v0.1 é pré-requisito de todas as outras. Da v0.2 à v0.5 as fases podem andar em paralelo; a v0.6 depende do contrato de plataforma (#6) e do pacote publicável (#5).

## Fora de escopo (⛔ na matriz)

Do `tempest-react-sdk`, não são portados por dependerem de DOM, navegador ou PWA:

- **Componentes:** ClickOutside, Portal, VisuallyHidden, HoverCard, Menubar, NavigationMenu, Breadcrumbs, Navbar e Footer (o equivalente é `AppBar`), Resizable, ScrollArea, Table, DataTable e VirtualTable (o equivalente é `DataList`), InstallBanner, InstallButton, PostInstallPrompt, UpdatePrompt (avaliar versão com `expo-updates`), NProgress, PerfHud, StorageUsage, Command, Kbd, Dropzone.
- **Hooks:** `useBeforeInstallPrompt`, `useInstallPrompt`, `useServiceWorkerUpdate`, `useDocumentTitle`, `useFavicon`, `useFullscreen`, `useHover`, `useClickOutside`, `useIntersectionObserver`, `useResizeObserver`, `useFocusTrap`, `useKeyboardShortcut`, `useScrollLock`, `useScrollOverflow`, `useEventListener`, `useObjectUrl`, `useStorageEstimate`.
- **Módulos:** `vite`, `sw`, `node-css-loader`, `editor`.

A lista definitiva sai da matriz de paridade gerada por script (#7).
