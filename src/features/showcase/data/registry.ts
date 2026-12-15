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
      'Paleta semântica Light/Dark, escala de espaçamento, raios de borda e tipografia consumidos via useTheme e useStyles.',
    importPath: '@/styles',
    snippet: `import { useTheme, useStyles } from '@/shared/hooks';
import { createTheme } from '@/styles';

const theme = useTheme();
const custom = createTheme('light', { colors: { accent: '#4F6EF7' } });`,
    tags: ['palette', 'tokens', 'spacing', 'radius', 'typography', 'theme'],
  },
  {
    slug: 'button-badge',
    name: 'Button & Badge',
    category: 'UI Primitives',
    description:
      'Ações interativas com variantes primary, secondary e ghost, três tamanhos e badges semânticos para status.',
    importPath: '@/shared/components/ui',
    snippet: `import { Button, Badge } from '@/shared/components/ui';

<Button label="Continuar" variant="primary" size="md" onPress={handleSave} />
<Badge label="Ativo" tone="success" />`,
    tags: ['button', 'badge', 'actions', 'status', 'cta'],
  },
  {
    slug: 'form-controls',
    name: 'Form Controls',
    category: 'UI Primitives',
    description:
      'Campos de texto acessíveis com Label, estado obrigatório/erro/desabilitado e seletor segmentado.',
    importPath: '@/shared/components/ui',
    snippet: `import { Input, Label, SegmentedControl } from '@/shared/components/ui';

<Input label="E-mail" required error={error} value={email} onChangeText={setEmail} />
<SegmentedControl options={options} value={plan} onChange={setPlan} />`,
    tags: ['input', 'label', 'segmented', 'form', 'field'],
  },
  {
    slug: 'cards-lists',
    name: 'Cards & Lists',
    category: 'UI Primitives',
    description:
      'Superfícies agrupadas com Card, ListSection, ListRow, Divider e seções expansíveis com Collapsible.',
    importPath: '@/shared/components/ui',
    snippet: `import { Card, ListSection, ListRow, Divider, Collapsible } from '@/shared/components/ui';

<ListSection title="Conta">
  <ListRow title="Perfil" value="Ativo" showChevron onPress={openProfile} />
</ListSection>`,
    tags: ['card', 'list', 'row', 'divider', 'collapsible', 'accordion'],
  },
  {
    slug: 'display',
    name: 'Display & Feedback',
    category: 'UI Primitives',
    description:
      'Avatar com iniciais automáticas, EmptyState acionável, superfícies ThemedView, ThemedText e ExternalLink.',
    importPath: '@/shared/components/ui',
    snippet: `import { Avatar, EmptyState, ThemedText, ExternalLink } from '@/shared/components/ui';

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
    importPath: '@/shared/components/ui',
    snippet: `import { Accordion, Money, RatingStars, RelativeTime, Stat } from '@/shared/components/ui';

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
    importPath: '@/shared/components/ui',
    snippet: `import { Alert, Banner, ErrorState, Progress, Skeleton, Spinner } from '@/shared/components/ui';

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
    importPath: '@/shared/components/ui',
    snippet: `import { AspectRatio, AvatarGroup, Image, Tag } from '@/shared/components/ui';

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
    importPath: '@/shared/components/ui',
    snippet: `import { Checkbox, RadioGroup, Radio, Switch, ToggleGroup, ToggleGroupItem } from '@/shared/components/ui';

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
    importPath: '@/shared/components/ui',
    snippet: `import { ErrorText, PasswordInput, PinInput, Textarea } from '@/shared/components/ui';

<Textarea label="Observações" rows={4} value={notes} onChangeText={setNotes} />
<PasswordInput label="Senha" showStrength autoComplete="new-password" />
<PinInput length={6} onComplete={(otp) => verify(otp)} />
<ErrorText>{error}</ErrorText>`,
    tags: ['textarea', 'password', 'pin', 'otp', 'error', 'form', 'field'],
  },
  {
    slug: 'modal-sheet',
    name: 'ModalSheet',
    category: 'Overlays & Media',
    description:
      'Bottom sheet animado com gesto de arraste, suporte a conteúdo rolável, cabeçalho e rodapé fixo.',
    importPath: '@/shared/components/ModalSheet',
    snippet: `import { ModalSheet } from '@/shared/components/ModalSheet';

<ModalSheet visible={open} title="Opções" scrollable onClose={close} footer={footer}>
  {children}
</ModalSheet>`,
    tags: ['modal', 'sheet', 'bottom-sheet', 'overlay', 'dialog'],
  },
  {
    slug: 'camera',
    name: 'Hybrid Camera',
    category: 'Overlays & Media',
    description:
      'Arquitetura híbrida: hook useCamera() com CameraAdapter desacoplado e CameraPreview com lifecycle seguro e leitura de QR.',
    importPath: '@/shared/components/CameraPreview',
    snippet: `import { useCamera } from '@/shared/hooks';
import { CameraPreview } from '@/shared/components/CameraPreview';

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
    importPath: '@/shared/utils',
    snippet: `import { formatCpf, formatPhoneBR, onlyDigits } from '@/shared/utils';

const cpf = formatCpf('12345678901');       // "123.456.789-01"
const phone = formatPhoneBR('11987654321'); // "(11) 98765-4321"`,
    tags: ['masks', 'cpf', 'phone', 'format', 'utils'],
  },
  {
    slug: 'chat',
    name: 'Chat',
    category: 'UI Primitives',
    description:
      'Conversa agrupada por autor e por dia, com ticks de entrega, reações, menu de ações por long press, indicador de digitação e composer.',
    importPath: '@/shared/components/ui',
    snippet: `import { Chat } from '@/shared/components/ui';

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
    importPath: '@/shared/components/ui',
    snippet: `import { AIChat } from '@/shared/components/ui';
import { useAIChatStream } from '@/shared/hooks';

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
    importPath: '@/shared/components/ui',
    snippet: `import { AuthPage, LoginForm } from '@/shared/components/ui';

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
    importPath: '@/services/error-boundary',
    snippet: `import { ErrorBoundary, useErrorHandler } from '@/services/error-boundary';

<ErrorBoundary
  resetKeys={[pathname]}
  fallback={({ error, reset }) => <ErrorState description={error.message} onRetry={reset} />}>
  <App />
</ErrorBoundary>`,
    tags: ['error', 'boundary', 'fallback', 'crash'],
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
