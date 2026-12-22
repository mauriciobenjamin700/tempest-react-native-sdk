import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';

import type { ShowcaseSlug } from '../../types';
import { AIChatDemo } from '../demos/AIChatDemo';
import { AndroidPlatformDemo } from '../demos/AndroidPlatformDemo';
import { AudioDemo } from '../demos/AudioDemo';
import { AuthFlowDemo } from '../demos/AuthFlowDemo';
import { ButtonBadgeDemo } from '../demos/ButtonBadgeDemo';
import { CameraDemo } from '../demos/CameraDemo';
import { CardsListsDemo } from '../demos/CardsListsDemo';
import { ChartsDemo } from '../demos/ChartsDemo';
import { ChatDemo } from '../demos/ChatDemo';
import { ChoiceControlsDemo } from '../demos/ChoiceControlsDemo';
import { ContentDemo } from '../demos/ContentDemo';
import { DataDisplayDemo } from '../demos/DataDisplayDemo';
import { DataListsDemo } from '../demos/DataListsDemo';
import { DatePickersDemo } from '../demos/DatePickersDemo';
import { DisplayDemo } from '../demos/DisplayDemo';
import { ErrorBoundaryDemo } from '../demos/ErrorBoundaryDemo';
import { FeedbackDisplayDemo } from '../demos/FeedbackDisplayDemo';
import { FilesShareDemo } from '../demos/FilesShareDemo';
import { FiltersDemo } from '../demos/FiltersDemo';
import { FormControlsDemo } from '../demos/FormControlsDemo';
import { FormsDemo } from '../demos/FormsDemo';
import { FormSelectsDemo } from '../demos/FormSelectsDemo';
import { FoundationsDemo } from '../demos/FoundationsDemo';
import { HooksDemo } from '../demos/HooksDemo';
import { IconsDemo } from '../demos/IconsDemo';
import { IOSNativeDemo } from '../demos/IOSNativeDemo';
import { LayoutDisplayDemo } from '../demos/LayoutDisplayDemo';
import { LayoutHelpersDemo } from '../demos/LayoutHelpersDemo';
import { LiveRouteMapDemo } from '../demos/LiveRouteMapDemo';
import { MasksDemo } from '../demos/MasksDemo';
import { MediaCaptureDemo } from '../demos/MediaCaptureDemo';
import { BottomSheetDemo } from '../demos/BottomSheetDemo';
import { NavigationShellDemo } from '../demos/NavigationShellDemo';
import { NavigationStepsDemo } from '../demos/NavigationStepsDemo';
import { OverlayDialogsDemo } from '../demos/OverlayDialogsDemo';
import { OverlayPopoversDemo } from '../demos/OverlayPopoversDemo';
import { OverlayStatusDemo } from '../demos/OverlayStatusDemo';
import { PixCheckoutDemo } from '../demos/PixCheckoutDemo';
import { PlanningDemo } from '../demos/PlanningDemo';
import { ScreensPagesDemo } from '../demos/ScreensPagesDemo';
import { SlidersDemo } from '../demos/SlidersDemo';
import { TextInputsDemo } from '../demos/TextInputsDemo';
import { ToastNotificationsDemo } from '../demos/ToastNotificationsDemo';
import { TreeTransferDemo } from '../demos/TreeTransferDemo';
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
    case 'foundations': return <FoundationsDemo />;
    case 'button-badge': return <ButtonBadgeDemo />;
    case 'form-controls': return <FormControlsDemo />;
    case 'cards-lists': return <CardsListsDemo />;
    case 'display':
      return <DisplayDemo />;
    case 'data-display':
      return <DataDisplayDemo />;
    case 'text-inputs':
      return <TextInputsDemo />;
    case 'bottom-sheet':
      return <BottomSheetDemo />;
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
    case 'icons':
      return <IconsDemo />;
    case 'pix-checkout':
      return <PixCheckoutDemo />;
    case 'audio':
      return <AudioDemo />;
    case 'forms':
      return <FormsDemo />;
    case 'hooks':
      return <HooksDemo />;
    case 'chat':
      return <ChatDemo />;
    case 'ai-chat':
      return <AIChatDemo />;
    case 'auth-flow':
      return <AuthFlowDemo />;
    case 'error-boundary':
      return <ErrorBoundaryDemo />;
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
    case 'screens-pages':
      return <ScreensPagesDemo />;
    case 'live-route-map':
      return <LiveRouteMapDemo />;
  }
}
