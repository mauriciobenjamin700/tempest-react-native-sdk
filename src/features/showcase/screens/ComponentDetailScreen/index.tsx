import { type Href, useRouter } from 'expo-router';
import { View } from 'react-native';

import { ScreenLayout } from '@/layouts';
import { Button, EmptyState } from '@/shared/components/ui';
import { useStyles, useThemeMode } from '@/shared/hooks';

import { DemoRenderer } from '../../components/DemoRenderer';
import { findShowcaseItem, SHOWCASE_REGISTRY } from '../../data/registry';
import { createStyles } from './styles.module';

export type ComponentDetailScreenProps = {
  slug?: string;
};

export function ComponentDetailScreen({ slug }: ComponentDetailScreenProps) {
  const router = useRouter();
  const styles = useStyles(createStyles);
  const { mode, toggleMode } = useThemeMode();

  const item = slug ? findShowcaseItem(slug) : SHOWCASE_REGISTRY[0];

  return (
    <ScreenLayout edges={['left', 'right', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.navRow}>
          <Button
            size="sm"
            variant="ghost"
            label="‹ Catálogo"
            onPress={() => router.push('/(tabs)/components' as Href)}
          />
          <Button
            size="sm"
            variant="secondary"
            label={mode === 'dark' ? 'Tema Claro' : 'Tema Escuro'}
            onPress={toggleMode}
          />
        </View>

        {item ? (
          <DemoRenderer slug={item.slug} />
        ) : (
          <EmptyState
            title="Componente não encontrado"
            description={`O slug "${slug ?? ''}" não existe no catálogo do Tempest SDK.`}
            actionLabel="Voltar ao catálogo"
            onAction={() => router.push('/(tabs)/components' as Href)}
          />
        )}
      </View>
    </ScreenLayout>
  );
}
