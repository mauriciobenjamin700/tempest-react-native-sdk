import {
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
  type ShowcaseItem,
  type ShowcaseSlug,
} from '../types';

export const SHOWCASE_REGISTRY: readonly ShowcaseItem[] = [
  {
    slug: 'foundations',
    name: 'Tokens & Theme',
    category: 'Foundations',
    description:
      'Paleta semântica Light/Dark, escala de espaçamento, raios de borda e tipografia consumidos via useTheme e useStyles, e ThemeScope para forçar um esquema numa seção.',
    importPath: 'tempest-react-native-sdk',
    snippet: `import { createTheme, useStyles, useTheme } from 'tempest-react-native-sdk';

const theme = useTheme();
const custom = createTheme('light', { colors: { accent: '#4F6EF7' } });`,
    tags: ['palette', 'tokens', 'spacing', 'radius', 'typography', 'theme'],
  },
  {
    slug: 'button-badge',
    name: 'Button & Badge',
    category: 'UI Primitives',
    description:
      'Ações interativas com oito variantes (primary, secondary, danger, success, ghost, soft, outline, link), cinco tamanhos, pílula, só ícone e badges semânticos para status.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Button, Badge } from 'tempest-react-native-sdk/ui';

<Button label="Continuar" variant="primary" size="md" onPress={handleSave} />
<Badge label="Ativo" variant="success" />`,
    tags: ['button', 'badge', 'actions', 'status', 'cta'],
  },
  {
    slug: 'form-controls',
    name: 'Form Controls',
    category: 'UI Primitives',
    description:
      'Campos de texto acessíveis com Label, estado obrigatório/erro/desabilitado e seletor segmentado.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Input, Label, SegmentedControl } from 'tempest-react-native-sdk/ui';

<Input label="E-mail" required error={error} value={email} onChangeText={setEmail} />
<SegmentedControl options={options} value={plan} onChange={setPlan} />`,
    tags: ['input', 'label', 'segmented', 'form', 'field'],
  },
  {
    slug: 'cards-lists',
    name: 'Cards & Lists',
    category: 'UI Primitives',
    description:
      'Superfícies agrupadas com Card, ListSection, ListTile, Divider e seções expansíveis com Collapsible.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { ListTile } from 'tempest-react-native-sdk/ui';
import { Card, ListSection, Divider, Collapsible } from 'tempest-react-native-sdk/ui';

<ListSection title="Conta">
  <ListTile title="Perfil" value="Ativo" showChevron onPress={openProfile} />
</ListSection>`,
    tags: ['card', 'list', 'row', 'divider', 'collapsible', 'accordion'],
  },
  {
    slug: 'display',
    name: 'Display & Feedback',
    category: 'UI Primitives',
    description:
      'Avatar com iniciais automáticas, EmptyState acionável, superfícies ThemedView, ThemedText e ExternalLink.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Avatar, EmptyState, ThemedText, ExternalLink } from 'tempest-react-native-sdk/ui';

<Avatar name="Tempest User" size="md" />
<EmptyState title="Sem itens" description="Crie o primeiro item." actionLabel="Criar" onAction={add} />`,
    tags: ['avatar', 'empty', 'text', 'view', 'link', 'typography'],
  },
  {
    slug: 'data-display',
    name: 'Data Display',
    category: 'UI Primitives',
    description:
      'Accordion, SectionHeader, Stat, Money, RelativeTime, TruncateText e RatingStars para exibir dados e métricas.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Accordion, Money, RatingStars, RelativeTime, Stat } from 'tempest-react-native-sdk/ui';

<Stat label="Receita" value={<Money cents={1234500} />} delta="+12%" />
<RelativeTime date={order.createdAt} updateEvery={15_000} />
<RatingStars value={rating} onChange={setRating} />`,
    tags: ['accordion', 'section', 'stat', 'kpi', 'money', 'currency', 'time', 'truncate', 'rating', 'stars'],
  },
  {
    slug: 'feedback-display',
    name: 'Feedback & Loading',
    category: 'UI Primitives',
    description:
      'Alert e Banner com tons semânticos, ErrorState com retry, Progress determinado/indeterminado, Spinner e Skeleton que respeitam reduced motion.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import {
  Alert,
  Banner,
  ErrorState,
  Progress,
  Skeleton,
  Spinner,
} from 'tempest-react-native-sdk/ui';

<Alert variant="success" title="Salvo" description="Alterações aplicadas." onClose={hide} />
<Progress value={uploaded} max={total} label="Enviando arquivo" showLabel />
<ErrorState onRetry={refetch} />`,
    tags: ['alert', 'banner', 'error', 'progress', 'spinner', 'skeleton', 'loading', 'feedback'],
  },
  {
    slug: 'layout-display',
    name: 'Layout & Display',
    category: 'UI Primitives',
    description:
      'Tag removível, AvatarGroup com chip +N, Spacer, Center, AspectRatio e Image com fallback sobre expo-image.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { AspectRatio, AvatarGroup, Image, Tag } from 'tempest-react-native-sdk/ui';

<Tag variant="primary" onRemove={removeFilter}>São Paulo</Tag>
<AvatarGroup label="Participantes" max={3} items={people} onOverflowClick={openAll} />
<AspectRatio ratio={16 / 9}>
  <Image src={cover} fallback={placeholder} alt="Capa" style={{ width: '100%', height: '100%' }} />
</AspectRatio>`,
    tags: ['tag', 'chip', 'avatar-group', 'spacer', 'center', 'aspect-ratio', 'image', 'layout'],
  },
  {
    slug: 'choice-controls',
    name: 'Choice Controls',
    category: 'UI Primitives',
    description:
      'Checkbox com estado indeterminado, Radio/RadioGroup, Switch, Toggle e ToggleGroup (single/multiple), controlados ou não.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import {
  Checkbox,
  RadioGroup,
  Radio,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
} from 'tempest-react-native-sdk/ui';

<Checkbox label="Aceito os termos" checked={accepted} onChange={setAccepted} />
<RadioGroup value={plan} onChange={setPlan}>
  <Radio value="pro" label="Pro" />
</RadioGroup>
<ToggleGroup type="multiple" value={formats} onValueChange={setFormats}>
  <ToggleGroupItem value="bold">B</ToggleGroupItem>
</ToggleGroup>`,
    tags: ['checkbox', 'radio', 'switch', 'toggle', 'toggle-group', 'choice', 'form'],
  },
  {
    slug: 'text-inputs',
    name: 'Text Inputs',
    category: 'UI Primitives',
    description:
      'Textarea multilinha, PasswordInput com alternância mostrar/ocultar e medidor de força, PinInput com N caixas, colagem e onComplete, e ErrorText anunciado como alerta.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { ErrorText, PasswordInput, PinInput, Textarea } from 'tempest-react-native-sdk/ui';

<Textarea label="Observações" rows={4} value={notes} onChangeText={setNotes} />
<PasswordInput label="Senha" showStrength autoComplete="new-password" />
<PinInput length={6} onComplete={(otp) => verify(otp)} />
<ErrorText>{error}</ErrorText>`,
    tags: ['textarea', 'password', 'pin', 'otp', 'error', 'form', 'field'],
  },
  {
    slug: 'bottom-sheet',
    name: 'BottomSheet',
    category: 'Overlays & Media',
    description:
      'Bottom sheet animado com gesto de arraste, suporte a conteúdo rolável, cabeçalho e rodapé fixo.',
    importPath: 'tempest-react-native-sdk/animated',
    snippet: `import { BottomSheet } from 'tempest-react-native-sdk/animated';

<BottomSheet visible={open} title="Opções" scrollable onClose={close} footer={footer}>
  {children}
</BottomSheet>`,
    tags: ['modal', 'sheet', 'bottom-sheet', 'overlay', 'dialog'],
  },
  {
    slug: 'camera',
    name: 'Hybrid Camera',
    category: 'Overlays & Media',
    description:
      'Arquitetura híbrida: hook useCamera() com CameraAdapter desacoplado e CameraPreview com lifecycle seguro e leitura de QR.',
    importPath: 'tempest-react-native-sdk/camera',
    snippet: `import { CameraPreview } from 'tempest-react-native-sdk/camera';
import { useCamera } from 'tempest-react-native-sdk/hooks';

const camera = useCamera();
<CameraPreview active={isOpen} enableBarcodeScanner onBarcodeScanned={handleScan} />`,
    tags: ['camera', 'media', 'qr', 'barcode', 'photo', 'picker'],
  },
  {
    slug: 'masks',
    name: 'Input Masks',
    category: 'Utils',
    description:
      'Formatadores determinísticos para documentos e telefones brasileiros com extração limpa de dígitos.',
    importPath: 'tempest-react-native-sdk/utils',
    snippet: `import { formatCPF, formatPhoneBR, onlyDigits } from 'tempest-react-native-sdk/utils';

const cpf = formatCPF('12345678901');       // "123.456.789-01"
const phone = formatPhoneBR('11987654321'); // "(11) 98765-4321"`,
    tags: ['masks', 'cpf', 'phone', 'format', 'utils'],
  },
  {
    slug: 'icons',
    name: 'Icons',
    category: 'Foundations',
    description:
      'Ícones por slug do lucide (mesma API do tempest-react-sdk) desenhados com Solar, registro de ícones extras e ponte para Material Symbols.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Icon, IconPicker } from 'tempest-react-native-sdk/ui';

<Icon name="search" size={18} />
<Icon name={fromMaterialSymbol(category.icon_code)} />
<IconPicker label="Ícone" value={slug} onChange={setSlug} />`,
    tags: ['icon', 'icons', 'lucide', 'solar', 'material', 'picker'],
  },
  {
    slug: 'pix-checkout',
    name: 'Pix Checkout',
    category: 'Overlays & Media',
    description:
      'Tela de Pix com valor, QR, copia-e-cola via expo-clipboard, contagem regressiva e o estado que o backend informa; usePixCharge acompanha a cobrança.',
    importPath: 'tempest-react-native-sdk/payments',
    snippet: `import { PixCheckout } from 'tempest-react-native-sdk/payments';
import { usePixCharge } from 'tempest-react-native-sdk/hooks';

const { charge } = usePixCharge(created, {
  refresh: (signal) => readCharge(created.provider_charge_id, signal),
});
<PixCheckout charge={charge} />`,
    tags: ['pix', 'payments', 'checkout', 'qr', 'mercado-pago', 'clipboard'],
  },
  {
    slug: 'audio',
    name: 'Audio',
    category: 'Overlays & Media',
    description:
      'Permissão de microfone, gravação com relógio e nível (expo-audio) e reprodução com createAudioPlayer/useAudio.',
    importPath: 'tempest-react-native-sdk/audio',
    snippet: `import { useAudio, useAudioRecorder, useMicrophone } from 'tempest-react-native-sdk/audio';

const mic = useMicrophone();
const rec = useAudioRecorder(mic.stream, { maxDurationMs: 120_000 });
const audio = useAudio();
<Button disabled={!rec.ready} onPress={rec.start} label="Gravar" />`,
    tags: ['audio', 'microphone', 'recorder', 'player', 'media'],
  },
  {
    slug: 'forms',
    name: 'Forms',
    category: 'Utils',
    description:
      'useForm, FormField, Form layout e inputs com máscara (documentos, dinheiro) com validação por regras ou zodResolver.',
    importPath: 'tempest-react-native-sdk/forms',
    snippet: `import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { Button, Input } from 'tempest-react-native-sdk/ui';

const form = useForm({ defaultValues: { name: '' } });

<FormProvider {...form}>
  <FormField name="name" label="Nome" rules={{ required: 'Obrigatório' }}>
    <Input />
  </FormField>
  <Button label="Enviar" onPress={form.handleSubmit(save)} />
</FormProvider>`,
    tags: ['forms', 'useForm', 'validation', 'zod', 'money'],
  },
  {
    slug: 'hooks',
    name: 'Hooks',
    category: 'Utils',
    description:
      'Hooks portados do tempest-react-sdk com a mesma API: estado, tempo, coleções, dispositivo, mídia e acessibilidade.',
    importPath: 'tempest-react-native-sdk/hooks',
    snippet: `import { useCounter, useSortable, useTypewriter } from 'tempest-react-native-sdk/hooks';

const { displayedText, skip } = useTypewriter('Olá!', 40);
const [count, { increment }] = useCounter(0, { max: 5 });`,
    tags: ['hooks', 'typewriter', 'counter', 'breakpoint', 'sortable', 'state'],
  },
  {
    slug: 'chat',
    name: 'Chat',
    category: 'UI Primitives',
    description:
      'Conversa agrupada por autor e por dia, com ticks de entrega, reações, menu de ações por long press, indicador de digitação e composer.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Chat } from 'tempest-react-native-sdk/ui';

<Chat
  messages={messages}
  currentUserId={me.id}
  typing={typingNames}
  onSend={(text) => send(text)}
  onRetry={(message) => resend(message.id)}
/>`,
    tags: ['chat', 'messages', 'thread', 'composer', 'reactions'],
  },
  {
    slug: 'ai-chat',
    name: 'AI Chat',
    category: 'UI Primitives',
    description:
      'Conversa com um modelo: raciocínio recolhível, stream token a token via async iterator, parar, gerar de novo, editar e avaliar.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { AIChat } from 'tempest-react-native-sdk/ui';

const chat = useAIChatStream({
  stream: async function* ({ prompt, signal }) {
    for await (const delta of model.stream(prompt, { signal })) yield delta;
  },
});

<AIChat messages={chat.messages} onSend={chat.onSend} onStop={chat.onStop} />`,
    tags: ['ai', 'llm', 'stream', 'chat', 'assistant'],
  },
  {
    slug: 'auth-flow',
    name: 'Auth Page & Forms',
    category: 'UI Primitives',
    description:
      'AuthPage (split ou card) com LoginForm, SignUpForm e ForgotPasswordForm: validação, erros do servidor por campo e links do Expo Router.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { AuthPage, LoginForm } from 'tempest-react-native-sdk/ui';

<AuthPage brand={<Logo />} back="/" title="Bem-vindo!">
  <LoginForm onSubmit={signIn} links={{ forgotPassword: '/recuperar', signUp: '/cadastro' }} />
</AuthPage>`,
    tags: ['auth', 'login', 'sign-up', 'form', 'password'],
  },
  {
    slug: 'error-boundary',
    name: 'Error Boundary',
    category: 'Utils',
    description:
      'ErrorBoundary com fallback render-prop e resetKeys, e useErrorHandler para levar erros assíncronos ao boundary.',
    importPath: 'tempest-react-native-sdk/error-boundary',
    snippet: `import { ErrorBoundary, useErrorHandler } from 'tempest-react-native-sdk/error-boundary';

<ErrorBoundary
  resetKeys={[pathname]}
  fallback={({ error, reset }) => <ErrorState description={error.message} onRetry={reset} />}>
  <App />
</ErrorBoundary>`,
    tags: ['error', 'boundary', 'fallback', 'crash'],
  },
  {
    slug: 'media-capture',
    name: 'Media & Barcode',
    category: 'Overlays & Media',
    description:
      'AudioPlayer e AudioRecorder sobre expo-audio, VideoPlayer sobre expo-video e BarcodeScanner sobre o CameraPreview, com a mesma API do SDK web.',
    importPath: 'tempest-react-native-sdk/media',
    snippet: `import { AudioPlayer, AudioRecorder, VideoPlayer } from 'tempest-react-native-sdk/media';

<AudioRecorder maxDurationMs={60_000} onRecorded={({ uri }) => upload(uri)} />
<AudioPlayer src={recording.uri} durationMs={recording.durationMs} />
<VideoPlayer src="https://cdn.example/intro.mp4" poster={thumb} />
<BarcodeScanner formats={['ean_13']} onScan={({ rawValue }) => addToCart(rawValue)} />`,
    tags: ['audio', 'video', 'recorder', 'player', 'barcode', 'qr', 'scanner', 'media'],
  },
  {
    slug: 'files-share',
    name: 'Files, Signature & Share',
    category: 'Overlays & Media',
    description:
      'FileUpload com expo-document-picker, ImageCropper com expo-image-manipulator, SignaturePad vetorial em SVG e ShareButton/ShareActions com WhatsApp, share sheet e copiar link.',
    importPath: 'tempest-react-native-sdk/media',
    snippet: `import { FileUpload, ImageCropper, ShareActions } from 'tempest-react-native-sdk/media';
import { SignaturePad } from 'tempest-react-native-sdk/ui';

<FileUpload value={files} onChange={setFiles} accept="image/*,application/pdf" multiple />
<ImageCropper ref={cropper} src={photo.uri} shape="circle" maxSize={512} />
<SignaturePad ref={pad} onEmptyChange={setEmpty} />
<ShareActions url={link} title="Carona" text="Sexta, 07:05" />`,
    tags: ['upload', 'file', 'cropper', 'image', 'signature', 'share', 'whatsapp', 'clipboard'],
  },
  {
    slug: 'charts',
    name: 'Charts & Data Viz',
    category: 'UI Primitives',
    description:
      'BarChart, LineChart, AreaChart, PieChart e RadarChart em react-native-svg, com tooltip por toque, legenda e escalas sequentialScale/divergingScale, mais BarList e Sparkline.',
    importPath: 'tempest-react-native-sdk/charts',
    snippet: `import { BarChart, PieChart, RadarChart, sequentialScale } from 'tempest-react-native-sdk/charts';

<BarChart data={sales} index="month" categories={['receita', 'custo']} stack />
<PieChart data={plans} index="label" category="value" donut />
<BarList items={plans} showPercentage max={3} otherLabel="Outros" />
<Sparkline data={last7Days} variant="area" />`,
    tags: ['chart', 'graph', 'bar', 'line', 'area', 'pie', 'donut', 'sparkline', 'barlist', 'svg'],
  },
  {
    slug: 'content-display',
    name: 'QR, Code & Markdown',
    category: 'UI Primitives',
    description:
      'QRCode com encoder próprio, CopyButton via expo-clipboard, CodeBlock com realce de sintaxe e Markdown seguro sem HTML.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { CodeBlock, CopyButton, Markdown, QRCode } from 'tempest-react-native-sdk/ui';

<QRCode value={inviteUrl} level="H" />
<CopyButton value={token} locale="pt-BR" />
<CodeBlock code={snippet} language="ts" showLineNumbers />
<Markdown source={comment.body} />`,
    tags: ['qr', 'qrcode', 'copy', 'clipboard', 'code', 'syntax', 'markdown'],
  },
  {
    slug: 'planning',
    name: 'Kanban & Scheduler',
    category: 'UI Primitives',
    description:
      'Quadro Kanban com arrastar por gesto e ações acessíveis de mover, e agenda em grade de horários com eventos sobrepostos.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { applyKanbanMove, Kanban, Scheduler } from 'tempest-react-native-sdk/ui';

<Kanban columns={columns} onMove={(move) => setColumns((c) => applyKanbanMove(c, move))} />
<Scheduler events={events} days={3} onSlotClick={createAt} />`,
    tags: ['kanban', 'board', 'drag', 'scheduler', 'agenda', 'calendar', 'events'],
  },
  {
    slug: 'data-lists',
    name: 'Data Lists',
    category: 'UI Primitives',
    description:
      'DataList, VirtualList sobre FlatList, Masonry por altura medida, DescriptionList e Timeline de eventos.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { DataList, Timeline, VirtualList } from 'tempest-react-native-sdk/ui';

<DataList items={orders} keyExtractor={(o) => o.id} renderItem={(o) => o.label} empty="Sem pedidos" />
<VirtualList items={logs} itemHeight={44} height={400} label="Eventos" renderItem={(log) => log.text} />
<Timeline items={[{ id: '1', title: 'Pedido criado', meta: '10:24' }]} />`,
    tags: ['data-list', 'virtual-list', 'flatlist', 'masonry', 'description-list', 'timeline', 'list'],
  },
  {
    slug: 'tree-transfer',
    name: 'Tree & Transfer',
    category: 'UI Primitives',
    description:
      'TreeView acessível com foco por teclado e ações de expandir, e Transfer para escolher um subconjunto de um catálogo.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Transfer, TreeView } from 'tempest-react-native-sdk/ui';

<TreeView nodes={nodes} defaultExpandedIds={['vendas']} onSelect={(node) => open(node.id)} />
<Transfer items={allRoles} value={roles} onChange={setRoles} />`,
    tags: ['tree', 'tree-view', 'hierarchy', 'transfer', 'dual-list', 'permissions'],
  },
  {
    slug: 'filters',
    name: 'Filters',
    category: 'UI Primitives',
    description:
      'FilterBar com chips e editor de filtro, applyFilters em memória e FilterPanel com grade que segue a largura.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { applyFilters, FilterBar, FilterPanel } from 'tempest-react-native-sdk/ui';

<FilterBar fields={FIELDS} value={filters} onChange={setFilters} />
const visible = applyFilters(orders, filters);
<FilterPanel onApply={apply} onClear={clear}>{fields}</FilterPanel>`,
    tags: ['filter', 'filter-bar', 'filter-panel', 'search', 'query'],
  },
  {
    slug: 'navigation-steps',
    name: 'Navigation & Steps',
    category: 'UI Primitives',
    description:
      'Stepper, Wizard com validação assíncrona por passo, Pagination com tamanhos de página e Carousel com swipe.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Carousel, Pagination, Stepper, Wizard } from 'tempest-react-native-sdk/ui';

<Stepper steps={[{ label: 'Conta' }, { label: 'Revisão' }]} current={0} />
<Wizard steps={steps} onComplete={submit} />
<Pagination page={page} totalPages={12} onPageChange={setPage} />
<Carousel loop>{slides}</Carousel>`,
    tags: ['stepper', 'wizard', 'pagination', 'carousel', 'steps', 'navigation'],
  },
  {
    slug: 'date-pickers',
    name: 'Date & Time Pickers',
    category: 'UI Primitives',
    description:
      'Calendar, DateRangePicker, DatePicker (date, datetime-local, time, month) e TimePicker em JS puro, com nomes via Intl.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { Calendar, DatePicker, DateRangePicker, TimePicker } from 'tempest-react-native-sdk/ui';

<Calendar value={day} onChange={setDay} weekStartsOn={1} />
<DateRangePicker value={range} onChange={setRange} />
<DatePicker label="Data" value={date} onChange={setDate} min="2026-01-01" />
<TimePicker value={time} onChange={setTime} minuteStep={15} />`,
    tags: ['calendar', 'date', 'time', 'picker', 'range', 'datepicker', 'timepicker'],
  },
  {
    slug: 'navigation-shell',
    name: 'Navigation Shell',
    category: 'UI Primitives',
    description:
      'AppShell responsivo com AppBar, Sidebar com seções, BottomNavigation, Page, Tabs de conteúdo roláveis e NavigationRail, sem acoplar ao Expo Router.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { AppBar, AppShell, BottomNavigation, Page, Sidebar, Tabs } from 'tempest-react-native-sdk/ui';

<AppShell
  navbar={<AppBar title="Painel" showBack onBack={router.back} />}
  sidebar={<Sidebar items={items} value={tab} onChange={setTab} />}
  bottomNav={<BottomNavigation items={items} value={tab} onChange={setTab} />}>
  <Page title="Pedidos">
    <Tabs items={[{ id: 'a', label: 'Resumo', content: <Summary /> }]} />
  </Page>
</AppShell>`,
    tags: ['app-shell', 'app-bar', 'page', 'sidebar', 'bottom-navigation', 'navigation-rail', 'tabs', 'safe-area', 'navigation'],
  },
  {
    slug: 'layout-helpers',
    name: 'Layout & Logic Helpers',
    category: 'Utils',
    description:
      'Container, Stack e Grid com valores responsivos, Show/Hide por breakpoint, For, ConditionalWrapper e Reveal com Reanimated.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { For, Grid, Show } from 'tempest-react-native-sdk/ui';

<Grid columns={{ mobile: 2, desktop: 4 }} gap={2}>
  <For each={cards}>{(card, index) => <Reveal delay={index * 80}><Card {...card} /></Reveal>}</For>
</Grid>
<Show above="md"><Sidebar items={items} /></Show>`,
    tags: ['container', 'stack', 'grid', 'responsive', 'show', 'hide', 'for', 'conditional-wrapper', 'reveal'],
  },
  {
    slug: 'overlay-popovers',
    name: 'Popovers & Menus',
    category: 'Overlays & Media',
    description:
      'Popover, Tooltip (long-press no nativo, hover/foco na web), DropdownMenu com itens checkbox, ContextMenu em JS (long-press / clique direito) e FloatingActionButton.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { ContextMenu, DropdownMenu, Popover, Tooltip } from 'tempest-react-native-sdk/ui';

<Popover trigger={<Button label="Filtros" />}>Conteúdo</Popover>
<Tooltip content="Copiar link"><Button label="Copiar" /></Tooltip>
<DropdownMenu trigger={<Button label="Ações" />} items={[{ type: 'item', id: 'edit', label: 'Editar', onSelect: edit }]} />
<ContextMenu items={[{ label: 'Apagar', danger: true, onSelect: remove }]}><Bubble /></ContextMenu>`,
    tags: ['popover', 'tooltip', 'dropdown', 'menu', 'context-menu', 'fab', 'overlay'],
  },
  {
    slug: 'overlay-status',
    name: 'Lightbox, Tour & Status',
    category: 'Overlays & Media',
    description:
      'Lightbox com swipe e miniaturas, Tour com TourTarget, RefreshIndicator sobre RefreshControl, OfflineIndicator via expo-network e SyncStatusBadge.',
    importPath: 'tempest-react-native-sdk/offline',
    snippet: `import { OfflineIndicator } from 'tempest-react-native-sdk/offline';
import { Lightbox, SyncStatusBadge, Tour, TourTarget } from 'tempest-react-native-sdk/ui';

<Lightbox open={open} items={photos} onClose={hide} />
<TourTarget name="novo"><Button label="Novo" /></TourTarget>
<Tour open={tour} steps={[{ target: 'novo', body: 'Comece aqui.' }]} onClose={endTour} />
<SyncStatusBadge tone="pending" pending={3} />
<OfflineIndicator position="top" />`,
    tags: ['lightbox', 'tour', 'refresh', 'offline', 'sync', 'network', 'gallery'],
  },
  {
    slug: 'overlay-dialogs',
    name: 'Modal, ConfirmDialog & Drawer',
    category: 'Overlays & Media',
    description:
      'Diálogos sobre o Modal nativo: fecham pelo fundo, Escape na web e voltar do Android; ModalsProvider abre e confirma de forma imperativa.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { ConfirmDialog, Drawer, Modal, useModals } from 'tempest-react-native-sdk/ui';

<Modal open={open} onClose={close} title="Editar">{children}</Modal>
<ConfirmDialog open={ask} title="Excluir?" variant="danger" loading={busy} onConfirm={del} onCancel={close} />
<Drawer open={filters} onClose={close} title="Filtros" mobilePlacement="bottom" showHandle />

const modals = useModals();
modals.confirm({ message: 'Arquivar?', onConfirm: archive });`,
    tags: ['modal', 'dialog', 'confirm', 'drawer', 'modals-provider', 'overlay'],
  },
  {
    slug: 'toast-notifications',
    name: 'Toast & NotificationCenter',
    category: 'Overlays & Media',
    description:
      'Toasts imperativos com useToast (sucesso, erro, aviso, info) e caixa de notificações com useNotificationInbox.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { NotificationCenter, ToastProvider, useToast } from 'tempest-react-native-sdk/ui';

const toast = useToast();
toast.success('Salvo!');

const inbox = useNotificationInbox();
<NotificationCenter items={inbox.items} onMarkRead={inbox.markRead} onDismiss={inbox.remove} />`,
    tags: ['toast', 'snackbar', 'notification', 'inbox', 'feedback'],
  },
  {
    slug: 'form-selects',
    name: 'Selects & Search',
    category: 'UI Primitives',
    description:
      'Select, Combobox, MultiSelect, ChipInput e SearchBar em JS puro: bottom sheet no Android/iOS, lista ancorada com teclado no web.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import {
  Combobox,
  MultiSelect,
  Select,
  toOptions,
  withAllOption,
} from 'tempest-react-native-sdk/ui';

<Select label="Status" options={withAllOption(toOptions(STATUS))} value={status} onChange={setStatus} />
<Combobox label="Cidade" options={cities} value={city} onChange={setCity} />
<MultiSelect label="Cidades" options={cities} value={selected} onChange={setSelected} maxItems={3} />
<ChipInput label="Tags" value={tags} onChange={setTags} />
<SearchBar value={query} onChange={setQuery} fullWidth />`,
    tags: ['select', 'combobox', 'multiselect', 'chip-input', 'search', 'picker', 'form'],
  },
  {
    slug: 'sliders',
    name: 'Sliders & Stepper',
    category: 'UI Primitives',
    description:
      'Slider e RangeSlider com toque, arraste, teclado (setas, PageUp/PageDown, Home/End) e ações de acessibilidade, mais StepperInput −/+ com limites.',
    importPath: 'tempest-react-native-sdk/ui',
    snippet: `import { RangeSlider, Slider, StepperInput } from 'tempest-react-native-sdk/ui';

<Slider label="Volume" value={volume} onChange={setVolume} step={5} />
<RangeSlider label="Preço" value={price} onChange={setPrice} max={1000} step={50} />
<StepperInput value={qty} onChange={setQty} min={1} max={10} />`,
    tags: ['slider', 'range', 'range-slider', 'stepper', 'number', 'form'],
  },
  {
    slug: 'android-platform',
    name: 'Android (Material)',
    category: 'Overlays & Media',
    description:
      'Entrada tempest-react-native-sdk/android: paleta Material You, DatePicker e chips em Jetpack Compose, Snackbar, ToastAndroid, FAB Material e botão voltar. Só renderiza no Android.',
    importPath: 'tempest-react-native-sdk/android',
    snippet: `import {
  MaterialDatePicker,
  MaterialSnackbarProvider,
  useAndroidBackHandler,
  useMaterialYouThemeOverrides,
} from 'tempest-react-native-sdk/android';

const overrides = useMaterialYouThemeOverrides();
<TempestProvider themeOverrides={overrides}>
  <MaterialSnackbarProvider>
    <MaterialDatePicker label="Data" value={date} onChange={setDate} />
  </MaterialSnackbarProvider>
</TempestProvider>`,
    tags: ['android', 'material', 'material-you', 'compose', 'snackbar', 'toast', 'fab', 'back-handler', 'date-picker', 'chips'],
  },
  {
    slug: 'ios-native',
    name: 'iOS Native (SwiftUI)',
    category: 'UI Primitives',
    description:
      'Entrada só-iOS @/sdk/ios: DatePicker, Select, Switch, ContextMenu e NativeSheet (sheet com detents) em SwiftUI (@expo/ui), GlassSurface com Liquid Glass, SFSymbol e presets de haptics. Fora do iOS lançam erro em dev e renderizam null em produção.',
    importPath: 'tempest-react-native-sdk/ios',
    snippet: `import { Platform, Text } from 'react-native';
import { DatePicker, GlassSurface, NativeSheet, triggerHaptic } from 'tempest-react-native-sdk/ios';

{Platform.OS === 'ios' ? (
  <>
    <GlassSurface tint="accentTint">
      <DatePicker label="Data" value={date} onChange={setDate} />
    </GlassSurface>
    <NativeSheet visible={open} onClose={() => setOpen(false)} detents={[{ fraction: 0.3 }, 'large']}>
      <Text>Conteúdo</Text>
    </NativeSheet>
  </>
) : null}
triggerHaptic('success');`,
    tags: ['ios', 'swiftui', 'liquid-glass', 'sf-symbols', 'haptics', 'datepicker', 'select', 'context-menu', 'sheet', 'detents', 'platform'],
  },
  {
    slug: 'screens-pages',
    name: 'Ready-made pages',
    category: 'Foundations',
    description:
      'Telas prontas de tela inteira em /screens: NotFoundPage (+not-found), ErrorPage (com/sem detalhes e variante HTTP 503), PermissionPage (câmera), ForceUpdatePage, MaintenancePage e ProfilePage.',
    importPath: 'tempest-react-native-sdk/screens',
    snippet: `import { ErrorPage, ForceUpdatePage, MaintenancePage, NotFoundPage, PermissionPage, ProfilePage } from 'tempest-react-native-sdk/screens';

<NotFoundPage showPath homeHref="/" />
<ErrorPage error={err} showDetails reset={retry} />
<PermissionPage permission="camera"><CameraView /></PermissionPage>
<ForceUpdatePage minimumVersion="2.0.0" dismissible onDismiss={close} />
<MaintenancePage until={new Date()} onRetry={retry} />
<ProfilePage user={{ name: 'Maria Silva', email: 'maria@exemplo.com' }} onSignOut={signOut} />`,
    tags: ['screens', 'pages', 'not-found', 'error', 'permission', 'force-update', 'maintenance', 'profile'],
  },
  {
    slug: 'permission-prompt',
    name: 'Permission prompt',
    category: 'Foundations',
    description:
      'Pré-pedido estilizado antes do diálogo do sistema: "Agora não" não chama o sistema, concedida resolve sem modal e bloqueada leva aos ajustes. A demo usa um driver simulado.',
    importPath: 'tempest-react-native-sdk/screens',
    snippet: `import { PermissionPrompt, usePermissionPrompt } from 'tempest-react-native-sdk/screens';

const { ask } = usePermissionPrompt();
const status = await ask('camera', { title: 'Escanear o QR', cooldownDays: 7 });

<PermissionPrompt permission="location" presentation="dialog" open={open} onClose={close} onResult={onResult} />`,
    tags: ['permission', 'prompt', 'soft-ask', 'camera', 'location', 'notifications', 'modal', 'sheet'],
  },
  {
    slug: 'runtime-check',
    name: 'Runtime Check',
    category: 'Utils',
    description:
      'Verifica no motor do aparelho se instanceof OrtRuntimeUnavailableError funciona direto e embrulhado em ModelLoadError, com botão separado para testar o carregamento real do ONNX.',
    importPath: 'tempest-react-native-sdk/vision',
    snippet: `import { OrtRuntimeUnavailableError, OrtSession } from 'tempest-react-native-sdk/vision';

try {
  await OrtSession.create(modelBytes);
} catch (error) {
  if (error instanceof OrtRuntimeUnavailableError) {
    // ONNX runtime ausente neste build
  }
}`,
    tags: ['onnx', 'ort', 'hermes', 'runtime', 'instanceof', 'error', 'vision'],
  },
  {
    slug: 'live-route-map',
    name: 'Live Route Map',
    category: 'Utils',
    description:
      'LiveRouteMap e LiveRouteMapLegend em react-native-svg com arraste, modo seguir, marcadores com painel e snap em grafo viário.',
    importPath: 'tempest-react-native-sdk/geo',
    snippet: `import { LiveRouteMap, LiveRouteMapLegend } from 'tempest-react-native-sdk/geo';

<LiveRouteMap route={route} trail={trail} vehicle={{ position, heading }} markers={markers} follow />
<LiveRouteMapLegend />`,
    tags: ['geo', 'map', 'live', 'route', 'vehicle', 'gps', 'legend'],
  },
  {
    slug: 'log-overlay',
    name: 'Log Overlay',
    category: 'Utils',
    description:
      'Logs em tempo real no app com createLogBuffer, createBufferSink, useLogEntries, LogViewer e botão flutuante LogOverlay (filtro por nível, busca, limpeza, cópia e contexto JSON expansível).',
    importPath: 'tempest-react-native-sdk/logger',
    snippet: `import { LogOverlay, createBufferSink, createLogBuffer, createLogger } from 'tempest-react-native-sdk/logger';

const buffer = createLogBuffer({ maxEntries: 500 });
const log = createLogger({ level: 'debug', sinks: [createBufferSink(buffer)] });
log.info('Tela aberta', { route: 'home' });

<LogOverlay buffer={buffer} enabled={__DEV__} />`,
    tags: ['logger', 'logs', 'realtime', 'overlay', 'viewer', 'debug', 'websocket'],
  },
] as const;

export function findShowcaseItem(slug?: string): ShowcaseItem | undefined {
  if (!slug) {
    return undefined;
  }
  return SHOWCASE_REGISTRY.find((item) => item.slug === slug);
}

export function filterShowcaseItems(query: string): ShowcaseItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...SHOWCASE_REGISTRY];
  }

  return SHOWCASE_REGISTRY.filter((item) => {
    const haystack = [
      item.name,
      item.slug,
      item.category,
      item.description,
      ...item.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function groupShowcaseByCategory(
  items: readonly ShowcaseItem[]
): { category: ShowcaseCategory; items: ShowcaseItem[] }[] {
  return SHOWCASE_CATEGORIES.map((category) => ({
    category,
    items: items.filter((item) => item.category === category),
  })).filter((group) => group.items.length > 0);
}

export type { ShowcaseCategory, ShowcaseItem, ShowcaseSlug };
