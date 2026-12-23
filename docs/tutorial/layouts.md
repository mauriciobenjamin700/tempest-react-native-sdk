# Abas e layouts

Um app de verdade tem mais de uma tela. Nesta página você ganha uma barra de abas com
`AppTabs` e troca o `SafeAreaView` manual pelo `ScreenLayout`, os dois de
`tempest-react-native-sdk/layouts`. 🧭

O `/layouts` não pede nenhuma peer além das obrigatórias.

## A nova estrutura de rotas

No Expo Router, uma pasta entre parênteses é um **grupo**: organiza as rotas sem entrar na
URL. Você vai ter:

```text
src/app/
├── _layout.tsx          # layout raiz (já existe)
└── (tabs)/
    ├── _layout.tsx      # a barra de abas
    ├── index.tsx        # aba "Tarefas" (a tela da página anterior)
    └── settings.tsx     # aba "Ajustes"
```

**Mova** `src/app/index.tsx` para `src/app/(tabs)/index.tsx` e crie os outros dois arquivos.

## A barra de abas

```tsx title="src/app/(tabs)/_layout.tsx"
import { Text } from 'react-native';

import { AppTabs, type AppTabItem } from 'tempest-react-native-sdk/layouts';

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/',
    label: 'Tarefas',
    renderIcon: ({ color, size }) => <Text style={{ color, fontSize: size }}>☑</Text>,
  },
  {
    name: 'settings',
    href: '/settings',
    label: 'Ajustes',
    renderIcon: ({ color, size }) => <Text style={{ color, fontSize: size }}>☰</Text>,
  },
];

export default function TabsLayout() {
  return <AppTabs tabs={TABS} brandName="Tarefas" />;
}
```

Cada item de `tabs` tem:

- `name`: o nome da rota **dentro** do grupo (`index`, `settings`).
- `href`: para onde a aba leva.
- `label`: o texto da aba.
- `renderIcon`: uma função que recebe `{ color, size, focused }` e devolve o ícone. Aqui
  usamos caracteres de texto para não adicionar dependência; troque pela biblioteca de
  ícones que preferir.

O mesmo `_layout.tsx` serve todas as plataformas: no Android e no iOS o `AppTabs` desenha
uma barra flutuante em formato de pílula embaixo; na web, um cabeçalho no topo com as abas.
`brandName` (e `webHeaderRight`, para ações extras) só aparecem no cabeçalho web.

## A tela com `ScreenLayout`

Atualize a aba de tarefas. A única mudança em relação à página anterior é o contêiner:

```tsx title="src/app/(tabs)/index.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useStyles, type AppTheme } from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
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
    <ScreenLayout edges={['top', 'left', 'right']}>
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
    </ScreenLayout>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    form: { gap: theme.spacing.md },
  });
```

O `ScreenLayout` cuida do que toda tela repete:

- **Safe area** nas bordas de `edges` (padrão: as quatro). Numa aba, deixe a borda de baixo
  de fora: quem cuida dela é a barra de abas.
- **Rolagem**: `scrollable` é `true` por padrão (com `keyboardShouldPersistTaps="handled"`,
  para tocar em botões com o teclado aberto).
- **Espaçamento**: `padded` (padrão `true`) aplica o padding do tema e um `gap` entre os
  filhos. Por isso o estilo `screen` da página anterior sumiu.
- **Largura máxima** do conteúdo, centralizado, para tablets e web.
- **Fundo** na cor `background` do tema.

## A aba de ajustes

Por enquanto, só um esqueleto. Você vai preenchê-la em
[Preferências e storage](preferences.md):

```tsx title="src/app/(tabs)/settings.tsx"
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export default function SettingsScreen() {
  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Ajustes</ThemedText>
      <ThemedText>Em breve.</ThemedText>
    </ScreenLayout>
  );
}
```

??? tip "Uma tela de carregamento para o boot: `BootScreen`"
    O `/layouts` também exporta `BootScreen`, uma tela cheia com o fundo do tema e um
    indicador de carregamento. Você vai usá-la em [Preferências e storage](preferences.md)
    para esperar as preferências salvas serem lidas.

!!! check "Funcionou?"
    A barra de abas aparece; alternar entre **Tarefas** e **Ajustes** troca a tela, e
    tudo segue o tema claro/escuro.

## Recap

- Um grupo `(tabs)` com `_layout.tsx` usando `AppTabs` cria a navegação por abas.
- `AppTabItem` = `name` + `href` + `label` + `renderIcon`.
- `ScreenLayout` resolve safe area, rolagem, padding, largura máxima e fundo.

Próximo: buscar as tarefas de uma API com [Dados com /http e /query](data.md). 🌐
