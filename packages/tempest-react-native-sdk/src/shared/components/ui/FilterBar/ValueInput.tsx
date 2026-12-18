import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Input } from '../Input';
import type { FilterDraft } from './draft';
import { type FilterField, type FilterStrings, isMulti } from './filterModel';
import { OptionPills } from './OptionPills';
import { createStyles } from './styles.module';

/** Props of the internal {@link ValueInput}. */
export type ValueInputProps = {
  field: FilterField;
  draft: FilterDraft;
  strings: FilterStrings;
  onChange: (draft: FilterDraft) => void;
};

/**
 * The value input of the draft. The kind follows the **field**, not the
 * operator: select and boolean fields get option pills, numbers a numeric
 * keyboard, and `between` two inputs. Dates are typed as `yyyy-mm-dd` text
 * because no date picker module is installed in the native SDK. Numbers are
 * free text on a `numeric` keyboard (kept over `decimal-pad`, which drops
 * the minus sign on Android): a decimal comma is accepted and becomes a
 * dot when the filter is built, and Apply stays off until every number and
 * date value parses (see `draftValuesParse`).
 */
export function ValueInput({ field, draft, strings, onChange }: ValueInputProps) {
  const styles = useStyles(createStyles);

  if (field.type === 'select' && !isMulti(draft.operator)) {
    return (
      <OptionPills
        label={strings.value}
        options={field.options ?? []}
        value={draft.value}
        onChange={(value) => onChange({ ...draft, value })}
      />
    );
  }

  if (field.type === 'boolean') {
    return (
      <OptionPills
        label={strings.value}
        options={[
          { value: 'true', label: strings.yes },
          { value: 'false', label: strings.no },
        ]}
        value={draft.value}
        onChange={(value) => onChange({ ...draft, value })}
      />
    );
  }

  const keyboardType = field.type === 'number' ? 'numeric' : 'default';
  const placeholder = field.type === 'date' ? strings.datePlaceholder : undefined;

  if (draft.operator === 'between') {
    return (
      <View style={styles.rangeRow}>
        <Input
          containerStyle={styles.rangeCell}
          accessibilityLabel={strings.from}
          placeholder={placeholder ?? strings.from}
          keyboardType={keyboardType}
          value={draft.value}
          onChangeText={(value) => onChange({ ...draft, value })}
        />
        <Input
          containerStyle={styles.rangeCell}
          accessibilityLabel={strings.to}
          placeholder={placeholder ?? strings.to}
          keyboardType={keyboardType}
          value={draft.to}
          onChangeText={(to) => onChange({ ...draft, to })}
        />
      </View>
    );
  }

  return (
    <Input
      accessibilityLabel={strings.value}
      placeholder={field.placeholder ?? placeholder ?? strings.value}
      keyboardType={keyboardType}
      value={draft.value}
      onChangeText={(value) => onChange({ ...draft, value })}
    />
  );
}
