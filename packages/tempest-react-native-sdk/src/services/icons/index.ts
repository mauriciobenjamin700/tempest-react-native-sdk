export { iconAliases } from './aliases';
export { BUILT_IN_ICONS, type BuiltInIconName } from './builtInIcons';
export {
  createIconRegistry,
  IconProvider,
  useIconContext,
  type IconContextValue,
  type IconProviderProps,
  type IconRegistry,
} from './IconProvider';
export { fromMaterialSymbol, MATERIAL_SYMBOL_FALLBACK, materialToLucide } from './materialSymbols';
export {
  DEFAULT_ICON_PICKER_MESSAGE,
  iconNames,
  isIconName,
  normalizeIconName,
  resolveIconAlias,
  validateIconName,
  type IconName,
} from './names';
export {
  iconStatus,
  loadIcon,
  peekIcon,
  preloadIcons,
  registerIcons,
  subscribeToIconErrors,
  type IconLoadError,
} from './registry';
export type { IconComponent, IconComponentProps } from './types';
export { useIcon } from './useIcon';
