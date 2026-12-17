import type { ReactElement } from 'react';

import type * as Charts from '@/shared/components/charts';

import type * as IconModule from '../Icon';
import type * as LineIconModule from '../internal/LineIcon';
import type * as MediaIconModule from '../internal/MediaIcon';

const mockDomElements: { tag: string; props: Record<string, unknown> }[] = [];

jest.mock('react-native', () => {
  const web = jest.requireActual('react-native-web');
  return {
    ...web,
    unstable_createElement: (tag: string, props: Record<string, unknown>, options?: unknown) => {
      mockDomElements.push({ tag, props });
      return web.unstable_createElement(tag, props, options);
    },
  };
});
jest.mock('react-native-svg', () => jest.requireActual('react-native-svg/lib/commonjs/ReactNativeSVG.web'));
jest.mock('react-native-svg/lib/commonjs/elements', () =>
  jest.requireActual('react-native-svg/lib/commonjs/elements.web')
);
jest.mock('react-native-svg/lib/commonjs/lib/resolveAssetUri', () => ({ resolveAssetUri: () => null }));
jest.mock('@/shared/hooks', () => ({
  ...jest.requireActual('@/shared/hooks/useStyles'),
  ...jest.requireActual('@/shared/hooks/useTheme'),
}));

type WebRender = { html: string; errors: string[] };

const RESPONDER_PROPS = ['onStartShouldSetResponder', 'onResponderTerminationRequest', 'onResponderGrant', 'onResponderRelease'];

/**
 * Render on the real web stack (react-native-web + react-native-svg's web
 * elements) and collect React's dev warnings. Each call loads a fresh module
 * registry: React reports an unknown DOM prop once per process, so a shared
 * registry would let an earlier test hide a later warning. Server rendering
 * drops function props silently, so props handed to react-native-web's
 * `unstable_createElement` are also recorded in `mockDomElements`.
 */
function renderWeb(build: () => ReactElement): WebRender {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  mockDomElements.length = 0;
  let html = '';
  try {
    jest.isolateModules(() => {
      const { renderToStaticMarkup } = jest.requireActual<{
        renderToStaticMarkup: (element: ReactElement) => string;
      }>('react-dom/server');
      html = renderToStaticMarkup(build());
    });
    return { html, errors: spy.mock.calls.map((call) => call.map(String).join(' ')) };
  } finally {
    spy.mockRestore();
  }
}

/** Opening `<svg>` tags of `html`. */
function svgTags(html: string): string[] {
  return html.match(/<svg[^>]*>/g) ?? [];
}

describe('react-native-svg elements on web receive only DOM props', () => {
  test('decorative Icon is aria-hidden without native accessibility props', () => {
    const { html, errors } = renderWeb(() => {
      const { Icon } = jest.requireActual<typeof IconModule>('../Icon');
      return <Icon name="house" />;
    });
    expect(errors).toEqual([]);
    const [svg] = svgTags(html);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toMatch(/accessible|importantforaccessibility/i);
  });

  test('labelled Icon exposes role img and its label', () => {
    const { html, errors } = renderWeb(() => {
      const { Icon } = jest.requireActual<typeof IconModule>('../Icon');
      return <Icon name="house" accessibilityLabel="Início" />;
    });
    expect(errors).toEqual([]);
    const [svg] = svgTags(html);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Início"');
    expect(svg).not.toContain('aria-hidden');
  });

  test('MediaIcon stays hidden without native accessibility props', () => {
    const { html, errors } = renderWeb(() => {
      const { MediaIcon } = jest.requireActual<typeof MediaIconModule>('../internal/MediaIcon');
      return <MediaIcon name="play" color="#000" />;
    });
    expect(errors).toEqual([]);
    expect(svgTags(html)[0]).toContain('aria-hidden="true"');
  });

  test('LineIcon stays hidden without native accessibility props', () => {
    const { html, errors } = renderWeb(() => {
      const { LineIcon, LINE_ICONS } = jest.requireActual<typeof LineIconModule>('../internal/LineIcon');
      return <LineIcon paths={LINE_ICONS.check} color="#000" />;
    });
    expect(errors).toEqual([]);
    expect(svgTags(html)[0]).toContain('aria-hidden="true"');
  });

  test('PieChart slices do not hand responder handlers to the DOM', () => {
    const { errors } = renderWeb(() => {
      const { PieChart } = jest.requireActual<typeof Charts>('@/shared/components/charts');
      return (
        <PieChart data={[{ plan: 'Free', users: 3 }, { plan: 'Pro', users: 1 }]} index="plan" category="users" width={200} />
      );
    });
    expect(errors).toEqual([]);
    const paths = mockDomElements.filter((element) => element.tag === 'path');
    expect(paths).toHaveLength(2);
    for (const { props } of paths) {
      expect(Object.keys(props).filter((key) => RESPONDER_PROPS.includes(key))).toEqual([]);
      expect(props.onClickCapture).toEqual(expect.any(Function));
    }
  });
});
