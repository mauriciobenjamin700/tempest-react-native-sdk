import { View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import type { ShowcaseSlug } from '../../types';
import { AIChatDemo } from '../demos/AIChatDemo';
import { AuthFlowDemo } from '../demos/AuthFlowDemo';
import { ButtonBadgeDemo } from '../demos/ButtonBadgeDemo';
import { CameraDemo } from '../demos/CameraDemo';
import { CardsListsDemo } from '../demos/CardsListsDemo';
import { ChatDemo } from '../demos/ChatDemo';
import { DataDisplayDemo } from '../demos/DataDisplayDemo';
import { ChoiceControlsDemo } from '../demos/ChoiceControlsDemo';
import { DisplayDemo } from '../demos/DisplayDemo';
import { ErrorBoundaryDemo } from '../demos/ErrorBoundaryDemo';
import { FeedbackDisplayDemo } from '../demos/FeedbackDisplayDemo';
import { FormControlsDemo } from '../demos/FormControlsDemo';
import { FoundationsDemo } from '../demos/FoundationsDemo';
import { LayoutDisplayDemo } from '../demos/LayoutDisplayDemo';
import { MasksDemo } from '../demos/MasksDemo';
import { ModalSheetDemo } from '../demos/ModalSheetDemo';
import { TextInputsDemo } from '../demos/TextInputsDemo';
import { createStyles } from './styles.module';

export type DemoRendererProps = {
  slug: ShowcaseSlug;
};

export function DemoRenderer({ slug }: DemoRendererProps) {
  const styles = useStyles(createStyles);

  return <View style={styles.wrapper}>{renderDemoBySlug(slug)}</View>;
}

function renderDemoBySlug(slug: ShowcaseSlug) {
  switch (slug) {
    case 'foundations':
      return <FoundationsDemo />;
    case 'button-badge':
      return <ButtonBadgeDemo />;
    case 'form-controls':
      return <FormControlsDemo />;
    case 'cards-lists':
      return <CardsListsDemo />;
    case 'display':
      return <DisplayDemo />;
    case 'data-display':
      return <DataDisplayDemo />;
    case 'text-inputs':
      return <TextInputsDemo />;
    case 'modal-sheet':
      return <ModalSheetDemo />;
    case 'camera':
      return <CameraDemo />;
    case 'masks':
      return <MasksDemo />;
    case 'feedback-display':
      return <FeedbackDisplayDemo />;
    case 'choice-controls':
      return <ChoiceControlsDemo />;
    case 'layout-display':
      return <LayoutDisplayDemo />;
    case 'chat':
      return <ChatDemo />;
    case 'ai-chat':
      return <AIChatDemo />;
    case 'auth-flow':
      return <AuthFlowDemo />;
    case 'error-boundary':
      return <ErrorBoundaryDemo />;
  }
}
