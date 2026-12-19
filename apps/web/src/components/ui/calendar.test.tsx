import '../../../test/setup-dom';
import { expect, mock, setSystemTime, test } from 'bun:test';

import { fireEvent, render, waitFor } from '@testing-library/react';

import { Calendar } from './calendar';

test('a parent can change or clear the selected date without emitting a user selection', () => {
  const onValueChange = mock();
  const calendar = render(<Calendar value="2020-02-20" onValueChange={onValueChange} />);
  try {
    calendar.rerender(<Calendar value="2008-03-07" onValueChange={onValueChange} />);
    expect(calendar.queryByRole('button', { name: /March 7, 2008, selected/ })).not.toBeNull();
    calendar.rerender(<Calendar value={null} onValueChange={onValueChange} />);
    expect(calendar.queryByRole('button', { name: /selected/ })).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  } finally {
    calendar.unmount();
  }
});

test('an open calendar enables the next month at midnight UTC', async () => {
  setSystemTime(new Date('2026-11-30T23:59:59.900Z'));
  const onValueChange = mock();
  const calendar = render(<Calendar value={null} onValueChange={onValueChange} />);
  try {
    const next = calendar.getByRole('button', { name: 'Next month' });
    expect(next.hasAttribute('disabled')).toBe(true);
    setSystemTime(new Date('2026-12-01T00:00:00Z'));
    await waitFor(() => expect(next.hasAttribute('disabled')).toBe(false));
    expect(calendar.queryByRole('button', { name: /^Today, / })).toBeNull();
    fireEvent.click(next);
    expect(calendar.queryByRole('button', { name: /^Today, Tuesday, December 1, 2026/ })).not.toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  } finally {
    calendar.unmount();
    setSystemTime();
  }
});
