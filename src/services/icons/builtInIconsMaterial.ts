/* eslint-disable @typescript-eslint/no-require-imports */
import type { IconComponent } from './types';

/**
 * The lucide slugs `materialToLucide` targets that the core built-in set does
 * not cover, so that every slug `fromMaterialSymbol` returns draws a glyph on
 * native without registration.
 *
 * Each slug is drawn with the closest Solar (linear) glyph. Some are
 * approximations because Solar has no exact counterpart: `hard-hat` →
 * `user-hand-up`, `construction` → `toolbox`, `baby` → `smile-circle`,
 * `shower-head` → `bath`, `warehouse` → `garage`, `trophy` → `cup-first`.
 * Register a component for the slug to replace any of them.
 */
export type MaterialBridgeIconName =
  | 'armchair'
  | 'arrow-down-up'
  | 'baby'
  | 'badge-check'
  | 'banknote'
  | 'bed-double'
  | 'bell-ring'
  | 'book-open'
  | 'brush'
  | 'bug'
  | 'building-complex'
  | 'cake'
  | 'calculator'
  | 'calendar-days'
  | 'calendar-range'
  | 'car-taxi-front'
  | 'chart-line'
  | 'circle'
  | 'circle-dollar-sign'
  | 'circle-dot'
  | 'circle-play'
  | 'clipboard-check'
  | 'clipboard-list'
  | 'code'
  | 'compass'
  | 'construction'
  | 'dollar-sign'
  | 'door-open'
  | 'droplet'
  | 'dumbbell'
  | 'file-plus'
  | 'flower'
  | 'flower-2'
  | 'fuel'
  | 'gavel'
  | 'graduation-cap'
  | 'hammer'
  | 'hard-hat'
  | 'headset'
  | 'id-card'
  | 'key-round'
  | 'landmark'
  | 'languages'
  | 'laptop'
  | 'layout-dashboard'
  | 'lightbulb'
  | 'map'
  | 'megaphone'
  | 'messages-square'
  | 'monitor'
  | 'newspaper'
  | 'package'
  | 'paint-roller'
  | 'paw-print'
  | 'pencil-line'
  | 'person-cycling'
  | 'piggy-bank'
  | 'plane'
  | 'plug-zap'
  | 'power'
  | 'receipt'
  | 'receipt-text'
  | 'refrigerator'
  | 'save'
  | 'scale'
  | 'scissors'
  | 'shapes'
  | 'share-2'
  | 'shield'
  | 'shield-user'
  | 'shirt'
  | 'shower-head'
  | 'smartphone'
  | 'snowflake'
  | 'soap-dispenser-droplet'
  | 'spray-can'
  | 'sprout'
  | 'square-check'
  | 'square-user'
  | 'stethoscope'
  | 'store'
  | 'syringe'
  | 'timer'
  | 'toggle-right'
  | 'trees'
  | 'trophy'
  | 'tv'
  | 'user-cog'
  | 'utensils'
  | 'warehouse'
  | 'washing-machine'
  | 'wine';

type MaterialBridgeLoaders = Readonly<Record<MaterialBridgeIconName, () => IconComponent>>;

/**
 * Loaders for {@link MaterialBridgeIconName}; merged into `BUILT_IN_ICONS`.
 * Like the core set, each module is evaluated only when its slug first renders.
 */
export const MATERIAL_BRIDGE_ICONS: MaterialBridgeLoaders = {
  armchair: () =>
    (
      require('@solar-icons/react-native/linear/armchair') as {
        ArmchairIcon: IconComponent;
      }
    ).ArmchairIcon,
  'arrow-down-up': () =>
    (
      require('@solar-icons/react-native/linear/sort-vertical') as {
        SortVerticalIcon: IconComponent;
      }
    ).SortVerticalIcon,
  baby: () =>
    (
      require('@solar-icons/react-native/linear/smile-circle') as {
        SmileCircleIcon: IconComponent;
      }
    ).SmileCircleIcon,
  'badge-check': () =>
    (
      require('@solar-icons/react-native/linear/verified-check') as {
        VerifiedCheckIcon: IconComponent;
      }
    ).VerifiedCheckIcon,
  banknote: () =>
    (
      require('@solar-icons/react-native/linear/banknote') as {
        BanknoteIcon: IconComponent;
      }
    ).BanknoteIcon,
  'bed-double': () =>
    (
      require('@solar-icons/react-native/linear/bed') as {
        BedIcon: IconComponent;
      }
    ).BedIcon,
  'bell-ring': () =>
    (
      require('@solar-icons/react-native/linear/bell-ring') as {
        BellRingIcon: IconComponent;
      }
    ).BellRingIcon,
  'book-open': () =>
    (
      require('@solar-icons/react-native/linear/book-2') as {
        Book2Icon: IconComponent;
      }
    ).Book2Icon,
  brush: () =>
    (
      require('@solar-icons/react-native/linear/paint-brush') as {
        PaintBrushIcon: IconComponent;
      }
    ).PaintBrushIcon,
  bug: () =>
    (
      require('@solar-icons/react-native/linear/bug') as {
        BugIcon: IconComponent;
      }
    ).BugIcon,
  'building-complex': () =>
    (
      require('@solar-icons/react-native/linear/buildings-2') as {
        Buildings2Icon: IconComponent;
      }
    ).Buildings2Icon,
  cake: () =>
    (
      require('@solar-icons/react-native/linear/cake') as {
        CakeIcon: IconComponent;
      }
    ).CakeIcon,
  calculator: () =>
    (
      require('@solar-icons/react-native/linear/calculator') as {
        CalculatorIcon: IconComponent;
      }
    ).CalculatorIcon,
  'calendar-days': () =>
    (
      require('@solar-icons/react-native/linear/calendar-date') as {
        CalendarDateIcon: IconComponent;
      }
    ).CalendarDateIcon,
  'calendar-range': () =>
    (
      require('@solar-icons/react-native/linear/calendar-range') as {
        CalendarRangeIcon: IconComponent;
      }
    ).CalendarRangeIcon,
  'car-taxi-front': () =>
    (
      require('@solar-icons/react-native/linear/car') as {
        CarIcon: IconComponent;
      }
    ).CarIcon,
  'chart-line': () =>
    (
      require('@solar-icons/react-native/linear/graph-up') as {
        GraphUpIcon: IconComponent;
      }
    ).GraphUpIcon,
  circle: () =>
    (
      require('@solar-icons/react-native/linear/circle') as {
        CircleIcon: IconComponent;
      }
    ).CircleIcon,
  'circle-dollar-sign': () =>
    (
      require('@solar-icons/react-native/linear/dollar') as {
        DollarIcon: IconComponent;
      }
    ).DollarIcon,
  'circle-dot': () =>
    (
      require('@solar-icons/react-native/linear/circle-dot') as {
        CircleDotIcon: IconComponent;
      }
    ).CircleDotIcon,
  'circle-play': () =>
    (
      require('@solar-icons/react-native/linear/play-circle') as {
        PlayCircleIcon: IconComponent;
      }
    ).PlayCircleIcon,
  'clipboard-check': () =>
    (
      require('@solar-icons/react-native/linear/clipboard-check') as {
        ClipboardCheckIcon: IconComponent;
      }
    ).ClipboardCheckIcon,
  'clipboard-list': () =>
    (
      require('@solar-icons/react-native/linear/clipboard-list') as {
        ClipboardListIcon: IconComponent;
      }
    ).ClipboardListIcon,
  code: () =>
    (
      require('@solar-icons/react-native/linear/code') as {
        CodeIcon: IconComponent;
      }
    ).CodeIcon,
  compass: () =>
    (
      require('@solar-icons/react-native/linear/compass') as {
        CompassIcon: IconComponent;
      }
    ).CompassIcon,
  construction: () =>
    (
      require('@solar-icons/react-native/linear/toolbox') as {
        ToolboxIcon: IconComponent;
      }
    ).ToolboxIcon,
  'dollar-sign': () =>
    (
      require('@solar-icons/react-native/linear/dollar-minimalistic') as {
        DollarMinimalisticIcon: IconComponent;
      }
    ).DollarMinimalisticIcon,
  'door-open': () =>
    (
      require('@solar-icons/react-native/linear/exit') as {
        ExitIcon: IconComponent;
      }
    ).ExitIcon,
  droplet: () =>
    (
      require('@solar-icons/react-native/linear/waterdrop') as {
        WaterdropIcon: IconComponent;
      }
    ).WaterdropIcon,
  dumbbell: () =>
    (
      require('@solar-icons/react-native/linear/dumbbell') as {
        DumbbellIcon: IconComponent;
      }
    ).DumbbellIcon,
  'file-plus': () =>
    (
      require('@solar-icons/react-native/linear/file-plus') as {
        FilePlusIcon: IconComponent;
      }
    ).FilePlusIcon,
  flower: () =>
    (
      require('@solar-icons/react-native/linear/flower') as {
        FlowerIcon: IconComponent;
      }
    ).FlowerIcon,
  'flower-2': () =>
    (
      require('@solar-icons/react-native/linear/leaf') as {
        LeafIcon: IconComponent;
      }
    ).LeafIcon,
  fuel: () =>
    (
      require('@solar-icons/react-native/linear/fuel') as {
        FuelIcon: IconComponent;
      }
    ).FuelIcon,
  gavel: () =>
    (
      require('@solar-icons/react-native/linear/gavel') as {
        GavelIcon: IconComponent;
      }
    ).GavelIcon,
  'graduation-cap': () =>
    (
      require('@solar-icons/react-native/linear/square-academic-cap') as {
        SquareAcademicCapIcon: IconComponent;
      }
    ).SquareAcademicCapIcon,
  hammer: () =>
    (
      require('@solar-icons/react-native/linear/sledgehammer') as {
        SledgehammerIcon: IconComponent;
      }
    ).SledgehammerIcon,
  'hard-hat': () =>
    (
      require('@solar-icons/react-native/linear/user-hand-up') as {
        UserHandUpIcon: IconComponent;
      }
    ).UserHandUpIcon,
  headset: () =>
    (
      require('@solar-icons/react-native/linear/headphones-round') as {
        HeadphonesRoundIcon: IconComponent;
      }
    ).HeadphonesRoundIcon,
  'id-card': () =>
    (
      require('@solar-icons/react-native/linear/user-id') as {
        UserIdIcon: IconComponent;
      }
    ).UserIdIcon,
  'key-round': () =>
    (
      require('@solar-icons/react-native/linear/key') as {
        KeyIcon: IconComponent;
      }
    ).KeyIcon,
  landmark: () =>
    (
      require('@solar-icons/react-native/linear/bank') as {
        BankIcon: IconComponent;
      }
    ).BankIcon,
  languages: () =>
    (
      require('@solar-icons/react-native/linear/translation') as {
        TranslationIcon: IconComponent;
      }
    ).TranslationIcon,
  laptop: () =>
    (
      require('@solar-icons/react-native/linear/laptop') as {
        LaptopIcon: IconComponent;
      }
    ).LaptopIcon,
  'layout-dashboard': () =>
    (
      require('@solar-icons/react-native/linear/widget') as {
        WidgetIcon: IconComponent;
      }
    ).WidgetIcon,
  lightbulb: () =>
    (
      require('@solar-icons/react-native/linear/lightbulb') as {
        LightbulbIcon: IconComponent;
      }
    ).LightbulbIcon,
  map: () =>
    (
      require('@solar-icons/react-native/linear/map') as {
        MapIcon: IconComponent;
      }
    ).MapIcon,
  megaphone: () =>
    (
      require('@solar-icons/react-native/linear/megaphone') as {
        MegaphoneIcon: IconComponent;
      }
    ).MegaphoneIcon,
  'messages-square': () =>
    (
      require('@solar-icons/react-native/linear/dialog') as {
        DialogIcon: IconComponent;
      }
    ).DialogIcon,
  monitor: () =>
    (
      require('@solar-icons/react-native/linear/monitor') as {
        MonitorIcon: IconComponent;
      }
    ).MonitorIcon,
  newspaper: () =>
    (
      require('@solar-icons/react-native/linear/document-text') as {
        DocumentTextIcon: IconComponent;
      }
    ).DocumentTextIcon,
  package: () =>
    (
      require('@solar-icons/react-native/linear/box') as {
        BoxIcon: IconComponent;
      }
    ).BoxIcon,
  'paint-roller': () =>
    (
      require('@solar-icons/react-native/linear/paint-roller') as {
        PaintRollerIcon: IconComponent;
      }
    ).PaintRollerIcon,
  'paw-print': () =>
    (
      require('@solar-icons/react-native/linear/paw-print') as {
        PawPrintIcon: IconComponent;
      }
    ).PawPrintIcon,
  'pencil-line': () =>
    (
      require('@solar-icons/react-native/linear/pen-2') as {
        Pen2Icon: IconComponent;
      }
    ).Pen2Icon,
  'person-cycling': () =>
    (
      require('@solar-icons/react-native/linear/bicycling') as {
        BicyclingIcon: IconComponent;
      }
    ).BicyclingIcon,
  'piggy-bank': () =>
    (
      require('@solar-icons/react-native/linear/piggy-bank') as {
        PiggyBankIcon: IconComponent;
      }
    ).PiggyBankIcon,
  plane: () =>
    (
      require('@solar-icons/react-native/linear/airplane') as {
        AirplaneIcon: IconComponent;
      }
    ).AirplaneIcon,
  'plug-zap': () =>
    (
      require('@solar-icons/react-native/linear/plug') as {
        PlugIcon: IconComponent;
      }
    ).PlugIcon,
  power: () =>
    (
      require('@solar-icons/react-native/linear/power') as {
        PowerIcon: IconComponent;
      }
    ).PowerIcon,
  receipt: () =>
    (
      require('@solar-icons/react-native/linear/bill') as {
        BillIcon: IconComponent;
      }
    ).BillIcon,
  'receipt-text': () =>
    (
      require('@solar-icons/react-native/linear/bill-list') as {
        BillListIcon: IconComponent;
      }
    ).BillListIcon,
  refrigerator: () =>
    (
      require('@solar-icons/react-native/linear/fridge') as {
        FridgeIcon: IconComponent;
      }
    ).FridgeIcon,
  save: () =>
    (
      require('@solar-icons/react-native/linear/diskette') as {
        DisketteIcon: IconComponent;
      }
    ).DisketteIcon,
  scale: () =>
    (
      require('@solar-icons/react-native/linear/scale') as {
        ScaleIcon: IconComponent;
      }
    ).ScaleIcon,
  scissors: () =>
    (
      require('@solar-icons/react-native/linear/scissors') as {
        ScissorsIcon: IconComponent;
      }
    ).ScissorsIcon,
  shapes: () =>
    (
      require('@solar-icons/react-native/linear/three-squares') as {
        ThreeSquaresIcon: IconComponent;
      }
    ).ThreeSquaresIcon,
  'share-2': () =>
    (
      require('@solar-icons/react-native/linear/share') as {
        ShareIcon: IconComponent;
      }
    ).ShareIcon,
  shield: () =>
    (
      require('@solar-icons/react-native/linear/shield') as {
        ShieldIcon: IconComponent;
      }
    ).ShieldIcon,
  'shield-user': () =>
    (
      require('@solar-icons/react-native/linear/shield-user') as {
        ShieldUserIcon: IconComponent;
      }
    ).ShieldUserIcon,
  shirt: () =>
    (
      require('@solar-icons/react-native/linear/t-shirt') as {
        TShirtIcon: IconComponent;
      }
    ).TShirtIcon,
  'shower-head': () =>
    (
      require('@solar-icons/react-native/linear/bath') as {
        BathIcon: IconComponent;
      }
    ).BathIcon,
  smartphone: () =>
    (
      require('@solar-icons/react-native/linear/smartphone') as {
        SmartphoneIcon: IconComponent;
      }
    ).SmartphoneIcon,
  snowflake: () =>
    (
      require('@solar-icons/react-native/linear/snowflake') as {
        SnowflakeIcon: IconComponent;
      }
    ).SnowflakeIcon,
  'soap-dispenser-droplet': () =>
    (
      require('@solar-icons/react-native/linear/bottle') as {
        BottleIcon: IconComponent;
      }
    ).BottleIcon,
  'spray-can': () =>
    (
      require('@solar-icons/react-native/linear/broom') as {
        BroomIcon: IconComponent;
      }
    ).BroomIcon,
  sprout: () =>
    (
      require('@solar-icons/react-native/linear/sprout') as {
        SproutIcon: IconComponent;
      }
    ).SproutIcon,
  'square-check': () =>
    (
      require('@solar-icons/react-native/linear/check-square') as {
        CheckSquareIcon: IconComponent;
      }
    ).CheckSquareIcon,
  'square-user': () =>
    (
      require('@solar-icons/react-native/linear/user-rounded') as {
        UserRoundedIcon: IconComponent;
      }
    ).UserRoundedIcon,
  stethoscope: () =>
    (
      require('@solar-icons/react-native/linear/stethoscope') as {
        StethoscopeIcon: IconComponent;
      }
    ).StethoscopeIcon,
  store: () =>
    (
      require('@solar-icons/react-native/linear/shop') as {
        ShopIcon: IconComponent;
      }
    ).ShopIcon,
  syringe: () =>
    (
      require('@solar-icons/react-native/linear/syringe') as {
        SyringeIcon: IconComponent;
      }
    ).SyringeIcon,
  timer: () =>
    (
      require('@solar-icons/react-native/linear/stopwatch') as {
        StopwatchIcon: IconComponent;
      }
    ).StopwatchIcon,
  'toggle-right': () =>
    (
      require('@solar-icons/react-native/linear/toggle-right') as {
        ToggleRightIcon: IconComponent;
      }
    ).ToggleRightIcon,
  trees: () =>
    (
      require('@solar-icons/react-native/linear/tree') as {
        TreeIcon: IconComponent;
      }
    ).TreeIcon,
  trophy: () =>
    (
      require('@solar-icons/react-native/linear/cup-first') as {
        CupFirstIcon: IconComponent;
      }
    ).CupFirstIcon,
  tv: () =>
    (
      require('@solar-icons/react-native/linear/tv') as {
        TvIcon: IconComponent;
      }
    ).TvIcon,
  'user-cog': () =>
    (
      require('@solar-icons/react-native/linear/user-cog') as {
        UserCogIcon: IconComponent;
      }
    ).UserCogIcon,
  utensils: () =>
    (
      require('@solar-icons/react-native/linear/fork-knife') as {
        ForkKnifeIcon: IconComponent;
      }
    ).ForkKnifeIcon,
  warehouse: () =>
    (
      require('@solar-icons/react-native/linear/garage') as {
        GarageIcon: IconComponent;
      }
    ).GarageIcon,
  'washing-machine': () =>
    (
      require('@solar-icons/react-native/linear/washing-machine') as {
        WashingMachineIcon: IconComponent;
      }
    ).WashingMachineIcon,
  wine: () =>
    (
      require('@solar-icons/react-native/linear/wineglass') as {
        WineglassIcon: IconComponent;
      }
    ).WineglassIcon,
};
