import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from '../SegmentedControl';

const OPTIONS = [
  { value: 'list', label: 'Lista' },
  { value: 'grid', label: 'Grade', disabled: true },
  { value: 'map', label: 'Mapa' },
];

describe('SegmentedControl', () => {
  it('names the group with aria-label', async () => {
    await render(
      <SegmentedControl aria-label="Visualização" options={OPTIONS} value="list" onChange={jest.fn()} />
    );
    expect(screen.getByLabelText('Visualização').props.accessibilityRole).toBe('tablist');
  });

  it('disables a single option without blocking the others', async () => {
    const onChange = jest.fn();
    await render(<SegmentedControl options={OPTIONS} value="list" onChange={onChange} />);
    const grid = screen.getByRole('tab', { name: 'Grade' });
    expect(grid.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByRole('tab', { name: 'Mapa' }).props.accessibilityState).toMatchObject({ disabled: false });
    await fireEvent.press(grid);
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Mapa' }));
    expect(onChange).toHaveBeenCalledWith('map');
  });
});
