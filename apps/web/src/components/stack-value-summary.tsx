import { UseQueryResult } from '@tanstack/react-query';

import { fetchValuation } from '@/lib/apis';
import { calculateBuySpotValue, calculateStackUnrealizedGain, formatUsd } from '@/lib/utils';

import { InfoIcon } from './ui/icons';

type StackValueSummaryProps = {
  valuationQuery: UseQueryResult<Awaited<ReturnType<typeof fetchValuation>>, Error>;
};

function formatSummaryGain(gain: string) {
  const amount = formatUsd(gain);
  return amount.startsWith('$') && amount !== '$0.00' ? '+' + amount : amount;
}

const snapshotFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

export function StackValueSummary({ valuationQuery }: StackValueSummaryProps) {
  const stackUnrealizedGain = valuationQuery.isSuccess
    ? calculateStackUnrealizedGain(
        valuationQuery.data.buyBalances.map((buyBalance) => {
          const spotPrice = valuationQuery.data.quote.prices[buyBalance.metal];

          return {
            remaining_quantity: Number(buyBalance.remaining_quantity),
            remaining_purchase_cost: buyBalance.remaining_purchase_cost,
            spotValue: calculateBuySpotValue(
              buyBalance.weight_unit,
              buyBalance.weight,
              Number(buyBalance.remaining_quantity),
              spotPrice,
            ),
          };
        }),
      )
    : null;

  const isEmpty =
    valuationQuery.isSuccess && !valuationQuery.data.buyBalances.some((buy) => Number(buy.remaining_quantity) > 0);

  return (
    <div className="flex min-w-0 flex-col gap-1 pt-5">
      <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
        <h1 className="text-base leading-5 font-medium text-foreground">Total stack value</h1>
        <span className="text-xs text-muted-foreground">
          {valuationQuery.isPending || isEmpty ? 'USD' : 'USD · Illustrative value'}
        </span>
      </div>
      <p className="grid min-h-lh items-center text-4xl font-medium tracking-[-0.045em] wrap-anywhere text-foreground sm:text-[56px] sm:leading-17">
        {valuationQuery.isPending ? (
          <span aria-hidden="true" className="h-12 max-h-lh w-75 max-w-full rounded bg-stackfolio-gray" />
        ) : valuationQuery.isError ? (
          'Unavailable'
        ) : (
          formatUsd(valuationQuery.data.totalValue)
        )}
      </p>
      <p className="flex flex-wrap items-baseline gap-x-3 pt-0.5 text-base leading-6 text-foreground">
        <span>Unrealized gain/loss</span>
        <span className="font-semibold wrap-anywhere">
          {valuationQuery.isPending
            ? 'loading...'
            : valuationQuery.isError
              ? 'Unavailable'
              : stackUnrealizedGain == null
                ? 'Unavailable'
                : formatSummaryGain(stackUnrealizedGain)}
        </span>
      </p>
      <p className="mt-4 flex min-h-lh items-center gap-1.5 text-[13px] leading-5 wrap-anywhere text-muted-foreground">
        {valuationQuery.isPending ? (
          <>
            <InfoIcon />
            Loading your stack value…
          </>
        ) : valuationQuery.isError ? (
          valuationQuery.error.message
        ) : isEmpty ? (
          <>
            <InfoIcon />
            Your stack is empty.
          </>
        ) : (
          `Spot price snapshot · ${snapshotFormatter.format(new Date(valuationQuery.data.quote.timestamp))} UTC`
        )}
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-[13px] leading-5 text-muted-foreground">
        {valuationQuery.isPending ? (
          'Waiting for holdings and spot prices.'
        ) : isEmpty ? (
          'Add your first purchase to see its estimated value.'
        ) : (
          <>
            <InfoIcon />
            Based on weight, purity, quantity, and spot price. Actual resale value may differ.
          </>
        )}
      </p>
    </div>
  );
}
