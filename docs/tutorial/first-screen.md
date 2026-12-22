# Primeira tela com /ui

Até aqui você desenhou tudo com `View`, `Text` e `Pressable`. Agora entra o **design
system** do SDK, em `tempest-react-native-sdk/ui`: componentes prontos, acessíveis e que
já seguem o tema. Com eles você transforma a tela inicial numa lista de tarefas de verdade. ✅

O `/ui` não pede nenhuma peer além das obrigatórias que você já instalou. Os componentes
que dependem de módulos nativos mais pesados (players de áudio e vídeo, upload de arquivo,
recorte de imagem) ficam em `/media`, com as próprias peers; veja
[Instalação](../installation.md#peer-dependencies-opcionais).

## A tela de tarefas

Substitua `src/app/index.tsx`:

```tsx title="src/app/index.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStyles, type AppTheme } from 'tempest-react-native-sdk';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ListSection,
  ListTile,
  ThemedText,
  useToast,
} from 'tempest-react-native-sdk/ui';

type Task = { id: string; title: string; done: boolean };

export default function TasksScreen() {
  const styles = useStyles(createStyles);
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);

  function addTask() {
    const trimmed = title.trim();
    if (!trimmed) return;
    setTasks((current) => [...current, { id: String(Date.now()), title: trimmed, done: false }]);
    setTitle('');
    toast.success('Tarefa criada!');
  }

  function toggleTask(id: string) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ThemedText type="title">Minhas tarefas</ThemedText>

      <Card variant="outlined">
        <View style={styles.form}>
          <Input
            label="Nova tarefa"
            placeholder="Comprar pão"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={addTask}
            returnKeyType="done"
          />
          <Button label="Adicionar" onPress={addTask} disabled={!title.trim()} />
        </View>
      </Card>

      {tasks.length === 0 ? (
        <EmptyState title="Nenhuma tarefa" description="Crie a primeira no campo acima." />
      ) : (
        <ListSection title={`${tasks.length} tarefa(s)`}>
          {tasks.map((task) => (
            <ListTile
              key={task.id}
              title={task.title}
              onPress={() => toggleTask(task.id)}
              rightSlot={
                <Badge
                  label={task.done ? 'Feita' : 'Pendente'}
                  variant={task.done ? 'success' : 'neutral'}
                />
              }
            />
          ))}
        </ListSection>
      )}
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      backgroundColor: theme.colors.background,
    },
    form: { gap: theme.spacing.md },
  });
```

## Peça por peça

`ThemedText`
:   Texto com as cores e a tipografia do tema. `type` escolhe o estilo: `title`,
    `subtitle`, `heading`, `default`, `small`, `caption`, `link`...

`Card`
:   Superfície agrupada. `variant` é `elevated` (padrão), `subtle` ou `outlined`;
    `padding` vai de `none` a `lg`.

`Input`
:   Campo de texto com `label`, `helperText`, `error`, `required` e ícones
    (`leftIcon`/`rightIcon`). Aceita todas as props do `TextInput`, então `value` +
    `onChangeText` funcionam como você já conhece.

`Button`
:   `label` obrigatório, `variant` (`primary`, `secondary`, `ghost`), `size` (`sm`, `md`,
    `lg`) e `leftIcon`. Recebe as props do `Pressable`, como `onPress` e `disabled`.

`ListSection` e `ListTile`
:   Lista no estilo de configurações do sistema. O `ListTile` tem `title`, `subtitle`,
    `value`, `leftSlot`, `rightSlot`, `showChevron` e `onPress`.

`Badge`
:   Etiqueta de status com `tone`: `neutral`, `accent`, `success`, `warning` ou `danger`.

`EmptyState`
:   O que mostrar quando não há nada: `title`, `description` e, se quiser, um botão
    (`actionLabel` + `onAction`).

`useToast`
:   Mostra mensagens rápidas: `toast.success(...)`, `toast.error(...)`,
    `toast.warning(...)`, `toast.info(...)`. Funciona em qualquer tela porque o
    `AppProviders` já montou o `ToastProvider`.

!!! tip "Componentes sem ícone acoplado"
    Os componentes recebem ícones como `ReactNode` (`leftIcon`, `leftSlot`, `icon`): use a
    biblioteca de ícones que quiser.

??? note "Veja todos os componentes"
    A lista completa do `/ui` está na [Referência](../reference/subpaths.md#tempest-react-native-sdkui).
    O app de showcase do repositório (`apps/showcase`) mostra cada um rodando.

!!! check "Funcionou?"
    Digite uma tarefa, toque em **Adicionar**: ela aparece na lista e um toast confirma.
    Toque na tarefa para alternar entre "Pendente" e "Feita".

## Recap

- Os componentes visuais vêm de `tempest-react-native-sdk/ui`.
- O `/ui` funciona só com as peers obrigatórias.
- `ThemedText`, `Card`, `Input`, `Button`, `ListSection`/`ListTile`, `Badge`,
  `EmptyState` e `useToast` cobrem a maior parte de uma tela comum.

As tarefas ainda somem quando o app fecha, e a tela usa `SafeAreaView` na mão. Na próxima
página você organiza o app em abas com `AppTabs` e `ScreenLayout`: [Abas e layouts](layouts.md).
