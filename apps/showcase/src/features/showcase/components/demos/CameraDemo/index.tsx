import { type Href, useRouter } from 'expo-router';
import { Image, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { useCamera } from 'tempest-react-native-sdk/hooks';
import { Badge, type BadgeVariant, Button, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const STATUS_TONE: Record<string, BadgeVariant> = {
  granted: 'success',
  denied: 'warning',
  blocked: 'danger',
  undetermined: 'neutral',
};

const ITEM = findShowcaseItem('camera')!;

export function CameraDemo() {
  const router = useRouter();
  const camera = useCamera();
  const styles = useStyles(createStyles);

  const controls = (
    <View style={styles.actionsRow}>
      <Button
        size="sm"
        variant="secondary"
        label="Solicitar permissão"
        onPress={() => void camera.requestPermission()}
      />
      <Button
        size="sm"
        variant="secondary"
        label="Configurações"
        onPress={() => void camera.openSettings()}
      />
      <Button
        size="sm"
        variant="primary"
        label="Abrir câmera"
        onPress={() => router.push('/camera' as Href)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.statusRow}>
          <Badge
            label={`Permissão: ${camera.status}`}
            variant={STATUS_TONE[camera.status] ?? 'neutral'}
          />
          <Badge
            label={camera.isAvailable ? 'Adapter disponível' : 'Adapter indisponível'}
            variant={camera.isAvailable ? 'primary' : 'neutral'}
          />
        </View>

        <View style={styles.actionsRow}>
          <Button
            size="sm"
            label={camera.isCapturing ? 'Capturando...' : 'Capturar foto'}
            disabled={camera.isCapturing}
            onPress={() => void camera.capturePhoto()}
          />
          <Button
            size="sm"
            variant="secondary"
            label="Abrir galeria"
            disabled={camera.isCapturing}
            onPress={() => void camera.pickFromLibrary()}
          />
        </View>

        {camera.error ? (
          <ThemedText type="caption" style={styles.errorText}>
            {camera.error}
          </ThemedText>
        ) : null}

        {camera.lastCapture ? (
          <View style={styles.captureCard} testID="camera-capture-preview">
            <Image
              source={{ uri: camera.lastCapture.uri }}
              style={styles.captureThumb}
              resizeMode="cover"
            />
            <View style={styles.captureMeta}>
              <ThemedText type="smallBold">Última captura</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {camera.lastCapture.uri}
              </ThemedText>
            </View>
            <Button
              size="sm"
              variant="ghost"
              label="Limpar"
              onPress={camera.clearCapture}
            />
          </View>
        ) : null}
      </View>
    </PlaygroundFrame>
  );
}
