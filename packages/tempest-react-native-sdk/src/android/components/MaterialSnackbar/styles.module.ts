import { StyleSheet } from 'react-native';

export function createStyles() {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    host: {
      position: 'absolute',
      left: 0,
      right: 0,
    },
  });
}
