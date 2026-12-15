import { StyleSheet } from 'react-native';

export function createStyles() {
  return StyleSheet.create({
    axis_both: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    axis_horizontal: {
      alignItems: 'center',
    },
    axis_vertical: {
      justifyContent: 'center',
    },
    fullWidth: {
      width: '100%',
    },
  });
}
