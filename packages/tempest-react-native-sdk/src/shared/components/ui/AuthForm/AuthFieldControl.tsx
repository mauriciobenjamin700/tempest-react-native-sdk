import { View, type TextInputProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { formatCPF } from '../../../../services/utils/format';
import { formatPhoneBR } from '../../../utils/masks/phone';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import { Checkbox } from '../Checkbox';
import { ErrorText } from '../ErrorText';
import { Input } from '../Input';
import { PasswordInput } from '../PasswordInput';
import { PinInput } from '../PinInput';
import { createStyles } from './styles.module';
import type { AuthField } from './types';

const AUTOCOMPLETE: Partial<Record<NonNullable<AuthField['type']>, string>> = {
  email: 'email',
  password: 'current-password',
  phone: 'tel',
};

function formatCnpj(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 14);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)]
    .filter(Boolean)
    .join('.')
    .concat(d.length > 8 ? `/${d.slice(8, 12)}` : '', d.length > 12 ? `-${d.slice(12)}` : '');
}

const MASKS: Partial<Record<NonNullable<AuthField['type']>, (value: string) => string>> = {
  phone: formatPhoneBR,
  cpf: formatCPF,
  cnpj: formatCnpj,
};

/**
 * Renders one entry of an auth form's `fields` list with the SDK control for
 * its type. `phone`, `cpf` and `cnpj` use `Input` with the SDK masks (the web
 * masked inputs are not ported as components).
 */
export function AuthFieldControl({
  config,
  value,
  error,
  onChange,
}: {
  config: AuthField;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}) {
  const styles = useStyles(createStyles);
  const type = config.type ?? 'text';
  const plainLabel = textOf(config.label);
  const helper = textOf(config.helperText);
  if (config.render) {
    return config.render({
      field: { name: config.name, value, onChange, onBlur: () => undefined },
      fieldState: { invalid: Boolean(error), error: error ? { message: error } : undefined },
      error,
      config,
    });
  }
  if (type === 'checkbox') {
    return (
      <View style={styles.field}>
        <Checkbox
          checked={Boolean(value)}
          onChange={onChange}
          label={config.label}
          description={error ? undefined : config.helperText}
          accessibilityHint={error}
        />
        <ErrorText>{error}</ErrorText>
      </View>
    );
  }
  const richLabel = plainLabel === undefined ? renderTextChildren(config.label, styles.richLabel) : null;
  const shared = {
    label: plainLabel,
    error,
    required: config.required,
    placeholder: config.placeholder,
    autoComplete: (config.autoComplete ?? AUTOCOMPLETE[type]) as TextInputProps['autoComplete'],
    value: String(value ?? ''),
  };
  if (type === 'pin') {
    return (
      <View style={styles.field}>
        {richLabel}
        <PinInput label={plainLabel} length={config.length} error={error} helperText={helper} value={shared.value} onChange={onChange} />
      </View>
    );
  }
  if (type === 'password') {
    return (
      <View style={styles.field}>
        {richLabel}
        <PasswordInput {...shared} helperText={helper} showStrength={config.showStrength} onChangeText={onChange} />
      </View>
    );
  }
  const mask = MASKS[type];
  return (
    <View style={styles.field}>
      {richLabel}
      <Input
        {...shared}
        helperText={helper}
        accessibilityLabel={plainLabel}
        keyboardType={type === 'email' ? 'email-address' : mask ? 'number-pad' : 'default'}
        autoCapitalize={type === 'email' ? 'none' : undefined}
        onChangeText={(text) => onChange(mask ? mask(text) : text)}
      />
    </View>
  );
}
