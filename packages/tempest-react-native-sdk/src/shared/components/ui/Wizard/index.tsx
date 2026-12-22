import type { ReactNode } from 'react';
import { Platform, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { WIZARD_MESSAGES } from '../../../../services/i18n/messages/wizard';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import { Spinner } from '../Spinner';
import { Stepper } from '../Stepper';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';
import type { WizardControls, WizardStep } from './types';
import { useWizardControls } from './useWizardControls';

export type { WizardControls, WizardStep };

/**
 * Props of {@link Wizard}. Mirrors the web SDK `WizardProps`.
 *
 * Platform divergences: `className` becomes `style`. The default labels come
 * from the `I18nProvider` catalog (`tempest.wizard.*`), or from the SDK table
 * of the extra `locale` prop (English for `en`/`en-*`, PT-BR otherwise). The
 * native `Button` has no `loading` prop, so a pending gate disables Next and
 * shows a `Spinner` beside its label.
 */
export type WizardProps = {
  steps: WizardStep[];
  /** Controlled active index. */
  activeIndex?: number;
  /** Uncontrolled initial index. Default `0`. */
  defaultActiveIndex?: number;
  onStepChange?: (index: number, step: WizardStep) => void;
  /** Called when the last step passes validation. */
  onComplete?: () => void | Promise<void>;
  /** Label of the advance button. Default: `tempest.wizard.next`. */
  nextLabel?: string;
  /** Label of the back button. Default: `tempest.wizard.back`. */
  backLabel?: string;
  /** Label of the button on the last step. Default: `tempest.wizard.finish`. */
  finishLabel?: string;
  /** Suffix appended to an optional step's description. Default: `tempest.wizard.optional`. */
  optionalLabel?: string;
  /**
   * Allow pressing the indicator to jump. Default `false` — a wizard exists
   * because order matters, and a free jump skips the gates.
   */
  clickableSteps?: boolean;
  /** Replace the default button row. */
  renderActions?: (controls: WizardControls) => ReactNode;
  /** Language of the default labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * Multi-step flow: step indicator, one body at a time, and navigation that
 * respects per-step validation.
 *
 * Only the active step's body is mounted, so uncommitted input in a step you
 * leave is lost unless its state lives outside (a form provider, a store, a
 * parent `useState`).
 *
 * @example
 * <Wizard
 *   steps={[
 *     { id: 'dados', label: 'Dados', validate: () => form.trigger(), content: <Fields /> },
 *     { id: 'revisao', label: 'Revisão', content: <Review /> },
 *   ]}
 *   onComplete={submit}
 * />
 */
export function Wizard({
  steps,
  activeIndex,
  defaultActiveIndex = 0,
  onStepChange,
  onComplete,
  nextLabel,
  backLabel,
  finishLabel,
  optionalLabel,
  clickableSteps = false,
  renderActions,
  locale,
  style,
}: WizardProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(WIZARD_MESSAGES, locale);
  const controls = useWizardControls({
    steps,
    activeIndex,
    defaultActiveIndex,
    onStepChange,
    onComplete,
  });
  const { step, validating, isFirst, isLast } = controls;
  const optionalSuffix = optionalLabel ?? text.t('tempest.wizard.optional');
  const indicatorSteps = steps.map((item) => ({
    label: item.label,
    description: item.optional
      ? `${item.description ?? ''} ${optionalSuffix}`.trim()
      : item.description,
  }));

  return (
    <View style={[styles.wizard, style]}>
      <Stepper
        steps={indicatorSteps}
        current={controls.activeIndex}
        onStepClick={clickableSteps ? (index) => void controls.goTo(index) : undefined}
      />
      <View role="group" accessibilityLabel={step.label} style={styles.body}>
        {renderTextChildren(
          typeof step.content === 'function' ? step.content(controls) : step.content,
          (text) => (
            <ThemedText>{text}</ThemedText>
          )
        )}
      </View>
      {renderActions ? (
        renderTextChildren(renderActions(controls), (text) => (
          <ThemedText>{text}</ThemedText>
        ))
      ) : (
        <View style={styles.actions}>
          <Button
            variant="secondary"
            label={backLabel ?? text.t('tempest.wizard.back')}
            onPress={controls.back}
            disabled={isFirst || validating}
          />
          <Button
            label={isLast ? (finishLabel ?? text.t('tempest.wizard.finish')) : (nextLabel ?? text.t('tempest.wizard.next'))}
            onPress={() => void controls.next()}
            disabled={validating}
            aria-busy={Platform.OS === 'web' ? validating : undefined}
            accessibilityState={{ disabled: validating, busy: validating }}
            leftIcon={validating ? <Spinner size="sm" /> : undefined}
          />
        </View>
      )}
    </View>
  );
}
