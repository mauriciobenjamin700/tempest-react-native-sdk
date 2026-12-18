import { Platform } from 'react-native';

import { Alert } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { IOSStage } from './IOSStage';

const ITEM = findShowcaseItem('ios-native')!;

/**
 * Showcase of `@/sdk/ios`. The components only render on iOS (elsewhere
 * they throw in development by design), so other platforms get an
 * explanation instead of the stage.
 */
export function IOSNativeDemo() {
  return (
    <PlaygroundFrame item={ITEM}>
      {Platform.OS === 'ios' ? (
        <IOSStage />
      ) : (
        <Alert
          variant="info"
          title="Disponível apenas no iOS"
          description={`Você está em "${Platform.OS}". DatePicker, Select, Switch, ContextMenu e NativeSheet nativos (SwiftUI), GlassSurface (Liquid Glass), SFSymbol e triggerHaptic vêm de @/sdk/ios e só renderizam no iOS: em outra plataforma lançam erro em desenvolvimento e renderizam null em produção. Use os componentes da raiz (@/sdk) aqui.`}
        />
      )}
    </PlaygroundFrame>
  );
}
