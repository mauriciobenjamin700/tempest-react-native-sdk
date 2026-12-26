import type { ComponentType } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';

import type { ShowcaseSlug } from '../../types';
import { AIChatDemo } from '../demos/AIChatDemo';
import { AndroidPlatformDemo } from '../demos/AndroidPlatformDemo';
import { AudioDemo } from '../demos/AudioDemo';
import { AuthFlowDemo } from '../demos/AuthFlowDemo';
import { BottomSheetDemo } from '../demos/BottomSheetDemo';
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
import { LogOverlayDemo } from '../demos/LogOverlayDemo';
import { MasksDemo } from '../demos/MasksDemo';
import { MediaCaptureDemo } from '../demos/MediaCaptureDemo';
import { NavigationShellDemo } from '../demos/NavigationShellDemo';
import { NavigationStepsDemo } from '../demos/NavigationStepsDemo';
import { OverlayDialogsDemo } from '../demos/OverlayDialogsDemo';
import { OverlayPopoversDemo } from '../demos/OverlayPopoversDemo';
import { OverlayStatusDemo } from '../demos/OverlayStatusDemo';
import { PixCheckoutDemo } from '../demos/PixCheckoutDemo';
import { PlanningDemo } from '../demos/PlanningDemo';
import { PermissionPromptDemo } from '../demos/PermissionPromptDemo';
import { RuntimeCheckDemo } from '../demos/RuntimeCheckDemo';
import { ScreensPagesDemo } from '../demos/ScreensPagesDemo';
import { SlidersDemo } from '../demos/SlidersDemo';
import { TextInputsDemo } from '../demos/TextInputsDemo';
import { ToastNotificationsDemo } from '../demos/ToastNotificationsDemo';
import { TreeTransferDemo } from '../demos/TreeTransferDemo';
import { createStyles } from './styles.module';

export type DemoRendererProps = {
  slug: ShowcaseSlug;
};

const DEMO_COMPONENTS: Record<ShowcaseSlug, ComponentType> = {
  foundations: FoundationsDemo,
  'button-badge': ButtonBadgeDemo,
  'form-controls': FormControlsDemo,
  'cards-lists': CardsListsDemo,
  display: DisplayDemo,
  'data-display': DataDisplayDemo,
  'text-inputs': TextInputsDemo,
  'bottom-sheet': BottomSheetDemo,
  camera: CameraDemo,
  masks: MasksDemo,
  'feedback-display': FeedbackDisplayDemo,
  'choice-controls': ChoiceControlsDemo,
  'layout-display': LayoutDisplayDemo,
  icons: IconsDemo,
  'pix-checkout': PixCheckoutDemo,
  audio: AudioDemo,
  forms: FormsDemo,
  hooks: HooksDemo,
  chat: ChatDemo,
  'ai-chat': AIChatDemo,
  'auth-flow': AuthFlowDemo,
  'error-boundary': ErrorBoundaryDemo,
  'media-capture': MediaCaptureDemo,
  'files-share': FilesShareDemo,
  charts: ChartsDemo,
  'content-display': ContentDemo,
  planning: PlanningDemo,
  'data-lists': DataListsDemo,
  'tree-transfer': TreeTransferDemo,
  filters: FiltersDemo,
  'navigation-steps': NavigationStepsDemo,
  'date-pickers': DatePickersDemo,
  'navigation-shell': NavigationShellDemo,
  'layout-helpers': LayoutHelpersDemo,
  'overlay-popovers': OverlayPopoversDemo,
  'overlay-status': OverlayStatusDemo,
  'overlay-dialogs': OverlayDialogsDemo,
  'toast-notifications': ToastNotificationsDemo,
  'form-selects': FormSelectsDemo,
  sliders: SlidersDemo,
  'android-platform': AndroidPlatformDemo,
  'ios-native': IOSNativeDemo,
  'screens-pages': ScreensPagesDemo,
  'permission-prompt': PermissionPromptDemo,
  'runtime-check': RuntimeCheckDemo,
  'live-route-map': LiveRouteMapDemo,
  'log-overlay': LogOverlayDemo,
};

/** Renders the interactive playground component registered for a showcase slug. */
export function DemoRenderer({ slug }: DemoRendererProps) {
  const styles = useStyles(createStyles);
  const Demo = DEMO_COMPONENTS[slug];
  return (
    <View style={styles.wrapper}>
      <Demo />
    </View>
  );
}
