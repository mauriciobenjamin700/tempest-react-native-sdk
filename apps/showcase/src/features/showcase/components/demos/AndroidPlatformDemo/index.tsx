import { Platform, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { AndroidShowcase } from './AndroidShowcase';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('android-platform')!;

/**
 * Demo of `tempest-react-native-sdk/android`. The API throws on other
 * platforms in development, so elsewhere it explains why nothing is shown.
 */
export function AndroidPlatformDemo() {
  const styles = useStyles(createStyles);

  return (
    <PlaygroundFrame item={ITEM}>
      {Platform.OS === 'android' ? (
        <AndroidShowcase />
      ) : (
        <View style={styles.notice} testID="android-platform-notice">
          <ThemedText type="smallBold">Disponível só no Android</ThemedText>
          <ThemedText type="caption">
            {`Estes componentes usam Jetpack Compose (@expo/ui), Material You, ToastAndroid e BackHandler. Em ${Platform.OS} eles lançam um erro em desenvolvimento e não renderizam nada em produção. Abra o showcase num dispositivo ou emulador Android.`}
          </ThemedText>
        </View>
      )}
    </PlaygroundFrame>
  );
}
