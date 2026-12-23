import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { Alert } from '../Alert';
import { Banner } from '../Banner';
import { Progress } from '../Progress';
import { Tag } from '../Tag';

type Tone = 'danger' | 'error';

const cases: [name: string, ui: (variant: Tone) => ReactElement][] = [
  ['Alert soft', (variant) => <Alert variant={variant} title="Falha" description="Tente de novo." />],
  ['Alert solid', (variant) => <Alert variant={variant} appearance="solid" title="Falha" />],
  ['Alert outline', (variant) => <Alert variant={variant} appearance="outline" title="Falha" />],
  ['Banner', (variant) => <Banner variant={variant} title="Falha">Sem conexão</Banner>],
  ['Tag', (variant) => <Tag variant={variant} onRemove={jest.fn()}>Vencido</Tag>],
  ['Progress', (variant) => <Progress variant={variant} value={40} showLabel />],
];

describe("'error' as an alias of 'danger'", () => {
  it.each(cases)('%s paints the same as danger', async (_name, ui) => {
    const danger = JSON.stringify((await render(ui('danger'))).toJSON());
    const error = JSON.stringify((await render(ui('error'))).toJSON());
    expect(error).toBe(danger);
  });
});
