import { Platform } from 'react-native';

export const APP_NAME = 'Tempest SDK';
export const MAX_CONTENT_WIDTH = 800;
export const HEADER_HEIGHT = 56;
export const BOTTOM_TAB_INSET = Platform.select({ ios: 72, android: 88, default: 0 });
