import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Icon } from '../../../shared/components/ui/Icon';
import { IconProvider } from '../IconProvider';
import { isIconName, validateIconName } from '../names';
import { peekIcon, registeredIconNames, registerIcons, resetRegisteredIcons } from '../registry';
import type { IconComponent } from '../types';

const Angry: IconComponent = () => <Text testID="angry-glyph">angry</Text>;

describe('icon registry lookup symmetry', () => {
  afterEach(() => resetRegisteredIcons());

  it('renders an icon registered under a deprecated alias', async () => {
    registerIcons({ angry: Angry });
    await render(<Icon name="angry" />);
    expect(screen.getByTestId('angry-glyph')).toBeTruthy();
  });

  it('stores registered keys in canonical form', () => {
    registerIcons({ ' Face_Angry ': Angry });
    expect(peekIcon('face-angry')).toBe(Angry);
    expect(registeredIconNames()).toEqual(['face-angry']);
  });

  it('renders an alias key given to the IconProvider registry', async () => {
    await render(
      <IconProvider registry={{ angry: Angry }}>
        <Icon name="face-angry" />
      </IconProvider>
    );
    expect(screen.getByTestId('angry-glyph')).toBeTruthy();
  });

  it('accepts aliases of known slugs in isIconName', () => {
    registerIcons({ 'face-angry': Angry });
    expect(isIconName('angry')).toBe(true);
    expect(isIconName('alert-circle')).toBe(true);
  });

  it('checks a scoped registry in isIconName and validateIconName', () => {
    expect(isIconName('rocket')).toBe(false);
    expect(isIconName('rocket', { Rocket: Angry })).toBe(true);
    expect(validateIconName('Rocket', 'x')).toBe('x');
    expect(validateIconName('Rocket', 'x', { rocket: Angry })).toBeUndefined();
  });
});
