import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { AppBar } from '../AppBar';
import { AppShell } from '../AppShell';
import { Page } from '../Page';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

async function setWindowWidth(width: number): Promise<void> {
  const metrics = { width, height: 800, scale: 1, fontScale: 1 };
  await act(async () => {
    Dimensions.set({ window: metrics, screen: metrics });
  });
}

describe('AppShell, AppBar, and Page insets and layout', () => {
  afterEach(async () => {
    await setWindowWidth(390);
  });

  test('AppBar wraps plain-text backIcon in Text with the tone ink color', async () => {
    const { getByText } = await render(
      <AppBar title="Detalhes" showBack onBack={jest.fn()} backIcon="←" tone="primary" />
    );
    const icon = getByText('←');
    expect(StyleSheet.flatten(icon.props.style).color).toBe(lightTheme.colors.primaryOnSolid);
  });

  test('AppBar centered title shrinks and balances side padding from inner onLayout measurements', async () => {
    const { getByRole, getByText } = await render(
      <AppBar
        title="Título muito longo para caber"
        centered
        leading={<Text>Esq</Text>}
        actions={<Text>Dir</Text>}
        safeArea={false}
      />
    );
    const title = getByRole('header');
    const titleStyle = StyleSheet.flatten(title.props.style);
    expect(titleStyle.flexGrow).toBe(0);
    expect(titleStyle.flexShrink).toBe(1);
    // `flex` would make Yoga resolve the basis to 0 and hide the title.
    expect(titleStyle.flex).toBeUndefined();

    const leadingInner = getByText('Esq').parent;
    const actionsInner = getByText('Dir').parent;
    const leadingOuter = leadingInner?.parent;
    const actionsOuter = actionsInner?.parent;

    const leadingOuterStyle = StyleSheet.flatten(leadingOuter?.props.style);
    const actionsOuterStyle = StyleSheet.flatten(actionsOuter?.props.style);
    expect(leadingOuterStyle.flexGrow).toBe(1);
    expect(leadingOuterStyle.flexShrink).toBe(0);
    expect(leadingOuterStyle.flexBasis).toBe('auto');
    expect(actionsOuterStyle.flexGrow).toBe(1);
    expect(actionsOuterStyle.flexShrink).toBe(0);
    expect(actionsOuterStyle.flexBasis).toBe('auto');

    await fireEvent(leadingInner!, 'layout', { nativeEvent: { layout: { width: 40 } } });
    await fireEvent(actionsInner!, 'layout', { nativeEvent: { layout: { width: 120 } } });

    expect(StyleSheet.flatten(leadingOuter?.props.style).paddingEnd).toBe(80);
    expect(StyleSheet.flatten(actionsOuter?.props.style).paddingStart).toBe(0);
  });

  test('AppBar without title allows brand to shrink; with title keeps flexShrink 0', async () => {
    const withoutTitle = await render(<AppBar brand="Tempest" safeArea={false} />);
    const brand = withoutTitle.getByText('Tempest');
    expect(StyleSheet.flatten(brand.props.style).flexShrink).toBe(1);
    expect(StyleSheet.flatten(brand.parent?.props.style).flexShrink).toBe(1);

    const withTitle = await render(<AppBar title="Painel" brand="Tempest" safeArea={false} />);
    expect(StyleSheet.flatten(withTitle.getByText('Tempest').props.style).flexShrink).toBe(0);
  });

  test('AppBar uses top/left/right edges standalone and only top inside AppShell', async () => {
    const standalone = await render(<AppBar testID="bar" title="Solo" />);
    expect(standalone.getByTestId('bar').props.edges).toEqual(['top', 'left', 'right']);

    const inside = await render(
      <AppShell>
        <AppBar testID="inner-bar" title="Dentro" />
      </AppShell>
    );
    expect(inside.getByTestId('inner-bar').props.edges).toEqual(['top']);
  });

  test('AppShell sidebar SafeAreaView adapts edges to navbar and footer presence', async () => {
    await setWindowWidth(1024);

    const bare = await render(<AppShell sidebar={<Text>side</Text>}>x</AppShell>);
    expect(bare.getByText('side').parent?.props.edges).toEqual(['left', 'top', 'bottom']);

    const withBoth = await render(
      <AppShell navbar={<Text>nav</Text>} sidebar={<Text>side</Text>} footer={<Text>foot</Text>}>
        x
      </AppShell>
    );
    expect(withBoth.getByText('side').parent?.props.edges).toEqual(['left']);
  });

  test('AppShell footer and bottomNav apply safe-area edges based on bottomNav visibility', async () => {
    await setWindowWidth(390);
    const phone = await render(
      <AppShell bottomNav={<Text>bottom</Text>} footer={<Text>foot</Text>}>
        x
      </AppShell>
    );
    expect(phone.getByText('foot').parent?.props.edges).toEqual(['left', 'right']);
    expect(phone.getByText('bottom').parent?.props.edges).toEqual(['bottom', 'left', 'right']);

    await setWindowWidth(1024);
    expect(phone.getByText('foot').parent?.props.edges).toEqual(['left', 'right', 'bottom']);
  });

  test('Page toolbar wraps overflowing items', async () => {
    const { getByText } = await render(<Page toolbar={<Text>Filtro</Text>}>x</Page>);
    const toolbarStyle = StyleSheet.flatten(getByText('Filtro').parent?.props.style);
    expect(toolbarStyle.flexWrap).toBe('wrap');
  });
});
