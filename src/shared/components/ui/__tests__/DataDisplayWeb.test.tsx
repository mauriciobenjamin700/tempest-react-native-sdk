import type { ReactElement } from 'react';

import { Accordion } from '../Accordion';
import { RatingStars } from '../RatingStars';
import { TruncateText } from '../TruncateText';

// The real web renderer: react-native-web drops `accessibilityState`, and the
// native `Pressable` hides the difference, so only its markup proves the ARIA.
jest.mock('react-native', () => jest.requireActual('react-native-web'));
// Only the hooks these components use: the barrel also loads hooks backed by
// native Expo modules, which cannot start under react-native-web in Jest.
jest.mock('@/shared/hooks', () => ({
  ...jest.requireActual('@/shared/hooks/useStyles'),
  ...jest.requireActual('@/shared/hooks/useTheme'),
}));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));

const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup: (element: ReactElement) => string;
}>('react-dom/server');

/** Opening tags of `html` that carry `role`. */
function tagsWithRole(html: string, role: string): string[] {
  return html.match(new RegExp(`<[^>]*role="${role}"[^>]*>`, 'g')) ?? [];
}

describe('Data display ARIA state on web', () => {
  test('Accordion triggers expose expanded and disabled', () => {
    const html = renderToStaticMarkup(
      <Accordion
        defaultValue={['a']}
        items={[
          { id: 'a', title: 'A', children: null },
          { id: 'b', title: 'B', children: null, disabled: true },
        ]}
      />
    );
    const [first, second] = tagsWithRole(html, 'button');
    expect(first).toContain('aria-expanded="true"');
    expect(second).toContain('aria-expanded="false"');
    expect(second).toContain('aria-disabled="true"');
  });

  test('TruncateText toggle exposes expanded', () => {
    const html = renderToStaticMarkup(<TruncateText expandable>Texto</TruncateText>);
    expect(tagsWithRole(html, 'button')[0]).toContain('aria-expanded="false"');
  });

  test('RatingStars exposes the checked star and the disabled group', () => {
    const html = renderToStaticMarkup(<RatingStars value={2} max={3} disabled />);
    expect(tagsWithRole(html, 'radiogroup')[0]).toContain('aria-disabled="true"');
    expect(
      tagsWithRole(html, 'radio').map((tag) => tag.includes('aria-checked="true"'))
    ).toEqual([false, true, false]);
  });
});
