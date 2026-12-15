import { StyleSheet } from 'react-native';

export function createStyles() {
  return StyleSheet.create({
    box: {
      width: '100%',
      position: 'relative',
      overflow: 'hidden',
    },
    fill: {
      ...StyleSheet.absoluteFill,
    },
  });
}
