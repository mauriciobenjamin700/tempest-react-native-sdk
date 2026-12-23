import { ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { BackAction } from './BackAction';
import { createStyles } from './styles.module';
import type { AuthPageProps } from './types';

export type {
  AuthPageAside,
  AuthPageBackAction,
  AuthPageHeadingLevel,
  AuthPageProps,
  AuthPageVariant,
} from './types';

/**
 * The layout shell of a sign-in, sign-up or password-recovery screen: colored
 * top with brand and back action over a rounded sheet on phones, 50/50 brand
 * panel and form on wide windows (tablets, web), or one centered card.
 *
 * The switch reads `useWindowDimensions`, so it follows rotation and window
 * resizes. Wrap the screen in `KeyboardAwareScreen` (`/layouts`) when the
 * form sits low.
 *
 * @example
 * <AuthPage brand={<Logo />} back="/" title="Bem-vindo!">
 *   <LoginForm onSubmit={signIn} links={{ forgotPassword: '/recuperar', signUp: '/cadastro' }} />
 * </AuthPage>
 */
export function AuthPage({
  brand,
  title,
  subtitle,
  aside,
  variant = 'split',
  breakpoint = 768,
  back,
  footer,
  headingLevel = 1,
  as = 'main',
  locale,
  children,
  style,
  ...props
}: AuthPageProps) {
  const styles = useStyles(createStyles);
  const { width } = useWindowDimensions();
  const layout = variant === 'card' ? 'card' : width >= breakpoint ? 'split' : 'stacked';
  const asideColor = aside?.color ? { color: aside.color } : null;
  const asideText = [styles.asideText, asideColor];
  const headingProps = { 'aria-level': headingLevel } as object;
  const sheet = (
    <View
      style={[
        styles.sheet,
        layout === 'stacked' && styles.sheetStacked,
        layout === 'split' && styles.sheetSplit,
        layout === 'card' && styles.sheetCard,
      ]}>
      {layout === 'card' && brand !== undefined ? renderTextChildren(brand, styles.title) : null}
      {title !== undefined || subtitle !== undefined ? (
        <View style={styles.header}>
          {title !== undefined ? (
            <View>
              {renderTextChildren(title, (text) => (
                <Text role="heading" style={styles.title} {...headingProps}>
                  {text}
                </Text>
              ))}
            </View>
          ) : null}
          {subtitle !== undefined ? renderTextChildren(subtitle, styles.subtitle) : null}
        </View>
      ) : null}
      {renderTextChildren(children, styles.subtitle)}
      {footer !== undefined ? <View style={styles.footer}>{renderTextChildren(footer, styles.footerText)}</View> : null}
    </View>
  );

  return (
    <View
      {...props}
      role={as === 'main' ? 'main' : props.role}
      data-layout={layout}
      style={[styles.root, styles[layout], style]}>
      {layout !== 'card' ? (
        <View
          style={[
            styles.aside,
            layout === 'split' ? styles.asideSplit : styles.asideStacked,
            aside?.background ? { backgroundColor: aside.background } : null,
          ]}>
          {back !== undefined ? (
            <BackAction back={back} locale={locale} textStyle={[styles.backText, asideColor]} />
          ) : null}
          {brand !== undefined ? renderTextChildren(brand, asideText) : null}
          {aside?.content !== undefined ? renderTextChildren(aside.content, asideText) : null}
        </View>
      ) : back !== undefined ? (
        <View style={styles.cardBack}>
          <BackAction back={back} locale={locale} textStyle={styles.cardBackText} />
        </View>
      ) : null}
      {layout === 'card' ? (
        sheet
      ) : (
        <ScrollView
          style={[styles.panel, layout === 'stacked' && styles.panelStacked]}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          {sheet}
        </ScrollView>
      )}
    </View>
  );
}
