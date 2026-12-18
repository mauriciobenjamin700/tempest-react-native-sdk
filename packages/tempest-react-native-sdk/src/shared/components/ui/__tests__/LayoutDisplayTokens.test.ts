import { createTheme } from '../../../../styles/theme';

import { createStyles as createAvatarGroupStyles } from '../AvatarGroup/styles.module';
import { createStyles as createTagStyles } from '../Tag/styles.module';

describe('Layout & Display style tokens', () => {
  const theme = createTheme('light', { spacing: { xs: 5, sm: 9, md: 21, lg: 31 } });

  test('AvatarGroup overlaps follow the spacing scale where it has a matching step', () => {
    const styles = createAvatarGroupStyles(theme);

    expect(styles.overlap_md.marginStart).toBe(-21);
    expect(styles.overlap_lg.marginStart).toBe(-31);
  });

  test('Tag paddings and remove icon follow the theme scale where it has a matching step', () => {
    const styles = createTagStyles(theme);

    expect(styles.size_sm.paddingHorizontal).toBe(9);
    expect(styles.size_md.paddingVertical).toBe(5);
    expect(styles.size_lg.paddingHorizontal).toBe(21);
    expect(styles.removeIcon.fontSize).toBe(theme.typography.small.fontSize);
    expect(styles.removeIcon.lineHeight).toBe(theme.typography.caption.lineHeight);
  });
});
