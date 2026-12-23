import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/useTempestText';

import type { DropdownMenuEntry } from '../DropdownMenu/types';

/** One entry of the web-SDK shape: a selectable item or a separator. */
export type ContextMenuItem =
  | {
      label: ReactNode;
      onSelect?: () => void;
      disabled?: boolean;
      danger?: boolean;
    }
  | { separator: true };

/**
 * What `ContextMenu.items` accepts: the web {@link ContextMenuItem} shape or a
 * {@link DropdownMenuEntry} (`{ type, id }`, including `checkbox` and
 * `label`), so one list can feed both menus. A native addition; the web
 * `ContextMenu` takes `ContextMenuItem` only.
 */
export type ContextMenuEntry = ContextMenuItem | DropdownMenuEntry;

/** How the menu is opened by a pointer. Touch always gets the long press. */
export type ContextMenuTrigger = 'contextmenu' | 'click' | 'both';

/**
 * Props of {@link ContextMenu}. Mirrors the web SDK `ContextMenuProps`.
 *
 * Platform divergences: this is the JS menu (not the OS context menu); on
 * Android/iOS the long press (`longPressDelay`) is the gesture, on web the
 * right click (`onContextMenu`) is added; `className` becomes `style` and
 * styles the menu panel. Closing on scroll/resize is replaced by the
 * full-screen backdrop of the `Modal` the menu lives in.
 */
export type ContextMenuProps = {
  /** Menu entries — selectable items and separators, or `DropdownMenu` entries. */
  items: ContextMenuEntry[];
  /** Trigger area. A long press (or right click on web) opens the menu at the pointer. */
  children: ReactNode;
  /** Extra style of the menu panel. */
  style?: StyleProp<ViewStyle>;
  /** Which pointer gesture opens the menu. Default `"contextmenu"`. */
  trigger?: ContextMenuTrigger;
  /** Hold, in ms, that opens the menu by touch. Default `500`; `0` turns it off. */
  longPressDelay?: number;
  /** Gap, in px, kept between the menu and the window edge. Default `8`. */
  viewportMargin?: number;
  /**
   * Label of the `longpress` accessibility action that opens the menu.
   * Default: `tempest.contextMenu.open` (`"Abrir menu"` / `"Open menu"`).
   * Native addition.
   */
  openLabel?: string;
  /**
   * Accessible name of the open menu. Default: `tempest.contextMenu.label`
   * (`"Menu de contexto"` / `"Context menu"`). Native addition.
   */
  menuLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  testID?: string;
};
