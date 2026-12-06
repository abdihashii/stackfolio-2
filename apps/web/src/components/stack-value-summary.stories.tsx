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
