import { expect, fireEvent, fn, waitFor } from 'storybook/test';

import type { HistoryResponse } from '@/types/inventory.types';

import preview from '../../.storybook/preview';
import { Chart } from './chart';

const meta = preview.meta({ component: Chart });

async function expectReservedSpace(container: HTMLElement) {
  const legend = container.querySelector('ul')!;
  const height = legend.parentElement!.getBoundingClientRect().height;
  await expect(height).toBe(212 + 16 + legend.getBoundingClientRect().height);
}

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
  play: async ({ canvas, canvasElement, userEvent }) => {
    const chart = await canvas.findByRole('application');
    await expectReservedSpace(canvasElement);
    await expect(canvas.getByRole('list', { name: 'Chart legend' })).toBeVisible();
    await expect(await canvas.findByText('$9k')).toBeVisible();
    await userEvent.tab();
    await expect(chart).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(await canvas.findByText('13 Oct 2026 UTC')).toBeVisible();
    const status = canvas.getByRole('status');
    await expect(status).toHaveTextContent('Stack value $570.00');
    await expect(status).toHaveTextContent('Cost basis $400.00');
    await userEvent.keyboard('{Escape}');
    await expect(chart).toHaveFocus();
    await expect(status).toBeEmptyDOMElement();
    await userEvent.keyboard('{ArrowRight}');
    await expect(status).not.toBeEmptyDOMElement();
    await userEvent.tab();
    await expect(status).toBeEmptyDOMElement();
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
  play: async ({ canvas, userEvent }) => {
    const chart = canvas.getByRole('application');
    const status = canvas.getByRole('status');
    const first = await canvas.findByText('Oct 12');
    const { right, top, left } = chart.getBoundingClientRect();
    const axis = { clientX: left + 2, clientY: top + 100 };
    await userEvent.pointer({ target: chart, coords: axis, keys: '[MouseLeft]' });
    await expect(status).toBeEmptyDOMElement();

    const last = { clientX: right - 12, clientY: top + 100 };
    await fireEvent.pointerMove(chart, { ...last, pointerType: 'mouse' });
    await expect(status).toHaveTextContent('18 Oct 2026 UTC');
    const tap = { clientX: first.getBoundingClientRect().left + 2, clientY: top + 50 };
    const target = chart.ownerDocument.elementFromPoint(tap.clientX, tap.clientY)!;
    await fireEvent.pointerUp(target, { ...tap, pointerType: 'touch' });
    await expect(status).toHaveTextContent('12 Oct 2026 UTC');
    await fireEvent.pointerMove(chart, { ...last, pointerType: 'mouse' });
    await expect(status).toHaveTextContent('18 Oct 2026 UTC');
    await fireEvent.pointerMove(chart, {
      ...last,
      clientX: first.getBoundingClientRect().left + 2,
      pointerType: 'mouse',
    });
    await expect(status).toHaveTextContent('12 Oct 2026 UTC');
    await fireEvent.pointerOut(chart, { pointerType: 'mouse', relatedTarget: status });
    await expect(status).toHaveTextContent('12 Oct 2026 UTC');
    await fireEvent.pointerOut(status, { pointerType: 'mouse' });
    await expect(status).toBeEmptyDOMElement();
  },
});

export const SingleDay = meta.story({
  args: { points: [day(0, 42, null)] },
  play: async ({ canvas, userEvent }) => {
    const chart = canvas.getByRole('application');
    const status = canvas.getByRole('status');
    await canvas.findByText('Oct 12');
    const { left, top, width, height } = chart.getBoundingClientRect();
    const center = { clientX: left + width / 2, clientY: top + height / 2 };
    await fireEvent.pointerMove(chart, { ...center, pointerType: 'mouse' });
    await expect(status).toHaveTextContent('Stack value $42.00');
    await fireEvent.pointerOut(chart, { pointerType: 'mouse' });
    await expect(status).toBeEmptyDOMElement();
    await fireEvent.pointerUp(chart, { ...center, pointerType: 'touch' });
    await fireEvent.pointerOut(chart, { pointerType: 'touch' });
    await expect(status).toHaveTextContent('Cost basis Unavailable');
    const legend = canvas.getByRole('list', { name: 'Chart legend' });
    await fireEvent.pointerDown(legend, { pointerType: 'touch' });
    await expect(status).toHaveTextContent('Cost basis Unavailable');
    await userEvent.click(legend);
    await expect(status).toBeEmptyDOMElement();
  },
});

export const MultiYear = meta.story({
  args: {
    points: Array.from({ length: 731 }, (_, i) =>
      day(i, 12000 + i * 8 + 450 * Math.sin(i / 30), i < 400 ? '11000' : '14200'),
    ),
  },
});

export const InspectGap = meta.story({
  args: { points: [day(0, 120, '110'), day(1, null, null), day(2, 0, '0')] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const status = canvas.getByRole('status');
    await userEvent.keyboard('{ArrowRight}');
    await expect(status).toHaveTextContent('13 Oct 2026 UTC');
    await expect(status).toHaveTextContent('Stack value Unavailable');
    await expect(status).toHaveTextContent('Cost basis Unavailable');
    await expect(status).toHaveTextContent('missing its total paid');
    await userEvent.keyboard('{ArrowRight}');
    await expect(status).toHaveTextContent('Stack value $0.00');
    await expect(status).toHaveTextContent('Cost basis $0.00');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(status).toHaveTextContent('13 Oct 2026 UTC');
  },
});

export const InlineInspection = meta.story({
  args: {
    points: [
      day(0, 420, '394'),
      { ...day(1, 1_234_567.89, null), quoteTimestamps: { gold: 1791763200, silver: 1791849600 } },
      day(2, null, '394'),
    ],
  },
  decorators: [
    (Story) => (
      <div className="w-[206px]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await document.fonts.ready;
    const legend = canvas.getByRole('list', { name: 'Chart legend' });
    const legendTop = () => legend.getBoundingClientRect().top;
    const closed = legendTop();
    await userEvent.tab();
    const open = legendTop();
    await expect(open).toBeGreaterThan(closed);
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('status')).toHaveTextContent('missing its total paid');
    await expect(legendTop()).toBe(open);
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('status')).toHaveTextContent('Stack value Unavailable');
    await expect(legendTop()).toBe(open);
    await userEvent.keyboard('{Escape}');
    await expect(legendTop()).toBe(closed);
  },
});

export const InspectQuotes = meta.story({
  args: {
    points: [
      {
        ...day(0, 8397.27, '8000'),
        quoteTimestamps: { gold: Date.UTC(2025, 9, 11) / 1000, silver: Date.UTC(2026, 9, 12) / 1000 },
      },
      day(1, 8400, '8000'),
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const status = canvas.getByRole('status');
    await expect(status).toHaveTextContent('Gold quote · 11 Oct 2025');
    await expect(status).toHaveTextContent('Silver quote · 12 Oct');
  },
});

export const NarrowPhone = meta.story({
  args: { points: [day(0, 420, '394'), day(1, 450, '394'), day(2, 430, '394')] },
  decorators: [
    (Story) => (
      <div data-testid="chart-container" className="w-[246px]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole('application');
    await canvas.findByText('$0');
    await waitFor(() => {
      const grid = chart.querySelector('.recharts-cartesian-grid-horizontal line')!.getBoundingClientRect();
      const labels = canvas.getAllByText(/^\$\d/);
      expect(labels.length).toBeGreaterThan(1);
      for (const label of labels) {
        const bounds = label.getBoundingClientRect();
        expect(bounds.left).toBeGreaterThanOrEqual(chart.getBoundingClientRect().left - 1);
        expect(grid.left - bounds.right).toBeGreaterThanOrEqual(8);
        expect(grid.left - bounds.right).toBeLessThanOrEqual(16);
      }
    });

    const container = canvas.getByTestId('chart-container');
    async function plotWidth(width: number) {
      container.style.width = `${width}px`;
      await waitFor(() => expect(chart.querySelector('svg')).toHaveAttribute('width', String(width)));
      return chart.querySelector('.recharts-cartesian-grid-horizontal line')!.getBoundingClientRect().width;
    }
    try {
      const before = await plotWidth(399);
      await expect(await plotWidth(400)).toBeGreaterThanOrEqual(before);
    } finally {
      container.style.removeProperty('width');
    }
  },
});

export const KeyboardAtBreakpoint = meta.story({
  args: { points: [day(0, 120, '110'), day(1, 150, '110'), day(2, 135, '110')] },
  decorators: [
    (Story) => (
      <div className="w-[520px]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    await canvas.findByText('Oct 13');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    const status = canvas.getByRole('status');
    async function expectMiddlePointVisible() {
      await expect(status).toHaveTextContent('13 Oct 2026 UTC');
      await waitFor(() => {
        const marker = chart.querySelector('.recharts-active-dot circle')!.getBoundingClientRect();
        expect(status.getBoundingClientRect().right).toBeLessThan(marker.left);
      });
    }

    await expectMiddlePointVisible();
    await userEvent.keyboard('{Escape}');
    const { left, top } = chart.getBoundingClientRect();
    // Just left of the card midpoint, the nearest date is still on the right.
    await fireEvent.pointerMove(chart, { clientX: left + 250, clientY: top + 80, pointerType: 'mouse' });
    await expectMiddlePointVisible();
  },
});

export const Loading = meta.story({
  args: { loading: true },
  play: async ({ canvas, canvasElement }) => {
    await expectReservedSpace(canvasElement);
    await expect(canvas.getByText('Loading history...')).toHaveAttribute('aria-live', 'polite');
    await expect(canvas.queryByRole('list', { name: 'Chart legend' })).toBeNull();
  },
});

export const Empty = meta.story({
  args: { points: [] },
  play: async ({ canvas, canvasElement }) => {
    await expectReservedSpace(canvasElement);
    await expect(canvas.getByText('No history yet')).toBeVisible();
  },
});

export const Unavailable = meta.story({
  args: { points: [day(0, null, null), day(1, null, null)] },
  play: async ({ canvas, canvasElement }) => {
    await expectReservedSpace(canvasElement);
    await expect(canvas.getByText('Historical values unavailable')).toBeVisible();
  },
});

export const RequestFailed = meta.story({
  args: { onRetry: fn() },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    await expectReservedSpace(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent("Couldn't load history");
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    if ('onRetry' in args) await expect(args.onRetry).toHaveBeenCalledTimes(1);
  },
});
