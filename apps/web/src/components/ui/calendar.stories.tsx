import { type ComponentProps, useEffect, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, waitFor } from 'storybook/test';

import { acquisitionDateSchema } from '@/types/form.schema';

import preview from '../../../.storybook/preview';
import { Calendar } from './calendar';

// Inline Docs and test previews can render with fixed args.
function CalendarPreview({ value, onValueChange }: ComponentProps<typeof Calendar>) {
  const [selected, setSelected] = useState(value);
  useEffect(() => setSelected(value), [value]);

  return (
    <Calendar
      value={selected}
      onValueChange={(date) => {
        setSelected(date);
        onValueChange(date);
      }}
    />
  );
}

const meta = preview.meta({
  component: Calendar,
  render: function ControlledCalendar(args) {
    const [, updateArgs] = useArgs<typeof args>();
    const date = acquisitionDateSchema.safeParse(args.value);
    return (
      <CalendarPreview
        value={date.success ? date.data : null}
        onValueChange={(date) => {
          updateArgs({ value: date });
          args.onValueChange(date);
        }}
      />
    );
  },
  parameters: { layout: 'centered' },
  args: { value: '2020-02-20', onValueChange: fn() },
});

export const Day = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /February 29.*2020/ }));
    await expect(args.onValueChange).toHaveBeenCalledWith('2020-02-29');
    await expect(await canvas.findByRole('button', { name: /February 29.*2020, selected/ })).toBeVisible();
  },
});

export const Months = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'February' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'February', pressed: true })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('button', { name: 'May' })).toHaveFocus();
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
});

export const Years = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: '2020' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Previous 12 years' }));
    await expect(canvas.getByRole('button', { name: '2008' })).toBeVisible();
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
});

export const HistoricalPurchase = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: '2020' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: '2020', pressed: true })).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Previous 12 years' }));
    await userEvent.click(canvas.getByRole('button', { name: '2008' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'February', pressed: true })).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: /March 7.*2008/ }));
    await expect(args.onValueChange).toHaveBeenCalledTimes(1);
    await expect(args.onValueChange).toHaveBeenCalledWith('2008-03-07');
  },
});

export const Earliest = meta.story({
  args: { value: '1900-01-01' },
  play: async ({ canvas, userEvent, args }) => {
    const previous = canvas.getByRole('button', { name: 'Previous month' });
    const next = canvas.getByRole('button', { name: 'Next month' });
    await userEvent.click(next);
    previous.focus();
    await userEvent.keyboard('{Enter}');
    await expect(previous).toBeDisabled();
    await waitFor(() => expect(next).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: '1900' }));
    await expect(canvas.getByRole('button', { name: 'Previous 12 years' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Back to calendar' }));
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
});

export const Empty = meta.story({
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const previous = canvas.getByRole('button', { name: 'Previous month' });
    const next = canvas.getByRole('button', { name: 'Next month' });
    await userEvent.click(previous);
    next.focus();
    await userEvent.keyboard('{Enter}');
    await expect(next).toBeDisabled();
    await waitFor(() => expect(previous).toHaveFocus());
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
});

export const TodayFromPast = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Today' }));
    await expect(args.onValueChange).toHaveBeenCalledWith(new Date().toISOString().slice(0, 10));
    await expect(await canvas.findByRole('button', { name: /^Today, .*selected$/ })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null);
  },
});
