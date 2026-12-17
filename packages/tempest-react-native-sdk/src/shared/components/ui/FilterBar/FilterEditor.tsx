import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Button } from '../Button';
import { draftFor, type FilterDraft } from './draft';
import {
  type Filter,
  type FilterField,
  type FilterStrings,
  isValueless,
  operatorsFor,
} from './filterModel';
import { OptionPills } from './OptionPills';
import { createStyles } from './styles.module';
import { ValueInput } from './ValueInput';

/** Props of the internal {@link FilterEditor}. */
export type FilterEditorProps = {
  fields: readonly FilterField[];
  field: FilterField;
  draft: FilterDraft;
  strings: FilterStrings;
  ready: boolean;
  onChange: (draft: FilterDraft) => void;
  onApply: () => void;
  onCancel: () => void;
};

/**
 * The add-filter editor: field, operator and value pickers plus apply and
 * cancel. Changing the field resets the draft; changing the operator clears
 * the value, as on web.
 */
export function FilterEditor({
  fields,
  field,
  draft,
  strings,
  ready,
  onChange,
  onApply,
  onCancel,
}: FilterEditorProps) {
  const styles = useStyles(createStyles);

  return (
    <View role="group" aria-label={strings.add} style={styles.editor}>
      <OptionPills
        label={strings.field}
        options={fields.map((candidate) => ({ value: candidate.name, label: candidate.label }))}
        value={draft.field}
        onChange={(name) => {
          const next = fields.find((candidate) => candidate.name === name);
          if (next) {
            onChange(draftFor(next));
          }
        }}
      />
      <OptionPills
        label={strings.operator}
        options={operatorsFor(field).map((operator) => ({
          value: operator,
          label: strings.operators[operator],
        }))}
        value={draft.operator}
        onChange={(operator) =>
          onChange({ ...draft, operator: operator as Filter['operator'], value: '', to: '' })
        }
      />
      {isValueless(draft.operator) ? null : (
        <ValueInput field={field} draft={draft} strings={strings} onChange={onChange} />
      )}
      <View style={styles.actions}>
        <Button label={strings.apply} size="sm" disabled={!ready} onPress={onApply} />
        <Button label={strings.cancel} size="sm" variant="ghost" onPress={onCancel} />
      </View>
    </View>
  );
}
