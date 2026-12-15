import { View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import type { ShowcaseSlug } from '../../types';
import { AndroidPlatformDemo } from '../demos/AndroidPlatformDemo';
import { ButtonBadgeDemo } from '../demos/ButtonBadgeDemo';
import { CameraDemo } from '../demos/CameraDemo';
import { CardsListsDemo } from '../demos/CardsListsDemo';
import { ChartsDemo } from '../demos/ChartsDemo';
import { DataDisplayDemo } from '../demos/DataDisplayDemo';
import { DatePickersDemo } from '../demos/DatePickersDemo';
import { ChoiceControlsDemo } from '../demos/ChoiceControlsDemo';
import { ContentDemo } from '../demos/ContentDemo';
import { DisplayDemo } from '../demos/DisplayDemo';
import { FeedbackDisplayDemo } from '../demos/FeedbackDisplayDemo';
import { FormControlsDemo } from '../demos/FormControlsDemo';
import { FormSelectsDemo } from '../demos/FormSelectsDemo';
import { FoundationsDemo } from '../demos/FoundationsDemo';
import { IOSNativeDemo } from '../demos/IOSNativeDemo';
import { LayoutDisplayDemo } from '../demos/LayoutDisplayDemo';
import { FilesShareDemo } from '../demos/FilesShareDemo';
import { MasksDemo } from '../demos/MasksDemo';
import { MediaCaptureDemo } from '../demos/MediaCaptureDemo';
import { LayoutHelpersDemo } from '../demos/LayoutHelpersDemo';
import { ModalSheetDemo } from '../demos/ModalSheetDemo';
import { PlanningDemo } from '../demos/PlanningDemo';
import { NavigationStepsDemo } from '../demos/NavigationStepsDemo';
import { NavigationShellDemo } from '../demos/NavigationShellDemo';
import { OverlayPopoversDemo } from '../demos/OverlayPopoversDemo';
import { OverlayStatusDemo } from '../demos/OverlayStatusDemo';
import { OverlayDialogsDemo } from '../demos/OverlayDialogsDemo';
import { SlidersDemo } from '../demos/SlidersDemo';
import { TextInputsDemo } from '../demos/TextInputsDemo';
import { DataListsDemo } from '../demos/DataListsDemo';
import { FiltersDemo } from '../demos/FiltersDemo';
import { TreeTransferDemo } from '../demos/TreeTransferDemo';
import { ToastNotificationsDemo } from '../demos/ToastNotificationsDemo';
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
    case 'media-capture':
      return <MediaCaptureDemo />;
    case 'files-share':
      return <FilesShareDemo />;
    case 'charts':
      return <ChartsDemo />;
    case 'content-display':
      return <ContentDemo />;
    case 'planning':
      return <PlanningDemo />;
    case 'data-lists':
      return <DataListsDemo />;
    case 'tree-transfer':
      return <TreeTransferDemo />;
    case 'filters':
      return <FiltersDemo />;
    case 'navigation-steps':
      return <NavigationStepsDemo />;
    case 'date-pickers':
      return <DatePickersDemo />;
    case 'navigation-shell':
      return <NavigationShellDemo />;
    case 'layout-helpers':
      return <LayoutHelpersDemo />;
    case 'overlay-popovers':
      return <OverlayPopoversDemo />;
    case 'overlay-status':
      return <OverlayStatusDemo />;
    case 'overlay-dialogs':
      return <OverlayDialogsDemo />;
    case 'toast-notifications':
      return <ToastNotificationsDemo />;
    case 'form-selects':
      return <FormSelectsDemo />;
    case 'sliders':
      return <SlidersDemo />;
    case 'android-platform':
      return <AndroidPlatformDemo />;
    case 'ios-native':
      return <IOSNativeDemo />;
  }
}
