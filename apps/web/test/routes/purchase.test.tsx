import '../setup-dom';
import { expect, spyOn, test } from 'bun:test';

import { onlineManager, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';

import { PurchaseCard } from '../../src/components/purchase-card';
import { usePurchaseItem } from '../../src/hooks/use-purchase-item';
import { recordBuy } from '../../src/lib/apis';
import { Route } from '../../src/routes/index';

const eagle = {
  id: 'f50135ed-602b-42af-96b3-46c656b508d5',
  name: 'American Silver Eagle, 1 oz',
  metal: 'silver',
  weight: 1,
  weight_unit: 'ozt',
  purity: 0.999,
} as const;

test.each([200, 202])('HTTP %i does not confirm a purchase', async (status) => {
  const browser: { fetch: typeof window.fetch } = globalThis;
  const post = spyOn(browser, 'fetch').mockResolvedValueOnce(new Response('<html></html>', { status }));
  try {
    await expect(
      recordBuy({ item_type_id: eagle.id, quantity: 1, acquisition_date: null, total_paid: undefined }),
    ).rejects.toThrow('Purchase unconfirmed.');
  } finally {
    post.mockRestore();
  }
});

test('purchase retries preserve entries and a failed refresh never offers to buy again', async () => {
  const client = new QueryClient();
  const refresh = spyOn(client, 'invalidateQueries');
  const inventory = Promise.withResolvers<void>();
  const browser: { fetch: typeof window.fetch } = globalThis;
  const pending = Promise.withResolvers<Response>();
  const post = spyOn(browser, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 400 }))
    .mockRejectedValueOnce(new Error('offline'))
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(new Response(null, { status: 201 }));
  let purchase: ReturnType<typeof usePurchaseItem>;
  function Harness() {
    purchase = usePurchaseItem([eagle], () => {}, { isSuccess: true, fetchStatus: 'idle' });
    return <PurchaseCard {...purchase} itemTypes={[eagle]} retryCatalog={async () => ({ isSuccess: false })} />;
  }
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Harness />
      </QueryClientProvider>,
    );
    const form = view.getByRole('form');
    const quantity = view.getByLabelText('Quantity') as HTMLInputElement;
    purchase!.form.setValue('item_type_id', eagle.id);
    purchase!.form.setValue('quantity', 2);
    fireEvent.submit(form);
    const rejected = await view.findByText('Retry');
    expect(refresh).not.toHaveBeenCalled();
    refresh.mockReturnValueOnce(inventory.promise);
    fireEvent.click(rejected);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(refresh.mock.calls.map(([filters]) => filters?.queryKey)).toContainEqual(['itemTransactions']);
    expect(refresh.mock.calls[0][0]?.queryKey).toEqual(['inventory']);
    expect(view.queryByText(/retry purchase/i)).toBeNull();
    expect(post).toHaveBeenCalledTimes(2);
    inventory.resolve();
    const retry = await view.findByText('I’ve checked, retry purchase');
    expect(quantity.value).toBe('2');
    fireEvent.submit(form);
    fireEvent.click(retry);
    fireEvent.click(retry);
    await view.findByText('Adding');
    expect(post).toHaveBeenCalledTimes(3);
    expect(JSON.parse(String(post.mock.calls[2][1]?.body))).toEqual({
      item_type_id: eagle.id,
      quantity: 2,
      acquisition_date: null,
    });
    refresh.mockClear();
    refresh.mockRejectedValueOnce(new Error('offline'));
    pending.resolve(new Response(null, { status: 201 }));
    await view.findByText(/could not refresh/);
    expect(quantity.value).toBe('1');
    expect(view.queryByText(/retry purchase/i)).toBeNull();
    purchase!.form.setValue('quantity', 3);
    purchase!.form.setValue('item_type_id', eagle.id);
    fireEvent.submit(form);
    await view.findByText(/3 × American Silver Eagle/);
    expect(post).toHaveBeenCalledTimes(4);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(8));
  } finally {
    cleanup();
    client.clear();
    post.mockRestore();
    refresh.mockRestore();
  }
});

test.each(['failed', 'paused'])(
  'an unconfirmed purchase waits for a successful inventory read after a %s refresh',
  async (state) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
    const post = spyOn(browser, 'fetch').mockImplementation(async () => {
      if (state === 'paused') onlineManager.setOnline(false);
      throw new Error('lost response');
    });
    const read = Promise.withResolvers<number>();
    let attempts = 0;
    let purchase: ReturnType<typeof usePurchaseItem>;
    function Harness() {
      const inventory = useQuery({
        queryKey: ['inventory', 1, 12],
        initialData: 0,
        queryFn: async () => {
          if (++attempts === 1 && state === 'failed') throw new Error('unavailable');
          return read.promise;
        },
      });
      purchase = usePurchaseItem([eagle], () => {}, inventory);
      return <PurchaseCard {...purchase} itemTypes={[eagle]} retryCatalog={async () => ({ isSuccess: false })} />;
    }
    try {
      const view = render(
        <QueryClientProvider client={client}>
          <Harness />
        </QueryClientProvider>,
      );
      purchase!.form.setValue('item_type_id', eagle.id);
      fireEvent.submit(view.getByRole('form'));
      const retry = (await view.findByText('I’ve checked, retry purchase')) as HTMLButtonElement;
      expect(retry.disabled).toBe(true);
      fireEvent.click(retry);
      if (state === 'paused') onlineManager.setOnline(true);
      else void client.refetchQueries({ queryKey: ['inventory'] });
      await waitFor(() => expect(attempts).toBe(state === 'paused' ? 1 : 2));
      expect(retry.disabled).toBe(true);
      read.resolve(1);
      await waitFor(() => expect(retry.disabled).toBe(false));
      expect(post).toHaveBeenCalledTimes(1);
    } finally {
      cleanup();
      client.clear();
      onlineManager.setOnline(true);
      post.mockRestore();
    }
  },
);

test.each(['Item type', 'Quantity'])('catalog recovery preserves entries and leaves focus on %s', async (target) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  client.setQueryData(['valuation'], { totalValue: 0, buyBalances: [], quote: { timestamp: '2026-01-05' } });
  client.setQueryData(['history', '30D'], { points: [], currency: 'USD' });
  const browser: { fetch: typeof window.fetch } = globalThis;
  const pending = Promise.withResolvers<Response>();
  const fetchSpy = spyOn(browser, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockReturnValueOnce(pending.promise);
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    const retry = await view.findByText('Retry catalog');
    const quantity = view.getByLabelText('Quantity') as HTMLInputElement;
    fireEvent.change(quantity, { target: { value: '4' } });
    retry.focus();
    fireEvent.click(retry);
    await view.findByText('Retrying');
    expect(document.activeElement).toBe(retry);
    if (target === 'Quantity') quantity.focus();
    pending.resolve(Response.json([eagle]));
    await view.findByText('Select an item');
    await waitFor(() => expect(document.activeElement === view.getByLabelText(target)).toBe(true));
    expect(view.getByLabelText('Quantity')).toBe(quantity);
    expect(quantity.value).toBe('4');
    expect(fetchSpy.mock.calls.map(([url]) => String(url).split('/').pop())).toEqual(['item-types', 'item-types']);
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});
