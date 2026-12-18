import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  AppBar,
  type AppBarTone,
  AppShell,
  Button,
  NavigationRail,
  Page,
  SegmentedControl,
  Sidebar,
  type SidebarEntry,
  Tabs,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('navigation-shell')!;

const SECTIONS = [
  { key: 'home', label: 'Início', badge: 2 },
  { key: 'orders', label: 'Pedidos' },
  { key: 'reports', label: 'Relatórios' },
];

const SIDEBAR_ITEMS: SidebarEntry[] = [
  { key: 'home', label: 'Início' },
  { type: 'section', key: 'ops', label: 'Operação' },
  { key: 'orders', label: 'Pedidos', badge: 12 },
  { key: 'reports', label: 'Relatórios' },
  { type: 'separator', key: 'sep' },
  { key: 'settings', label: 'Ajustes', disabled: true },
];

const TAB_ITEMS = [
  { id: 'summary', label: 'Resumo', content: 'Visão geral do pedido.' },
  { id: 'items', label: 'Itens', content: '3 itens no carrinho.' },
  { id: 'delivery', label: 'Entrega', content: 'Chega amanhã.' },
  { id: 'payment', label: 'Pagamento', content: 'Pix aprovado.' },
  { id: 'history', label: 'Histórico', content: 'Sem ocorrências.' },
];

/** Showcase demo for AppShell, AppBar, Page, Tabs, NavigationRail and Sidebar. */
export function NavigationShellDemo() {
  const styles = useStyles(createStyles);
  const [section, setSection] = useState('home');
  const [tone, setTone] = useState<AppBarTone>('surface');
  const [variant, setVariant] = useState<'underline' | 'pill'>('underline');
  const [backPresses, setBackPresses] = useState(0);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Tom da AppBar
      </ThemedText>
      <SegmentedControl
        value={tone}
        onChange={setTone}
        options={[
          { value: 'surface', label: 'Surface' },
          { value: 'primary', label: 'Primary' },
          { value: 'inverse', label: 'Inverse' },
        ]}
      />
      <ThemedText type="caption" themeColor="textMuted">
        Variante das Tabs
      </ThemedText>
      <SegmentedControl
        value={variant}
        onChange={setVariant}
        options={[
          { value: 'underline', label: 'Underline' },
          { value: 'pill', label: 'Pill' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.frame}>
          <AppShell
            navbar={
              <AppBar
                title="Painel"
                showBack
                onBack={() => setBackPresses((count) => count + 1)}
                tone={tone}
                safeArea={false}
                actions={<Button label="Novo" size="sm" variant="ghost" />}
              />
            }
            sidebar={<Sidebar items={SIDEBAR_ITEMS} value={section} onChange={setSection} />}
            bottomNav={
              <SegmentedControl
                value={section}
                onChange={setSection}
                options={SECTIONS.map(({ key, label }) => ({ value: key, label }))}
              />
            }>
            <Page title="Pedidos" description={`Voltar pressionado: ${backPresses}`}>
              <Tabs items={TAB_ITEMS} variant={variant} />
            </Page>
          </AppShell>
        </View>

        <View style={styles.railRow}>
          <NavigationRail items={SECTIONS} value={section} onChange={setSection} />
          <View style={styles.railContent}>
            <ThemedText type="small" themeColor="textSecondary">
              Seção ativa: {section}
            </ThemedText>
          </View>
        </View>
      </View>
    </PlaygroundFrame>
  );
}
