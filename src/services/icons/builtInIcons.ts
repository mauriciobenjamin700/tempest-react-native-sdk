/* eslint-disable @typescript-eslint/no-require-imports */
import { MATERIAL_BRIDGE_ICONS, type MaterialBridgeIconName } from './builtInIconsMaterial';
import type { IconComponent } from './types';

/**
 * Lucide slugs that render out of the box, each drawn with the closest
 * Solar (`@solar-icons/react-native`, linear style) glyph.
 *
 * `tempest-react-sdk` addresses all ~2000 lucide icons by slug; there is no
 * lucide build in this package, so the native port maps the slugs apps use
 * most to the Solar set it already ships. Any other slug renders after the app
 * registers a component for it (`registerIcons` or `<IconProvider registry>`).
 *
 * The set also holds every slug `fromMaterialSymbol` can return
 * ({@link MaterialBridgeIconName}), so the Material Symbols bridge never
 * yields a slug that draws nothing.
 */
export type BuiltInIconName = CoreBuiltInIconName | MaterialBridgeIconName;

type CoreBuiltInIconName =
  | 'arrow-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'arrow-up'
  | 'arrow-up-down'
  | 'battery-full'
  | 'bell'
  | 'bluetooth'
  | 'bookmark'
  | 'briefcase'
  | 'building'
  | 'calendar'
  | 'camera'
  | 'car'
  | 'chart-column'
  | 'chart-pie'
  | 'check'
  | 'check-check'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'circle-check'
  | 'circle-dashed'
  | 'circle-exclamation-point'
  | 'circle-minus'
  | 'circle-plus'
  | 'circle-question-mark'
  | 'circle-user'
  | 'circle-x'
  | 'clock'
  | 'cloud'
  | 'coffee'
  | 'copy'
  | 'credit-card'
  | 'database'
  | 'download'
  | 'eighth-notes'
  | 'ellipsis'
  | 'ellipsis-vertical'
  | 'external-link'
  | 'eye'
  | 'eye-off'
  | 'face-slightly-smiling'
  | 'file'
  | 'file-text'
  | 'fingerprint-pattern'
  | 'flag'
  | 'folder'
  | 'funnel'
  | 'gift'
  | 'globe'
  | 'grid-2x2'
  | 'headphones'
  | 'heart'
  | 'house'
  | 'image'
  | 'inbox'
  | 'info'
  | 'key'
  | 'layers'
  | 'layout-grid'
  | 'link'
  | 'list'
  | 'list-checks'
  | 'loader'
  | 'lock'
  | 'lock-open'
  | 'log-in'
  | 'log-out'
  | 'mail'
  | 'map-pin'
  | 'menu'
  | 'message-circle'
  | 'mic'
  | 'minus'
  | 'moon'
  | 'notebook'
  | 'palette'
  | 'paperclip'
  | 'pause'
  | 'pen'
  | 'pencil'
  | 'phone'
  | 'pin'
  | 'play'
  | 'plus'
  | 'printer'
  | 'qr-code'
  | 'refresh-cw'
  | 'rotate-ccw'
  | 'rotate-ccw-clock'
  | 'router'
  | 'scan-line'
  | 'search'
  | 'send'
  | 'server'
  | 'settings'
  | 'share'
  | 'shield-check'
  | 'shopping-bag'
  | 'shopping-cart'
  | 'sliders-horizontal'
  | 'square'
  | 'square-x'
  | 'star'
  | 'sun'
  | 'tag'
  | 'thumbs-down'
  | 'thumbs-up'
  | 'trash'
  | 'trending-up'
  | 'triangle-exclamation-point'
  | 'truck'
  | 'upload'
  | 'user'
  | 'user-plus'
  | 'users'
  | 'video'
  | 'volume-2'
  | 'wallet'
  | 'wifi'
  | 'wrench'
  | 'x'
  | 'zap';

const CORE_BUILT_IN_ICONS: Readonly<Record<CoreBuiltInIconName, () => IconComponent>> = {
  'arrow-down': () =>
    (require('@solar-icons/react-native/linear/arrow-down') as { ArrowDownIcon: IconComponent })
      .ArrowDownIcon,
  'arrow-left': () =>
    (require('@solar-icons/react-native/linear/arrow-left') as { ArrowLeftIcon: IconComponent })
      .ArrowLeftIcon,
  'arrow-right': () =>
    (require('@solar-icons/react-native/linear/arrow-right') as { ArrowRightIcon: IconComponent })
      .ArrowRightIcon,
  'arrow-up': () =>
    (require('@solar-icons/react-native/linear/arrow-up') as { ArrowUpIcon: IconComponent })
      .ArrowUpIcon,
  'arrow-up-down': () =>
    (require('@solar-icons/react-native/linear/sort') as { SortIcon: IconComponent }).SortIcon,
  'battery-full': () =>
    (require('@solar-icons/react-native/linear/battery-full') as { BatteryFullIcon: IconComponent })
      .BatteryFullIcon,
  bell: () =>
    (require('@solar-icons/react-native/linear/bell') as { BellIcon: IconComponent }).BellIcon,
  bluetooth: () =>
    (require('@solar-icons/react-native/linear/bluetooth') as { BluetoothIcon: IconComponent })
      .BluetoothIcon,
  bookmark: () =>
    (require('@solar-icons/react-native/linear/bookmark') as { BookmarkIcon: IconComponent })
      .BookmarkIcon,
  briefcase: () =>
    (require('@solar-icons/react-native/linear/case') as { CaseIcon: IconComponent }).CaseIcon,
  building: () =>
    (require('@solar-icons/react-native/linear/buildings') as { BuildingsIcon: IconComponent })
      .BuildingsIcon,
  calendar: () =>
    (require('@solar-icons/react-native/linear/calendar') as { CalendarIcon: IconComponent })
      .CalendarIcon,
  camera: () =>
    (require('@solar-icons/react-native/linear/camera') as { CameraIcon: IconComponent })
      .CameraIcon,
  car: () =>
    (require('@solar-icons/react-native/linear/bus') as { BusIcon: IconComponent }).BusIcon,
  'chart-column': () =>
    (require('@solar-icons/react-native/linear/chart') as { ChartIcon: IconComponent }).ChartIcon,
  'chart-pie': () =>
    (require('@solar-icons/react-native/linear/chart-2') as { Chart2Icon: IconComponent })
      .Chart2Icon,
  check: () =>
    (require('@solar-icons/react-native/linear/check') as { CheckIcon: IconComponent }).CheckIcon,
  'check-check': () =>
    (require('@solar-icons/react-native/linear/check-read') as { CheckReadIcon: IconComponent })
      .CheckReadIcon,
  'chevron-down': () =>
    (
      require('@solar-icons/react-native/linear/alt-arrow-down') as {
        AltArrowDownIcon: IconComponent;
      }
    ).AltArrowDownIcon,
  'chevron-left': () =>
    (
      require('@solar-icons/react-native/linear/alt-arrow-left') as {
        AltArrowLeftIcon: IconComponent;
      }
    ).AltArrowLeftIcon,
  'chevron-right': () =>
    (
      require('@solar-icons/react-native/linear/alt-arrow-right') as {
        AltArrowRightIcon: IconComponent;
      }
    ).AltArrowRightIcon,
  'chevron-up': () =>
    (require('@solar-icons/react-native/linear/alt-arrow-up') as { AltArrowUpIcon: IconComponent })
      .AltArrowUpIcon,
  'circle-exclamation-point': () =>
    (
      require('@solar-icons/react-native/linear/danger-circle') as {
        DangerCircleIcon: IconComponent;
      }
    ).DangerCircleIcon,
  'circle-check': () =>
    (require('@solar-icons/react-native/linear/check-circle') as { CheckCircleIcon: IconComponent })
      .CheckCircleIcon,
  'circle-dashed': () =>
    (
      require('@solar-icons/react-native/linear/circle-dashed') as {
        CircleDashedIcon: IconComponent;
      }
    ).CircleDashedIcon,
  'circle-minus': () =>
    (require('@solar-icons/react-native/linear/minus-circle') as { MinusCircleIcon: IconComponent })
      .MinusCircleIcon,
  'circle-plus': () =>
    (require('@solar-icons/react-native/linear/add-circle') as { AddCircleIcon: IconComponent })
      .AddCircleIcon,
  'circle-question-mark': () =>
    (
      require('@solar-icons/react-native/linear/question-circle') as {
        QuestionCircleIcon: IconComponent;
      }
    ).QuestionCircleIcon,
  'circle-user': () =>
    (require('@solar-icons/react-native/linear/user-circle') as { UserCircleIcon: IconComponent })
      .UserCircleIcon,
  'circle-x': () =>
    (require('@solar-icons/react-native/linear/close-circle') as { CloseCircleIcon: IconComponent })
      .CloseCircleIcon,
  clock: () =>
    (require('@solar-icons/react-native/linear/clock-circle') as { ClockCircleIcon: IconComponent })
      .ClockCircleIcon,
  cloud: () =>
    (require('@solar-icons/react-native/linear/cloud') as { CloudIcon: IconComponent }).CloudIcon,
  coffee: () =>
    (require('@solar-icons/react-native/linear/cup-hot') as { CupHotIcon: IconComponent })
      .CupHotIcon,
  copy: () =>
    (require('@solar-icons/react-native/linear/copy') as { CopyIcon: IconComponent }).CopyIcon,
  'credit-card': () =>
    (require('@solar-icons/react-native/linear/card') as { CardIcon: IconComponent }).CardIcon,
  database: () =>
    (require('@solar-icons/react-native/linear/database') as { DatabaseIcon: IconComponent })
      .DatabaseIcon,
  download: () =>
    (require('@solar-icons/react-native/linear/download') as { DownloadIcon: IconComponent })
      .DownloadIcon,
  ellipsis: () =>
    (require('@solar-icons/react-native/linear/menu-dots') as { MenuDotsIcon: IconComponent })
      .MenuDotsIcon,
  'ellipsis-vertical': () =>
    (
      require('@solar-icons/react-native/linear/menu-dots-vertical') as {
        MenuDotsVerticalIcon: IconComponent;
      }
    ).MenuDotsVerticalIcon,
  'external-link': () =>
    (
      require('@solar-icons/react-native/linear/square-arrow-right-up') as {
        SquareArrowRightUpIcon: IconComponent;
      }
    ).SquareArrowRightUpIcon,
  eye: () =>
    (require('@solar-icons/react-native/linear/eye') as { EyeIcon: IconComponent }).EyeIcon,
  'eye-off': () =>
    (require('@solar-icons/react-native/linear/eye-closed') as { EyeClosedIcon: IconComponent })
      .EyeClosedIcon,
  file: () =>
    (require('@solar-icons/react-native/linear/file') as { FileIcon: IconComponent }).FileIcon,
  'file-text': () =>
    (require('@solar-icons/react-native/linear/document') as { DocumentIcon: IconComponent })
      .DocumentIcon,
  'fingerprint-pattern': () =>
    (require('@solar-icons/react-native/linear/fingerprint') as { FingerprintIcon: IconComponent })
      .FingerprintIcon,
  flag: () =>
    (require('@solar-icons/react-native/linear/flag') as { FlagIcon: IconComponent }).FlagIcon,
  folder: () =>
    (require('@solar-icons/react-native/linear/folder') as { FolderIcon: IconComponent })
      .FolderIcon,
  funnel: () =>
    (require('@solar-icons/react-native/linear/filter') as { FilterIcon: IconComponent })
      .FilterIcon,
  gift: () =>
    (require('@solar-icons/react-native/linear/gift') as { GiftIcon: IconComponent }).GiftIcon,
  globe: () =>
    (require('@solar-icons/react-native/linear/global') as { GlobalIcon: IconComponent })
      .GlobalIcon,
  'grid-2x2': () =>
    (require('@solar-icons/react-native/linear/grid-2x2') as { Grid2x2Icon: IconComponent })
      .Grid2x2Icon,
  headphones: () =>
    (
      require('@solar-icons/react-native/linear/headphones-round') as {
        HeadphonesRoundIcon: IconComponent;
      }
    ).HeadphonesRoundIcon,
  heart: () =>
    (require('@solar-icons/react-native/linear/heart') as { HeartIcon: IconComponent }).HeartIcon,
  'rotate-ccw-clock': () =>
    (require('@solar-icons/react-native/linear/history') as { HistoryIcon: IconComponent })
      .HistoryIcon,
  house: () =>
    (require('@solar-icons/react-native/linear/home-2') as { Home2Icon: IconComponent }).Home2Icon,
  image: () =>
    (require('@solar-icons/react-native/linear/gallery') as { GalleryIcon: IconComponent })
      .GalleryIcon,
  inbox: () =>
    (require('@solar-icons/react-native/linear/inbox') as { InboxIcon: IconComponent }).InboxIcon,
  info: () =>
    (require('@solar-icons/react-native/linear/info-circle') as { InfoCircleIcon: IconComponent })
      .InfoCircleIcon,
  key: () =>
    (require('@solar-icons/react-native/linear/key') as { KeyIcon: IconComponent }).KeyIcon,
  layers: () =>
    (require('@solar-icons/react-native/linear/layers') as { LayersIcon: IconComponent })
      .LayersIcon,
  'layout-grid': () =>
    (require('@solar-icons/react-native/linear/widget') as { WidgetIcon: IconComponent })
      .WidgetIcon,
  link: () =>
    (require('@solar-icons/react-native/linear/link') as { LinkIcon: IconComponent }).LinkIcon,
  list: () =>
    (require('@solar-icons/react-native/linear/list') as { ListIcon: IconComponent }).ListIcon,
  'list-checks': () =>
    (require('@solar-icons/react-native/linear/checklist') as { ChecklistIcon: IconComponent })
      .ChecklistIcon,
  loader: () =>
    (require('@solar-icons/react-native/linear/loader') as { LoaderIcon: IconComponent })
      .LoaderIcon,
  lock: () =>
    (require('@solar-icons/react-native/linear/lock') as { LockIcon: IconComponent }).LockIcon,
  'lock-open': () =>
    (
      require('@solar-icons/react-native/linear/lock-unlocked') as {
        LockUnlockedIcon: IconComponent;
      }
    ).LockUnlockedIcon,
  'log-in': () =>
    (require('@solar-icons/react-native/linear/login') as { LoginIcon: IconComponent }).LoginIcon,
  'log-out': () =>
    (require('@solar-icons/react-native/linear/logout') as { LogoutIcon: IconComponent })
      .LogoutIcon,
  mail: () =>
    (require('@solar-icons/react-native/linear/letter') as { LetterIcon: IconComponent })
      .LetterIcon,
  'map-pin': () =>
    (require('@solar-icons/react-native/linear/map-point') as { MapPointIcon: IconComponent })
      .MapPointIcon,
  menu: () =>
    (
      require('@solar-icons/react-native/linear/hamburger-menu') as {
        HamburgerMenuIcon: IconComponent;
      }
    ).HamburgerMenuIcon,
  'message-circle': () =>
    (
      require('@solar-icons/react-native/linear/chat-round-dots') as {
        ChatRoundDotsIcon: IconComponent;
      }
    ).ChatRoundDotsIcon,
  mic: () =>
    (require('@solar-icons/react-native/linear/microphone') as { MicrophoneIcon: IconComponent })
      .MicrophoneIcon,
  minus: () =>
    (require('@solar-icons/react-native/linear/minus') as { MinusIcon: IconComponent }).MinusIcon,
  moon: () =>
    (require('@solar-icons/react-native/linear/moon') as { MoonIcon: IconComponent }).MoonIcon,
  'eighth-notes': () =>
    (require('@solar-icons/react-native/linear/music-note') as { MusicNoteIcon: IconComponent })
      .MusicNoteIcon,
  notebook: () =>
    (require('@solar-icons/react-native/linear/notebook') as { NotebookIcon: IconComponent })
      .NotebookIcon,
  palette: () =>
    (require('@solar-icons/react-native/linear/palette-2') as { Palette2Icon: IconComponent })
      .Palette2Icon,
  paperclip: () =>
    (require('@solar-icons/react-native/linear/paperclip') as { PaperclipIcon: IconComponent })
      .PaperclipIcon,
  pause: () =>
    (require('@solar-icons/react-native/linear/pause') as { PauseIcon: IconComponent }).PauseIcon,
  pen: () =>
    (require('@solar-icons/react-native/linear/pen-2') as { Pen2Icon: IconComponent }).Pen2Icon,
  pencil: () =>
    (require('@solar-icons/react-native/linear/pen') as { PenIcon: IconComponent }).PenIcon,
  phone: () =>
    (require('@solar-icons/react-native/linear/phone') as { PhoneIcon: IconComponent }).PhoneIcon,
  pin: () =>
    (require('@solar-icons/react-native/linear/pin') as { PinIcon: IconComponent }).PinIcon,
  play: () =>
    (require('@solar-icons/react-native/linear/play') as { PlayIcon: IconComponent }).PlayIcon,
  plus: () =>
    (require('@solar-icons/react-native/linear/add') as { AddIcon: IconComponent }).AddIcon,
  printer: () =>
    (require('@solar-icons/react-native/linear/printer') as { PrinterIcon: IconComponent })
      .PrinterIcon,
  'qr-code': () =>
    (require('@solar-icons/react-native/linear/qr-code') as { QrCodeIcon: IconComponent })
      .QrCodeIcon,
  'refresh-cw': () =>
    (require('@solar-icons/react-native/linear/refresh') as { RefreshIcon: IconComponent })
      .RefreshIcon,
  'rotate-ccw': () =>
    (require('@solar-icons/react-native/linear/restart') as { RestartIcon: IconComponent })
      .RestartIcon,
  router: () =>
    (require('@solar-icons/react-native/linear/wi-fi-router') as { WiFiRouterIcon: IconComponent })
      .WiFiRouterIcon,
  'scan-line': () =>
    (require('@solar-icons/react-native/linear/scanner') as { ScannerIcon: IconComponent })
      .ScannerIcon,
  search: () =>
    (require('@solar-icons/react-native/linear/magnifier') as { MagnifierIcon: IconComponent })
      .MagnifierIcon,
  send: () =>
    (require('@solar-icons/react-native/linear/send-square') as { SendSquareIcon: IconComponent })
      .SendSquareIcon,
  server: () =>
    (require('@solar-icons/react-native/linear/server') as { ServerIcon: IconComponent })
      .ServerIcon,
  settings: () =>
    (require('@solar-icons/react-native/linear/settings') as { SettingsIcon: IconComponent })
      .SettingsIcon,
  share: () =>
    (require('@solar-icons/react-native/linear/share') as { ShareIcon: IconComponent }).ShareIcon,
  'shield-check': () =>
    (require('@solar-icons/react-native/linear/shield-check') as { ShieldCheckIcon: IconComponent })
      .ShieldCheckIcon,
  'shopping-bag': () =>
    (require('@solar-icons/react-native/linear/bag-4') as { Bag4Icon: IconComponent }).Bag4Icon,
  'shopping-cart': () =>
    (require('@solar-icons/react-native/linear/cart-large-2') as { CartLarge2Icon: IconComponent })
      .CartLarge2Icon,
  'sliders-horizontal': () =>
    (require('@solar-icons/react-native/linear/tuning-2') as { Tuning2Icon: IconComponent })
      .Tuning2Icon,
  'face-slightly-smiling': () =>
    (require('@solar-icons/react-native/linear/smile-circle') as { SmileCircleIcon: IconComponent })
      .SmileCircleIcon,
  square: () =>
    (require('@solar-icons/react-native/linear/stop') as { StopIcon: IconComponent }).StopIcon,
  'square-x': () =>
    (require('@solar-icons/react-native/linear/close-square') as { CloseSquareIcon: IconComponent })
      .CloseSquareIcon,
  star: () =>
    (require('@solar-icons/react-native/linear/star') as { StarIcon: IconComponent }).StarIcon,
  sun: () =>
    (require('@solar-icons/react-native/linear/sun') as { SunIcon: IconComponent }).SunIcon,
  tag: () =>
    (require('@solar-icons/react-native/linear/tag') as { TagIcon: IconComponent }).TagIcon,
  'thumbs-down': () =>
    (require('@solar-icons/react-native/linear/dislike') as { DislikeIcon: IconComponent })
      .DislikeIcon,
  'thumbs-up': () =>
    (require('@solar-icons/react-native/linear/like') as { LikeIcon: IconComponent }).LikeIcon,
  trash: () =>
    (
      require('@solar-icons/react-native/linear/trash-bin-minimalistic') as {
        TrashBinMinimalisticIcon: IconComponent;
      }
    ).TrashBinMinimalisticIcon,
  'trending-up': () =>
    (require('@solar-icons/react-native/linear/graph-up') as { GraphUpIcon: IconComponent })
      .GraphUpIcon,
  'triangle-exclamation-point': () =>
    (
      require('@solar-icons/react-native/linear/danger-triangle') as {
        DangerTriangleIcon: IconComponent;
      }
    ).DangerTriangleIcon,
  truck: () =>
    (require('@solar-icons/react-native/linear/delivery') as { DeliveryIcon: IconComponent })
      .DeliveryIcon,
  upload: () =>
    (require('@solar-icons/react-native/linear/upload') as { UploadIcon: IconComponent })
      .UploadIcon,
  user: () =>
    (require('@solar-icons/react-native/linear/user') as { UserIcon: IconComponent }).UserIcon,
  'user-plus': () =>
    (require('@solar-icons/react-native/linear/user-plus') as { UserPlusIcon: IconComponent })
      .UserPlusIcon,
  users: () =>
    (
      require('@solar-icons/react-native/linear/users-group-rounded') as {
        UsersGroupRoundedIcon: IconComponent;
      }
    ).UsersGroupRoundedIcon,
  video: () =>
    (require('@solar-icons/react-native/linear/video-frame') as { VideoFrameIcon: IconComponent })
      .VideoFrameIcon,
  'volume-2': () =>
    (require('@solar-icons/react-native/linear/volume-loud') as { VolumeLoudIcon: IconComponent })
      .VolumeLoudIcon,
  wallet: () =>
    (require('@solar-icons/react-native/linear/wallet') as { WalletIcon: IconComponent })
      .WalletIcon,
  wifi: () =>
    (
      require('@solar-icons/react-native/linear/wi-fi-router-minimalistic') as {
        WiFiRouterMinimalisticIcon: IconComponent;
      }
    ).WiFiRouterMinimalisticIcon,
  wrench: () =>
    (
      require('@solar-icons/react-native/linear/settings-minimalistic') as {
        SettingsMinimalisticIcon: IconComponent;
      }
    ).SettingsMinimalisticIcon,
  x: () =>
    (require('@solar-icons/react-native/linear/close') as { CloseIcon: IconComponent }).CloseIcon,
  zap: () =>
    (require('@solar-icons/react-native/linear/bolt') as { BoltIcon: IconComponent }).BoltIcon,
};

/**
 * The built-in slug → component loaders. Metro bundles these glyphs (static
 * `require` paths), but each module is only evaluated the first time its slug
 * renders, so startup does not pay for the whole table.
 */
export const BUILT_IN_ICONS: Readonly<Record<BuiltInIconName, () => IconComponent>> = {
  ...CORE_BUILT_IN_ICONS,
  ...MATERIAL_BRIDGE_ICONS,
};
