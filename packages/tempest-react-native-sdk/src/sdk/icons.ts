/**
 * `tempest-react-native-sdk/icons` entry.
 */
export { BUILT_IN_ICONS, type BuiltInIconName } from '../services/icons/builtInIcons';
export {
  createIconRegistry,
  IconProvider,
  useIconContext,
  type IconContextValue,
  type IconProviderProps,
  type IconRegistry,
} from '../services/icons/IconProvider';
export {
  DEFAULT_ICON_PICKER_MESSAGE,
  iconNames,
  isIconName,
  normalizeIconName,
  resolveIconAlias,
  validateIconName,
  type IconName,
} from '../services/icons/names';
export {
  fromMaterialSymbol,
  MATERIAL_SYMBOL_FALLBACK,
  materialToLucide,
} from '../services/icons/materialSymbols';
export { iconAliases } from '../services/icons/aliases';
export {
  iconStatus,
  loadIcon,
  peekIcon,
  preloadIcons,
  registerIcons,
  subscribeToIconErrors,
  type IconLoadError,
} from '../services/icons/registry';
export { useIcon } from '../services/icons/useIcon';
export { type IconComponent, type IconComponentProps } from '../services/icons/types';
