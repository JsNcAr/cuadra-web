import { fireEvent, render, screen } from '@testing-library/react';
import { NO_FILTERS } from '../../data/filters';
import { Budget } from './Budget';

it('shows the price while the slider moves, and applies it after a pause', () => {
  vi.useFakeTimers();
  const onChange = vi.fn();
  render(
    <Budget
      operation="rent"
      filters={NO_FILTERS}
      onChange={onChange}
      histogram={{ from: 1_000_000, to: 11_000_000, bins: [1] }}
    />,
  );
  fireEvent.change(screen.getByRole('slider'), { target: { value: '20' } });
  expect(screen.getByRole('group').textContent).toContain('3.000.000');
  expect(screen.getByRole('spinbutton', { name: 'Hasta' })).toHaveValue(3_000_000);
  expect(onChange).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(onChange).toHaveBeenCalledWith({ max: 3_000_000 });
  vi.useRealTimers();
});
