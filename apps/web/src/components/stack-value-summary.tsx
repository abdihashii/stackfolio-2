import { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

import { fetchValuation } from '@/lib/apis';
import { calculateBuySpotValue, calculateStackUnrealizedGain, formatUsd } from '@/lib/utils';

import { InfoIcon, RetryIcon, WarningIcon } from './ui/icons';

type StackValueSummaryProps = {
  holdingsLoadFailed?: boolean;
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

export function StackValueSummary({ valuationQuery, holdingsLoadFailed = false }: StackValueSummaryProps) {
  const [retriedFromSummary, setRetriedFromSummary] = useState(false);

  const partial = valuationQuery.data?.totalValue === null ? valuationQuery.data : undefined;
  const missingMetal = partial?.excludedHoldings.gold !== undefined ? 'gold' : 'silver';
  const excludedCount = partial?.excludedHoldings[missingMetal];
  const snapshotMetal = partial?.quote.prices.gold !== undefined ? 'Gold' : 'Silver';
  const retryPending =
    (retriedFromSummary && valuationQuery.isPending) || (partial !== undefined && valuationQuery.isFetching);
  const hasEstimate =
    partial &&
    partial.buyBalances.some(
      (buy) => Number(buy.remaining_quantity) > 0 && partial.quote.prices[buy.metal] !== undefined,
    );
  const stackUnrealizedGain =
    valuationQuery.isSuccess && !partial
      ? calculateStackUnrealizedGain(
          valuationQuery.data.buyBalances.map((buyBalance) => {
            const spotPrice = valuationQuery.data.quote.prices[buyBalance.metal];

            return {
              remaining_quantity: Number(buyBalance.remaining_quantity),
              remaining_purchase_cost: buyBalance.remaining_purchase_cost,
              spotValue:
                spotPrice === undefined
                  ? null
                  : calculateBuySpotValue(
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
        <h1 className="text-base leading-5 font-medium text-foreground">
          {hasEstimate ? 'Known stack value' : 'Total stack value'}
        </h1>
        <span className="text-xs text-muted-foreground">
          {partial
            ? hasEstimate
              ? 'USD · Partial estimate'
              : 'USD'
            : valuationQuery.isPending || valuationQuery.isLoadingError || isEmpty
              ? 'USD'
              : 'USD · Illustrative value'}
        </span>
      </div>
      <p className="grid min-h-lh items-center text-4xl font-medium tracking-[-0.045em] wrap-anywhere text-foreground sm:text-[56px] sm:leading-17">
        {valuationQuery.isPending ? (
          <span aria-hidden="true" className="h-12 max-h-lh w-75 max-w-full rounded bg-stackfolio-gray" />
        ) : partial ? (
          hasEstimate ? (
            formatUsd(partial.knownValue)
          ) : (
            'Unavailable'
          )
        ) : valuationQuery.isError || valuationQuery.data.totalValue === null ? (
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
      <p
        aria-live="polite"
        className="mt-4 flex min-h-lh items-center gap-1.5 text-[13px] leading-5 wrap-anywhere text-muted-foreground"
      >
        {valuationQuery.isPending ? (
          <>
            <InfoIcon />
            Loading your stack value…
          </>
        ) : valuationQuery.isLoadingError ? (
          <>
            <WarningIcon />
            {holdingsLoadFailed
              ? 'Your holdings are needed to calculate this estimate.'
              : "We couldn't load your stack value."}
          </>
        ) : partial && valuationQuery.isRefetchError ? (
          <>
            <WarningIcon />
            Refresh failed. {hasEstimate
              ? `Previous ${snapshotMetal.toLowerCase()} snapshot`
              : 'Previous snapshot'} ·{' '}
            {snapshotFormatter.format(new Date(partial.quote.timestamp))} UTC
          </>
        ) : valuationQuery.isError ? (
          valuationQuery.error.message
        ) : isEmpty ? (
          <>
            <InfoIcon />
            Your stack is empty.
          </>
        ) : (
          `${hasEstimate ? snapshotMetal : 'Spot price'} snapshot · ${snapshotFormatter.format(new Date(valuationQuery.data.quote.timestamp))} UTC`
        )}
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-[13px] leading-5 text-muted-foreground">
        {valuationQuery.isPending ? (
          'Waiting for holdings and spot prices.'
        ) : valuationQuery.isLoadingError ? (
          holdingsLoadFailed ? (
            'Retry loading your stack below.'
          ) : (
            'Try again to load the holdings and prices needed for this estimate.'
          )
        ) : partial ? (
          <>
            <WarningIcon />
            {missingMetal === 'gold' ? 'Gold' : 'Silver'} price unavailable. Excludes {excludedCount} {missingMetal}{' '}
            {excludedCount === 1 ? 'holding' : 'holdings'}
            {hasEstimate ? '; this is not your total stack value.' : '.'}
          </>
        ) : isEmpty ? (
          'Add your first purchase to see its estimated value.'
        ) : (
          <>
            <InfoIcon />
            Based on weight, purity, quantity, and spot price. Actual resale value may differ.
          </>
        )}
      </p>
      {(partial || (!holdingsLoadFailed && (valuationQuery.isLoadingError || retryPending))) && (
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-foreground underline"
          aria-disabled={retryPending}
          aria-busy={retryPending}
          onClick={() => {
            if (retryPending) return;
            setRetriedFromSummary(true);
            valuationQuery.refetch({ cancelRefetch: false });
          }}
        >
          <RetryIcon />
          Retry
        </button>
      )}
    </div>
  );
}
