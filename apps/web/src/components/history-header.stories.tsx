import { type ComponentProps, useEffect, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';

import preview from '../../.storybook/preview';
import { HistoryHeader } from './history-header';

// Inline Docs examples outside the primary canvas render with fixed args.
function HeaderPreview({ range, onRangeChange }: ComponentProps<typeof HistoryHeader>) {
  const [selected, setSelected] = useState(range);
  useEffect(() => setSelected(range), [range]);

  return (
    <HistoryHeader
      range={selected}
      onRangeChange={(value) => {
        setSelected(value);
        onRangeChange(value);
      }}
    />
  );
}

const meta = preview.meta({
  component: HistoryHeader,
  argTypes: { range: { control: 'select', options: ['30D', '1Y', 'ALL'] } },
  args: { range: '30D', onRangeChange: fn() },
  render: function Interactive(args) {
    const [, updateArgs] = useArgs<typeof args>();
    return (
      <HeaderPreview
        range={args.range}
        onRangeChange={(value) => {
          updateArgs({ range: value });
          args.onRangeChange(value);
        }}
      />
    );
  },
});

export const ThirtyDays = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Historical stack value', level: 2 })).toBeVisible();
    await expect(canvas.getByRole('group', { name: 'Chart range' })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: '30D' })).toBeChecked();
  },
});

export const OneYear = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('radio', { name: '30D' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    const year = canvas.getByRole('radio', { name: '1Y' });
    await expect(year).toHaveFocus();
    await expect(year).toBeChecked();
    await expect(args.onRangeChange).toHaveBeenCalledWith('1Y');
  },
});

export const All = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('All'));
    await expect(canvas.getByRole('radio', { name: 'All' })).toBeChecked();
    await expect(args.onRangeChange).toHaveBeenCalledWith('ALL');
  },
});
