import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  CodeBlock,
  CopyButton,
  Input,
  Markdown,
  QRCode,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('content-display')!;

const SNIPPET = `import { QRCode } from 'tempest-react-native-sdk/ui';

export function Convite({ url }: { url: string }) {
  return <QRCode value={url} level="H" size={200} />;
}`;

const MARKDOWN = `## Notas da versão

Agora com **gráficos**, _Kanban_ e ~~nada de~~ dependências novas.

- Links seguros: [documentação](https://docs.expo.dev)
- \`javascript:\` vira texto: [clique](javascript:alert(1))

| Recurso | Plataformas |
| :-- | --: |
| QRCode | 3 |
| Markdown | 3 |`;

/** Showcase for QRCode, CopyButton, CodeBlock and Markdown. */
export function ContentDemo() {
  const styles = useStyles(createStyles);
  const [payload, setPayload] = useState('https://tempest.dev/convite/abc123');

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Conteúdo do QR
      </ThemedText>
      <Input value={payload} onChangeText={setPayload} autoCapitalize="none" />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.row}>
          <QRCode value={payload || ' '} size={160} />
          <CopyButton value={payload} locale="pt-BR" />
        </View>
        <CodeBlock code={SNIPPET} language="tsx" filename="Convite.tsx" showLineNumbers highlightLines={[4]} />
        <Markdown source={MARKDOWN} />
      </View>
    </PlaygroundFrame>
  );
}
