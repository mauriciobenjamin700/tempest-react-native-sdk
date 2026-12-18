import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  AuthPage,
  ForgotPasswordForm,
  LoginForm,
  SegmentedControl,
  SignUpForm,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('auth-flow')!;

type Screen = 'login' | 'signup' | 'forgot';

async function fakeRequest(values: { email?: string }): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  if (values.email === 'usado@exemplo.com') {
    throw Object.assign(new Error('422'), { fields: { email: 'Este e-mail já está em uso' } });
  }
}

export function AuthFlowDemo() {
  const styles = useStyles(createStyles);
  const [screen, setScreen] = useState<Screen>('login');
  const [variant, setVariant] = useState<'split' | 'card'>('split');

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Tela e variante
      </ThemedText>
      <SegmentedControl
        value={screen}
        onChange={setScreen}
        options={[
          { value: 'login', label: 'Login' },
          { value: 'signup', label: 'Cadastro' },
          { value: 'forgot', label: 'Recuperar' },
        ]}
      />
      <SegmentedControl
        value={variant}
        onChange={setVariant}
        options={[
          { value: 'split', label: 'Split' },
          { value: 'card', label: 'Card' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.frame}>
        <AuthPage
          as="div"
          variant={variant}
          brand="Tempest"
          title={screen === 'login' ? 'Bem-vindo!' : screen === 'signup' ? 'Crie sua conta' : 'Recuperar senha'}
          subtitle="Use usado@exemplo.com para ver o erro do servidor no campo."
          back={{ onClick: () => setScreen('login') }}>
          {screen === 'login' ? <LoginForm onSubmit={fakeRequest} /> : null}
          {screen === 'signup' ? <SignUpForm onSubmit={fakeRequest} /> : null}
          {screen === 'forgot' ? <ForgotPasswordForm onSubmit={fakeRequest} /> : null}
        </AuthPage>
      </View>
    </PlaygroundFrame>
  );
}
