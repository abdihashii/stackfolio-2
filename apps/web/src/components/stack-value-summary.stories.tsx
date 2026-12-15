import { skipToken, useQuery } from '@tanstack/react-query';
import { expect, fn } from 'storybook/test';

import type { fetchValuation } from '@/lib/apis';

import preview from '../../.storybook/preview';
import { StackValueSummary } from './stack-value-summary';

type Valuation = Awaited<ReturnType<typeof fetchValuation>>;
const empty: Valuation = {
  totalValue: 0,
  buyBalances: [],
  quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
};

function SummaryPreview({ valuation }: { valuation?: Valuation }) {
  const valuationQuery = useQuery<Valuation>({
    queryKey: ['storybook-valuation', valuation],
    queryFn: skipToken,
    initialData: valuation,
  });
  return <StackValueSummary valuationQuery={valuationQuery} />;
}

const meta = preview.meta({
  title: 'Components/Stack value summary',
  component: StackValueSummary,
  tags: ['ai-generated'],
});

export const Populated = meta.story({
  render: () => (
    <SummaryPreview
      valuation={{
        ...empty,
        totalValue: 42,
        buyBalances: [
          { remaining_quantity: '1', remaining_purchase_cost: '35.00', metal: 'silver', weight_unit: 'ozt', weight: 1 },
        ],
      }}
    />
  ),
});
export const Loading = meta.story({ render: () => <SummaryPreview /> });
export const Empty = meta.story({ render: () => <SummaryPreview valuation={empty} /> });
const unavailableValuation = fn(async (): Promise<Valuation> => {
  throw new Error('Could not fetch valuation.');
});

export const Unavailable = meta.story({
  render: function UnavailablePreview() {
    const valuationQuery = useQuery<Valuation>({
      queryKey: ['storybook-valuation', 'unavailable'],
      queryFn: unavailableValuation,
      retry: false,
    });
    return <StackValueSummary valuationQuery={valuationQuery} />;
  },
  play: async ({ canvas, userEvent }) => {
    const retry = await canvas.findByRole('button', { name: 'Retry' });
    const attempts = unavailableValuation.mock.calls.length;
    await userEvent.click(retry);
    await expect(await canvas.findByText("We couldn't load your stack value.")).toBeVisible();
    await expect(unavailableValuation).toHaveBeenCalledTimes(attempts + 1);
  },
});

const missingSilver: Valuation = {
  ...empty,
  totalValue: null,
  knownValue: 1500,
  excludedHoldings: { silver: 1 },
  quote: { ...empty.quote, prices: { gold: 3000 } },
  buyBalances: [
    { remaining_quantity: '1', remaining_purchase_cost: '1200', metal: 'gold', weight_unit: 'ozt', weight: 0.5 },
    { remaining_quantity: '1', remaining_purchase_cost: '30', metal: 'silver', weight_unit: 'ozt', weight: 1 },
  ],
};

const refreshPrices = fn(async (): Promise<Valuation> => ({
  totalValue: 1542,
  buyBalances: missingSilver.buyBalances,
  quote: { ...empty.quote, prices: { gold: 3000, silver: 42 } },
}));

function PartialPricingPreview({
  valuation,
  holdingsLoadFailed,
}: {
  valuation: Valuation;
  holdingsLoadFailed?: boolean;
}) {
  const valuationQuery = useQuery<Valuation>({
    queryKey: ['storybook-valuation', valuation, holdingsLoadFailed],
    initialData: valuation,
    staleTime: Infinity,
    retry: false,
    queryFn: refreshPrices,
  });
  return <StackValueSummary valuationQuery={valuationQuery} holdingsLoadFailed={holdingsLoadFailed} />;
}

export const MissingSilver = meta.story({
  render: () => <PartialPricingPreview valuation={missingSilver} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    const summary = canvasElement.firstElementChild!;
    const height = summary.getBoundingClientRect().height;
    await expect(canvas.getByRole('heading', { name: 'Known stack value' })).toBeVisible();
    await expect(canvas.getByText('$1,500.00')).toBeVisible();
    await expect(canvas.getByText('Unavailable')).toBeVisible();
    await expect(canvas.getByText(/Excludes 1 silver holding/)).toBeVisible();
    const retry = canvas.getByRole('button', { name: 'Retry' });
    const request = Promise.withResolvers<Valuation>();
    refreshPrices.mockImplementationOnce(() => request.promise);
    const attempts = refreshPrices.mock.calls.length;
    await userEvent.click(retry);
    await canvas.findByRole('button', { name: 'Retry', busy: true });
    await userEvent.click(retry);
    await expect(refreshPrices).toHaveBeenCalledTimes(attempts + 1);
    request.reject(new Error('Could not fetch valuation.'));
    await expect(
      await canvas.findByText(/Refresh failed. Previous gold snapshot · 06 Jan 2026, 20:00 UTC/),
    ).toBeVisible();
    await expect(canvas.getByText('$1,500.00')).toBeVisible();
    await expect(canvas.getByText(/Excludes 1 silver holding/)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(await canvas.findByText('$1,542.00')).toBeVisible();
    await expect(summary.getBoundingClientRect().height).toBe(height);
  },
});

const missingGold: Valuation = {
  ...missingSilver,
  knownValue: 42,
  excludedHoldings: { gold: 1 },
  quote: { ...empty.quote, prices: { silver: 42 } },
};

export const MissingGold = meta.story({
  render: () => <PartialPricingPreview valuation={missingGold} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/Silver snapshot/)).toBeVisible();
    await expect(canvas.getByText(/Gold price unavailable. Excludes 1 gold holding/)).toBeVisible();
    refreshPrices.mockRejectedValueOnce(new Error('Could not fetch valuation.'));
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(await canvas.findByText(/Refresh failed. Previous silver snapshot/)).toBeVisible();
    await expect(canvas.getByText('$42.00')).toBeVisible();
    await expect(canvas.getByText('Unavailable')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(await canvas.findByText('$1,542.00')).toBeVisible();
  },
});

export const PartialWithHoldingsFailure = meta.story({
  render: () => <PartialPricingPreview valuation={missingSilver} holdingsLoadFailed />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(await canvas.findByText('$1,542.00')).toBeVisible();
  },
});

export const RefreshFailed = meta.story({
  render: function RefreshFailedPreview() {
    const valuationQuery = useQuery<Valuation>({
      queryKey: ['storybook-valuation', 'refresh-failed'],
      initialData: {
        totalValue: 8397.27,
        quote: { ...empty.quote, timestamp: '2026-11-09T14:30:00Z', prices: { gold: 4198.635, silver: 42 } },
        buyBalances: [
          { remaining_quantity: '2', remaining_purchase_cost: '7000', metal: 'gold', weight_unit: 'ozt', weight: 1 },
        ],
      },
      queryFn: unavailableValuation,
      retry: false,
      refetchOnMount: 'always',
    });
    return <StackValueSummary valuationQuery={valuationQuery} />;
  },
  play: async ({ canvas, userEvent }) => {
    const retry = await canvas.findByRole('button', { name: 'Retry' });
    await expect(canvas.getByText('USD · Previous estimate')).toBeVisible();
    await expect(canvas.getByText('Unavailable')).toBeVisible();
    await expect(canvas.getByText("Couldn't refresh your stack value. Showing the previous estimate.")).toBeVisible();
    const attempts = unavailableValuation.mock.calls.length;
    await userEvent.click(retry);
    await canvas.findByRole('button', { name: 'Retry', busy: false });
    await expect(unavailableValuation).toHaveBeenCalledTimes(attempts + 1);
    await expect(canvas.getByText('$8,397.27')).toBeVisible();
    await expect(canvas.getByText('Last available snapshot · 09 Nov 2026, 14:30 UTC')).toBeVisible();
  },
});

export const UnknownPurchaseCost = meta.story({
  render: () => (
    <SummaryPreview
      valuation={{
        totalValue: 831.54,
        quote: { ...empty.quote, prices: { gold: 4157.7, silver: 42 } },
        buyBalances: [
          { remaining_quantity: '2', remaining_purchase_cost: null, metal: 'gold', weight_unit: 'ozt', weight: 0.1 },
        ],
      }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('$831.54')).toBeVisible();
    await expect(canvas.getByText('Unavailable')).toBeVisible();
    await expect(canvas.getByText('A held purchase has an unknown cost basis.')).toBeVisible();
    await expect(canvas.getByText(/Actual resale value may differ/)).toBeVisible();
    await expect(canvas.queryByText(/^Spot price snapshot/)).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  },
});
