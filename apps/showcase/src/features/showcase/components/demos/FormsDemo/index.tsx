import { useState } from 'react';

import {
  CPFInput,
  FormField,
  FormProvider,
  MoneyInput,
  useForm,
} from 'tempest-react-native-sdk/forms';
import {
  Button,
  Form,
  FormActions,
  FormSection,
  Input,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';

const ITEM = findShowcaseItem('forms')!;

type SignupValues = { name: string; cpf: string; price: number };

export function FormsDemo() {
  const form = useForm<SignupValues>({ mode: 'onTouched', defaultValues: { name: '', cpf: '', price: 0 } });
  const [submitted, setSubmitted] = useState<string | null>(null);

  const controls = (
    <Button size="sm" variant="ghost" label="Resetar" onPress={() => form.reset()} />
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <FormProvider {...form}>
        <Form>
          <FormSection title="Cadastro" description="useForm + FormField com regras">
            <FormField name="name" label="Nome" required rules={{ required: 'Informe o nome', minLength: { value: 3, message: 'Mínimo 3 letras' } }}>
              <Input placeholder="Seu nome" />
            </FormField>
            <FormField name="cpf" label="CPF" rules={{ validate: (value) => String(value).length === 14 || 'CPF incompleto' }}>
              <CPFInput placeholder="000.000.000-00" />
            </FormField>
            <FormField name="price" label="Valor" helperText="Digite os centavos">
              <MoneyInput />
            </FormField>
          </FormSection>
          <FormActions>
            <Button
              label="Enviar"
              disabled={form.formState.isSubmitting}
              onPress={form.handleSubmit((values) => setSubmitted(JSON.stringify(values)))}
            />
          </FormActions>
          {submitted ? <ThemedText type="code">{submitted}</ThemedText> : null}
        </Form>
      </FormProvider>
    </PlaygroundFrame>
  );
}
