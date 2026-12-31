import { StyleSheet } from 'react-native';

import { createTheme } from '../../../../../../styles/theme';
import { overlayBackdropColor } from '../../overlay';
import { createPickerStyles } from '../styles.module';

describe('createPickerStyles', () => {
  it('centers the wrapped line inside the minimum field height', () => {
    const field = StyleSheet.flatten(createPickerStyles(createTheme('light')).field);

    expect(field).toMatchObject({ flexWrap: 'wrap', minHeight: 46, alignContent: 'center' });
  });

  it.each(['light', 'dark'] as const)('dims the %s theme with the shared overlay scrim', (mode) => {
    const theme = createTheme(mode);
    const backdrop = StyleSheet.flatten(createPickerStyles(theme).backdrop);

    expect(backdrop).toMatchObject({ backgroundColor: overlayBackdropColor(theme) });
    expect(backdrop).not.toHaveProperty('opacity');
  });
});
