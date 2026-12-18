import { StyleSheet } from 'react-native';

export function createStyles() {
  return StyleSheet.create({
    axis_both: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 'auto',
    },
    axis_x: {
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: 'auto',
    },
    axis_y: {
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: 'auto',
    },
  });
}
