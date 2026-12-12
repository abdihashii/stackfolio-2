import { expect } from 'storybook/test';

import type { HistoryResponse } from '@/types/inventory.types';

import preview from '../../.storybook/preview';
import { Chart } from './chart';

const meta = preview.meta({ component: Chart });

function day(index: number, totalValue: number | null, costBasis: string | null): HistoryResponse['points'][number] {
  const timestamp = Date.UTC(2026, 9, 12 + index);
  return {
    date: new Date(timestamp).toISOString().slice(0, 10),
    totalValue,
    costBasis,
    quoteTimestamps: totalValue === null ? {} : { silver: timestamp / 1000 },
  };
}

export const Daily = meta.story({
  args: {
    points: [
      570, 570, 625, 570, 570, 625, 570, 570, 920, 920, 865, 920, 920, 920, 865, 920, 920, 980, 920, 920, 920, 6870,
      6810, 6930, 8310, 8250, 8370, 8310, 8397.27,
    ].map((value, i) => day(i, value, i < 8 ? '400' : i < 21 ? '700' : i < 24 ? '6200' : '8000')),
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    await expect(canvas.getByRole('list', { name: 'Chart legend' })).toBeVisible();
    await expect(await canvas.findByText('$9k')).toBeVisible();
    await userEvent.tab();
    await expect(chart).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(await canvas.findByText('2026-10-13')).toBeVisible();
    await userEvent.tab();
  },
});

export const IndependentGaps = meta.story({
  args: {
    points: [
      day(0, 120, null),
      day(1, 130, '110'),
      day(2, null, '110'),
      day(3, 150, null),
      day(4, null, '135'),
      day(5, 145, null),
      day(6, 0, '0'),
    ],
  },
});

export const SingleDay = meta.story({ args: { points: [day(0, 42, null)] } });

export const MultiYear = meta.story({
  args: {
    points: Array.from({ length: 731 }, (_, i) =>
      day(i, 12000 + i * 8 + 450 * Math.sin(i / 30), i < 400 ? '11000' : '14200'),
    ),
  },
});
