import '../../../test/setup-dom';
import { expect, mock, test } from 'bun:test';

import { fireEvent, render } from '@testing-library/react';

import { DatePicker } from './date-picker';

test('re-enabling a disabled picker leaves the calendar closed', () => {
  const props = { value: '', onValueChange: mock() };
  const picker = render(<DatePicker {...props} />);
  try {
    const trigger = picker.getByRole('button');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    picker.rerender(<DatePicker {...props} disabled />);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    picker.rerender(<DatePicker {...props} />);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  } finally {
    picker.unmount();
  }
});

test('moving through the trigger and out in one frame reports one blur', async () => {
  const onBlur = mock();
  const picker = render(
    <>
      <DatePicker value="" onValueChange={mock()} onBlur={onBlur} />
      <button type="button">Next</button>
    </>,
  );
  try {
    picker.getByRole('textbox').focus();
    picker.getByRole('button', { name: 'Choose date' }).focus();
    picker.getByRole('button', { name: 'Next' }).focus();
    await new Promise(requestAnimationFrame);
    expect(onBlur).toHaveBeenCalledTimes(1);
  } finally {
    picker.unmount();
  }
});

test('a reset in the same frame as blur leaves the field untouched', async () => {
  let touched = false;
  const picker = render(
    <>
      <DatePicker value="" onValueChange={mock()} onBlur={() => (touched = true)} />
      <button type="button" onClick={() => (touched = false)}>
        Reset
      </button>
    </>,
  );
  try {
    picker.getByRole('textbox').focus();
    const reset = picker.getByRole('button', { name: 'Reset' });
    reset.focus();
    fireEvent.click(reset);
    await new Promise(requestAnimationFrame);
    expect(touched).toBe(false);
  } finally {
    picker.unmount();
  }
});
