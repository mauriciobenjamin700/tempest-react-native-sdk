import { fireEvent, render } from '@testing-library/react-native';

import { ErrorText } from '../index';

describe('Text input primitives', () => {
  describe('ErrorText', () => {
    test('renders an alert with the message', async () => {
      const { getByText } = await render(<ErrorText>Campo inválido</ErrorText>);

      const node = getByText('Campo inválido');
      expect(node.props.accessibilityRole).toBe('alert');
      expect(node.props.accessibilityLiveRegion).toBe('polite');
    });

    test.each([undefined, null, false, ''])(
      'renders nothing for empty children (%p)',
      async (empty) => {
        const { toJSON } = await render(<ErrorText>{empty}</ErrorText>);
        expect(toJSON()).toBeNull();
      }
    );
  });
});
