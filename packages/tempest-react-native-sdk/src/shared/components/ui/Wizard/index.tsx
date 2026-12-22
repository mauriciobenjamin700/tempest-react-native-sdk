import type { ReactNode } from 'react';
import { Platform, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { type TempestLocale, useTempestLocale } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import { pickMessages } from '../internal/messages';
import { Spinner } from '../Spinner';
import { Stepper } from '../Stepper';
import { WIZARD_MESSAGES } from './messages';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';
import type { WizardControls, WizardStep } from './types';
import { useWizardControls } from './useWizardControls';

export type { WizardControls, WizardStep };

/**
 * Props of {@link Wizard}. Mirrors the web SDK `WizardProps`.
 *
 * Platform divergences: `className` becomes `style`. The default labels come
 * from the SDK table picked by the extra `locale` prop (English for
 * `en`/`en-*`, PT-BR otherwise), else by the `I18nProvider` locale. The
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
  /** Label of the advance button. Default "Avançar" / "Next". */
  nextLabel?: string;
  /** Label of the back button. Default "Voltar" / "Back". */
  backLabel?: string;
  /** Label of the button on the last step. Default "Concluir" / "Finish". */
  finishLabel?: string;
  /** Suffix appended to an optional step's description. Default "(opcional)" / "(optional)". */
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
  locale: localeProp,
  style,
}: WizardProps) {
  const styles = useStyles(createStyles);
  const locale = useTempestLocale(localeProp);
  const text = pickMessages(WIZARD_MESSAGES, locale);
  const controls = useWizardControls({
    steps,
    activeIndex,
    defaultActiveIndex,
    onStepChange,
    onComplete,
  });
  const { step, validating, isFirst, isLast } = controls;
  const optionalSuffix = optionalLabel ?? text.optional;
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
            label={backLabel ?? text.back}
            onPress={controls.back}
            disabled={isFirst || validating}
          />
          <Button
            label={isLast ? (finishLabel ?? text.finish) : (nextLabel ?? text.next)}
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
