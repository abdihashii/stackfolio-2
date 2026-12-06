import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { Chart } from '@/components/chart';
import { Form } from '@/components/form';
import { ItemCard } from '@/components/item-card';
import { StackValueSummary } from '@/components/stack-value-summary';
import { useDeleteItem } from '@/hooks/use-delete-item';
import { usePurchaseItem } from '@/hooks/use-purchase-item';
import { fetchHistory, fetchInventory, fetchItemTypes, fetchValuation } from '@/lib/apis';
import { HistoryRange } from '@/types/inventory.types';

const pageSize = 12;

export const Route = createFileRoute('/')({
  component: Home,
});

function Home() {
  const [page, setPage] = useState(1);
  const [range, setRange] = useState<HistoryRange>('30D');

  const inventoryQuery = useQuery({
    queryKey: ['inventory', page, pageSize],
    queryFn: () => fetchInventory(page, pageSize),
  });
  const itemTypesQuery = useQuery({ queryKey: ['itemTypes'], queryFn: fetchItemTypes });
  const valuationQuery = useQuery({
    queryKey: ['valuation'],
    queryFn: () => fetchValuation(),
  });
  const historyQuery = useQuery({
    queryKey: ['history', range],
    queryFn: () => fetchHistory(range),
  });

  const { form, purchaseItemMutation, onPurchaseItem } = usePurchaseItem(inventoryQuery.isPending, setPage);
  const isBusyWithoutDelete = form.formState.isSubmitting || purchaseItemMutation.isPending || inventoryQuery.isPending;
  const { deleteItemMutation, onDeleteItem } = useDeleteItem(isBusyWithoutDelete);

  const isBusy = isBusyWithoutDelete || deleteItemMutation.isPending;
  const totalItems = inventoryQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Return to the last valid page when refreshed inventory shrinks.
  useEffect(() => {
    if (inventoryQuery.isSuccess && page > totalPages) {
      setPage(totalPages);
    }
  }, [inventoryQuery.isSuccess, page, totalPages]);

  return (
    <main className="mx-4 space-y-6 py-8 lg:mx-16">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,74fr)_minmax(0,85fr)] lg:gap-10">
        <StackValueSummary valuationQuery={valuationQuery} holdingsLoadFailed={inventoryQuery.isLoadingError} />
        <div className="min-w-0 space-y-4 rounded-lg border border-border bg-surface p-5">
          <fieldset className="flex gap-1">
            <legend>Chart range</legend>
            <label className="rounded border border-black px-2 py-1 hover:cursor-pointer has-checked:bg-gray-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gray-900">
              30D
              <input
                name="history-range"
                type="radio"
                checked={range === '30D'}
                onChange={() => setRange('30D')}
                className="sr-only"
              />
            </label>

            <label className="rounded border border-black px-2 py-1 hover:cursor-pointer has-checked:bg-gray-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gray-900">
              1Y
              <input
                name="history-range"
                type="radio"
                checked={range === '1Y'}
                onChange={() => setRange('1Y')}
                className="sr-only"
              />
            </label>

            <label className="rounded border border-black px-2 py-1 hover:cursor-pointer has-checked:bg-gray-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gray-900">
              All
              <input
                name="history-range"
                type="radio"
                checked={range === 'ALL'}
                onChange={() => setRange('ALL')}
                className="sr-only"
              />
            </label>
          </fieldset>

          <div>
            {historyQuery.isPending ? (
              <p role="status">Loading history...</p>
            ) : historyQuery.isError ? (
              <>
                <p role="alert">{historyQuery.error.message}</p>
                <button type="button" onClick={() => historyQuery.refetch()}>
                  retry
                </button>
              </>
            ) : historyQuery.data.points.length === 0 ? (
              <p>No history. Record your first purchase to see it here.</p>
            ) : historyQuery.data.points.every((point) => point.totalValue === null && point.costBasis === null) ? (
              <p role="alert">Historical values are unavailable for this range.</p>
            ) : (
              <Chart points={historyQuery.data.points} />
            )}
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {inventoryQuery.isPending ? (
          <p>loading...</p>
        ) : inventoryQuery.isError ? (
          <div>
            <p>{inventoryQuery.error.message}</p>
            <button
              type="button"
              className="rounded-md bg-gray-900 px-4 py-2 font-semibold text-white hover:cursor-pointer hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => {
                inventoryQuery.refetch();
                if (inventoryQuery.isLoadingError && valuationQuery.isLoadingError) valuationQuery.refetch();
              }}
            >
              retry
            </button>
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {inventoryQuery.data?.inventory.length > 0 ? (
              inventoryQuery.data.inventory.map((item) => {
                const spotPrice = valuationQuery?.data?.quote.prices[item.item_type.metal];

                return (
                  <div key={item.id} className="rounded-md border border-gray-300 p-4">
                    <ItemCard
                      item={item}
                      isBusy={isBusy}
                      isSpotPricesLoading={valuationQuery.isPending}
                      spotPricesError={valuationQuery.error?.message ?? ''}
                      spotPrice={spotPrice}
                      spotPricesTimestamp={valuationQuery.data?.quote.timestamp ?? ''}
                      onDelete={onDeleteItem}
                    />
                  </div>
                );
              })
            ) : totalItems === 0 ? (
              <p>No inventory yet. Add your first item below.</p>
            ) : (
              <p>No items on this page.</p>
            )}

            <div className="col-span-full flex w-full items-center justify-between gap-2 rounded-md border border-gray-300 px-4 py-2">
              <button
                disabled={page <= 1 || isBusy}
                className="hover:cursor-pointer disabled:text-gray-300 disabled:hover:cursor-not-allowed"
                onClick={() => setPage((prevPage) => prevPage - 1)}
                aria-label="Previous page"
              >
                {'<'}
              </button>
              <p>
                Page: {page} of {totalPages}
              </p>
              <button
                disabled={page >= totalPages || isBusy}
                className="hover:cursor-pointer disabled:text-gray-300 disabled:hover:cursor-not-allowed"
                onClick={() => setPage((prevPage) => prevPage + 1)}
                aria-label="Next page"
              >
                {'>'}
              </button>
            </div>
          </div>
        )}

        {itemTypesQuery.isPending ? (
          <p>Loading item types...</p>
        ) : itemTypesQuery.isError ? (
          <p>{itemTypesQuery.error.message}</p>
        ) : itemTypesQuery.data.length === 0 ? (
          <p>Item types are empty. Please refresh.</p>
        ) : (
          <Form
            form={form}
            onSubmit={onPurchaseItem}
            purchasingItemError={purchaseItemMutation.error?.message ?? ''}
            isBusy={isBusy}
            itemTypes={itemTypesQuery.data}
          />
        )}
      </div>
    </main>
  );
}
