import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Checkbox, ThemedText } from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

const PERMISSIONS = [
  { value: 'read', label: 'Leitura' },
  { value: 'write', label: 'Escrita' },
  { value: 'admin', label: 'Administração' },
] as const;

/** Props of {@link CheckboxSection}. */
export type CheckboxSectionProps = {
  /** Disables every checkbox of the section. */
  disabled: boolean;
};

/**
 * Checkbox block: a parent "select all" that turns indeterminate when only
 * part of the children is checked, plus one uncontrolled checkbox.
 *
 * @param props - {@link CheckboxSectionProps}.
 * @returns The section.
 */
export function CheckboxSection({ disabled }: CheckboxSectionProps) {
  const styles = useStyles(createStyles);
  const [selected, setSelected] = useState<string[]>(['read']);
  const all = selected.length === PERMISSIONS.length;
  const some = selected.length > 0 && !all;

  function toggle(value: string, checked: boolean): void {
    setSelected((prev) =>
      checked ? [...prev, value] : prev.filter((v) => v !== value)
    );
  }

  return (
    <View style={styles.sectionBlock}>
      <ThemedText type="smallBold">Checkbox</ThemedText>
      <Checkbox
        label="Todas as permissões"
        description="Fica indeterminado quando só parte está marcada."
        checked={all}
        indeterminate={some}
        disabled={disabled}
        onChange={() =>
          setSelected(all ? [] : PERMISSIONS.map((item) => item.value))
        }
      />
      <View style={styles.nested}>
        {PERMISSIONS.map((item) => (
          <Checkbox
            key={item.value}
            label={item.label}
            checked={selected.includes(item.value)}
            disabled={disabled}
            onChange={(checked) => toggle(item.value, checked)}
          />
        ))}
      </View>
      <Checkbox
        label="Receber newsletter (não controlado)"
        defaultChecked
        disabled={disabled}
      />
    </View>
  );
}
