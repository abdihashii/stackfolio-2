import '../setup-dom';
import { expect, spyOn, test } from 'bun:test';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';

import type { HistoryResponse } from '../../src/types/inventory.types';

import { Chart } from '../../src/components/chart';
import { Route } from '../../src/routes/index';

function mockChartBounds() {
  // Happy DOM has no layout. Give the responsive chart a measurable viewport.
  const measure = HTMLElement.prototype.getBoundingClientRect;
  return spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('recharts-wrapper') ? new DOMRect(0, 0, 800, 212) : measure.call(this);
  });
}

test('chart range requests 30D by default and switches to 1Y and ALL', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  client.setQueryData(['itemTypes'], []);
  client.setQueryData(['valuation'], { totalValue: 0, buyBalances: [], quote: { timestamp: '2026-01-05' } });
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  const requests: string[] = [];
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url) => {
    requests.push(String(url).replace(/^.*?(?=\/inventory\/history)/, ''));
    return Response.json({ currency: 'USD', points: [] });
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(requests).toEqual(['/inventory/history?range=30D']));
    fireEvent.click(view.getByRole('radio', { name: '1Y' }));
    await waitFor(() => expect(requests.at(-1)).toBe('/inventory/history?range=1Y'));
    fireEvent.click(view.getByRole('radio', { name: 'All' }));
    await waitFor(() => expect(requests.at(-1)).toBe('/inventory/history?range=ALL'));
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});

test('history retries only the failed range and recovers when only cost basis is available', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  client.setQueryData(['itemTypes'], []);
  client.setQueryData(['valuation'], { totalValue: 0, buyBalances: [], quote: { timestamp: '2026-01-05' } });
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });
  const retry = Promise.withResolvers<Response>();
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async () =>
    fetchSpy.mock.calls.length === 1 ? new Response(null, { status: 503 }) : retry.promise,
  );
  const bounds = mockChartBounds();
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    expect(view.getByText('No history yet')).toBeDefined();
    fireEvent.click(view.getByRole('radio', { name: '1Y' }));
    await view.findByText("Couldn't load history");
    fireEvent.click(view.getByRole('button', { name: 'Retry' }));
    await view.findByText('Loading history');
    expect(view.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    for (const [url] of fetchSpy.mock.calls) expect(String(url)).toEndWith('/inventory/history?range=1Y');
    retry.resolve(
      Response.json({
        range: '1Y',
        currency: 'USD',
        points: [{ date: '2026-01-05', totalValue: null, costBasis: '0.00', quoteTimestamps: {} }],
      }),
    );
    await view.findByRole('application');
    expect(view.getByRole('list', { name: 'Chart legend' })).toBeDefined();
    expect(view.queryByText('Loading history')).toBeNull();
  } finally {
    cleanup();
    client.clear();
    bounds.mockRestore();
    fetchSpy.mockRestore();
  }
});

test('purchase correction updates both gains after save and a fresh mount', async () => {
  const bought = '2026-11-22';
  const sold = '2026-11-23';
  const type = { id: 'round', name: 'Silver round', metal: 'silver', weight: 1, weight_unit: 'ozt', purity: 1 };
  const item = { id: 'coin', item_type: type, quantity: 2, acquisition_date: bought, created_at: bought };
  const quote = { timestamp: bought, prices: { silver: 40 } };
  const quoteTimestamps = { silver: Date.parse(bought) / 1000 };
  const points = [
    { date: bought, totalValue: 120, quoteTimestamps },
    { date: sold, totalValue: 80, quoteTimestamps },
  ];
  let paid = '100.00';
  const browser: { fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> } = globalThis;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url, options) => {
    const path = String(url).replace(/^.*?(?=\/(?:inventory|item-types))/, '');
    const balance = { remaining_quantity: 2, remaining_purchase_cost: String((Number(paid) * 2) / 3) };
    if (path === '/inventory/coin/transactions/buy' && options?.method === 'PATCH') {
      paid = JSON.parse(String(options.body)).total_paid;
      return Response.json({});
    }
    if (path === '/inventory/coin/transactions?page=1')
      return Response.json({
        total: 2,
        transactions: [
          {
            id: 'buy',
            type: 'buy',
            quantity: 3,
            created_at: bought,
            effective_date: bought,
            total_paid: paid,
            ...balance,
          },
          { id: 'sale', type: 'sell', quantity: 1, created_at: sold, effective_date: sold, total_paid: null },
        ],
      });
    if (path === '/inventory/valuation')
      return Response.json({ quote, totalValue: 80, buyBalances: [{ ...type, ...balance }] });
    if (path === '/inventory/history?range=30D') return Response.json({ range: '30D', currency: 'USD', points: [] });
    if (path === '/inventory/history?range=ALL')
      return Response.json({
        range: 'ALL',
        currency: 'USD',
        points: points.map((point) => ({
          ...point,
          costBasis: point.date === bought ? paid : balance.remaining_purchase_cost,
        })) satisfies HistoryResponse['points'],
      });
    if (path === '/inventory?page=1&limit=12') return Response.json({ inventory: [item], total: 1 });
    if (path === '/item-types') return Response.json([type]);
    throw new Error('Unexpected request ' + path);
  });
  const bounds = mockChartBounds();
  const Home = Route.options.component!;
  const mount = async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    expect((view.getByRole('radio', { name: '30D' }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(view.getByRole('radio', { name: 'All' }));
    fireEvent.click(await view.findByRole('button', { name: 'manage' }));
    fireEvent.click(view.getByRole('button', { name: 'edit transactions' }));
    return { client, view };
  };
  const verify = async ({ view }: Awaited<ReturnType<typeof mount>>, gain: string) => {
    await waitFor(() => {
      const summaryRow = view.getByText('Unrealized gain/loss').closest('p')!;
      expect(within(summaryRow).getByText('+' + gain)).toBeDefined();
      expect(view.getByText('Unrealized gain/loss: ' + gain)).toBeDefined();
    });
    expect(view.getByRole('heading', { level: 1, name: 'Total stack value' })).toBeDefined();
    expect(view.getByText('$80.00', { selector: 'p' })).toBeDefined();
    const chart = view.getByRole('application');
    await waitFor(() => {
      const line = chart.querySelector('.recharts-line-curve')!;
      const coordinates = line.getAttribute('d')!.slice(1).split('L');
      expect(coordinates).toHaveLength(points.length);
      const tick = (label: string) => view.getByText(label, { selector: 'tspan' }).parentElement!;
      const zeroY = Number(tick('$0').getAttribute('y'));
      const topY = Number(tick('$120').getAttribute('y'));
      for (const [index, point] of points.entries()) {
        const [x, y] = coordinates[index].split(',').map(Number);
        expect(x).toBeCloseTo(Number(tick(index === 0 ? 'Nov 22' : 'Nov 23').getAttribute('x')));
        const fractionOfScale = (zeroY - y) / (zeroY - topY);
        expect(fractionOfScale * 120).toBeCloseTo(point.totalValue);
      }
    });
  };
  try {
    const first = await mount();
    await verify(first, '$13.33');
    fireEvent.click(first.view.getAllByRole('button', { name: 'edit' })[0]!);
    fireEvent.change(first.view.getByLabelText('Total paid:'), { target: { value: '90.00' } });
    fireEvent.click(first.view.getByRole('button', { name: 'Save' }));
    await verify(first, '$20.00');
    cleanup();
    first.client.clear();
    const fresh = await mount();
    await verify(fresh, '$20.00');
    fresh.client.clear();
  } finally {
    cleanup();
    fetchSpy.mockRestore();
    bounds.mockRestore();
  }
});

test('initial valuation loading is replaced by the stack value and snapshot', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  const type = { id: 'round', name: 'Silver round', metal: 'silver', weight: 1, weight_unit: 'ozt', purity: 1 };
  const item = { id: 'coin', item_type: type, quantity: 1, acquisition_date: '2026-01-05', created_at: '2026-01-05' };
  client.setQueryData(['inventory', 1, 12], { inventory: [item], total: 1 });
  client.setQueryData(['itemTypes'], [type]);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });
  const valuation = Promise.withResolvers<Response>();
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url) => {
    if (String(url).endsWith('/inventory/valuation')) return valuation.promise;
    throw new Error('Unexpected request ' + url);
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    expect(view.getByText('Loading your stack value')).toBeDefined();
    expect(view.getByText('Waiting for holdings and spot prices.')).toBeDefined();
    expect(view.getByRole('heading', { level: 1, name: 'Total stack value' })).toBeDefined();
    expect(view.getByText('USD')).toBeDefined();
    const gainRow = view.getByText('Unrealized gain/loss').closest('p')!;
    expect(within(gainRow).getByText('Loading')).toBeDefined();
    expect(view.queryByText(/^Spot price snapshot/)).toBeNull();

    valuation.resolve(
      Response.json({
        totalValue: 42,
        buyBalances: [
          {
            metal: type.metal,
            weight: type.weight,
            weight_unit: type.weight_unit,
            remaining_quantity: '1',
            remaining_purchase_cost: '35.00',
          },
        ],
        quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
      }),
    );
    expect(await view.findByText('$42.00')).toBeDefined();
    expect(view.getByText('Spot price snapshot · 06 Jan 2026, 20:00 UTC')).toBeDefined();
    expect(view.queryByText('Loading')).toBeNull();
    expect(view.queryByText('Loading your stack value')).toBeNull();
    expect(view.queryByText('Waiting for holdings and spot prices.')).toBeNull();
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});

test('retries an initial valuation failure with holdings loaded and recovers in place', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  const type = { id: 'round', name: 'Silver round', metal: 'silver', weight: 1, weight_unit: 'ozt', purity: 1 };
  const item = { id: 'coin', item_type: type, quantity: 1, acquisition_date: '2026-01-05', created_at: '2026-01-05' };
  client.setQueryData(['inventory', 1, 12], { inventory: [item], total: 1 });
  client.setQueryData(['itemTypes'], [type]);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });

  const slowRetry = Promise.withResolvers<Response>();
  let attempts = 0;
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url) => {
    if (!String(url).endsWith('/inventory/valuation')) throw new Error('Unexpected request ' + url);
    attempts++;
    if (attempts === 1) return new Response(null, { status: 503 });
    if (attempts === 2) return slowRetry.promise;
    return Response.json({
      totalValue: 42,
      buyBalances: [{ ...type, remaining_quantity: '1', remaining_purchase_cost: '35.00' }],
      quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
    });
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    const heading = view.getByRole('heading', { level: 1, name: 'Total stack value' });
    const summary = within(heading.parentElement!.parentElement!);
    const status = "We couldn't load your stack value.";
    expect(await summary.findByText(status)).toBeDefined();
    expect(summary.getByText('Try again to load the holdings and prices needed for this estimate.')).toBeDefined();
    expect(summary.getByText('USD')).toBeDefined();
    expect(summary.getAllByText('Unavailable')).toHaveLength(2);
    expect(summary.queryByText(/^Spot price snapshot/)).toBeNull();
    expect(attempts).toBe(1);

    const retry = summary.getByRole('button', { name: 'Retry' });
    retry.focus();
    fireEvent.click(retry);
    expect(await summary.findByText('Loading your stack value')).toBeDefined();
    expect(document.activeElement === retry).toBe(true);
    expect(retry.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(retry);
    expect(attempts).toBe(2);
    slowRetry.resolve(new Response(null, { status: 503 }));
    expect((await summary.findByText(status)).getAttribute('aria-live')).toBe('polite');
    expect(document.activeElement === retry).toBe(true);

    fireEvent.click(retry);
    expect(await summary.findByText('$42.00')).toBeDefined();
    expect(summary.getByText('Spot price snapshot · 06 Jan 2026, 20:00 UTC')).toBeDefined();
    expect(summary.queryByText(status)).toBeNull();
    expect(summary.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(attempts).toBe(3);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});

test('keeps the previous estimate when a valuation refresh fails', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  const type = { id: 'round', name: 'Silver round', metal: 'silver', weight: 1, weight_unit: 'ozt', purity: 1 };
  const item = { id: 'coin', item_type: type, quantity: 1, acquisition_date: '2026-01-05', created_at: '2026-01-05' };
  client.setQueryData(['inventory', 1, 12], { inventory: [item], total: 1 });
  client.setQueryData(['itemTypes'], [type]);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });

  const cached = {
    totalValue: 42,
    buyBalances: [{ ...type, remaining_quantity: '1', remaining_purchase_cost: '35.00' }],
    quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
  };
  client.setQueryData(['valuation'], cached);
  await client.invalidateQueries({ queryKey: ['valuation'] });

  const slowRetry = Promise.withResolvers<Response>();
  let attempts = 0;
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url) => {
    if (!String(url).endsWith('/inventory/valuation')) throw new Error('Unexpected request ' + url);
    attempts++;
    if (attempts === 1) return new Response(null, { status: 503 });
    if (attempts === 2) return slowRetry.promise;
    return Response.json({
      ...cached,
      totalValue: 45,
      quote: { ...cached.quote, timestamp: '2026-01-06T21:00:00Z', prices: { gold: 4000, silver: 45 } },
    });
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    const heading = view.getByRole('heading', { level: 1, name: 'Total stack value' });
    const summary = within(heading.parentElement!.parentElement!);
    const warning = "Couldn't refresh your stack value. Showing the previous estimate.";
    const expectPreviousEstimate = () => {
      expect(summary.getByText('USD · Previous estimate')).toBeDefined();
      expect(summary.getByText('$42.00')).toBeDefined();
      expect(summary.getByText('Unavailable')).toBeDefined();
      expect(summary.getByText('Last available snapshot · 06 Jan 2026, 20:00 UTC')).toBeDefined();
      expect(summary.getByText(warning)).toBeDefined();
    };
    const retry = await summary.findByRole('button', { name: 'Retry' });
    expectPreviousEstimate();
    fireEvent.click(retry);
    await waitFor(() => expect(retry.getAttribute('aria-busy')).toBe('true'));
    expect(retry.getAttribute('aria-disabled')).toBe('true');
    expectPreviousEstimate();
    fireEvent.click(retry);
    expect(attempts).toBe(2);

    slowRetry.resolve(new Response(null, { status: 503 }));
    await waitFor(() => expect(retry.getAttribute('aria-disabled')).toBe('false'));
    expectPreviousEstimate();
    fireEvent.click(retry);
    expect(await summary.findByText('$45.00')).toBeDefined();
    expect(summary.getByText('+$10.00')).toBeDefined();
    expect(summary.getByText('USD · Illustrative value')).toBeDefined();
    expect(summary.getByText('Spot price snapshot · 06 Jan 2026, 21:00 UTC')).toBeDefined();
    expect(summary.queryByText(warning)).toBeNull();
    expect(summary.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(attempts).toBe(3);
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});

test('the holdings list owns the single Retry when both holdings and valuation initially fail', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  const type = { id: 'round', name: 'Silver round', metal: 'silver', weight: 1, weight_unit: 'ozt', purity: 1 };
  const item = { id: 'coin', item_type: type, quantity: 1, acquisition_date: '2026-01-05', created_at: '2026-01-05' };
  client.setQueryData(['itemTypes'], [type]);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });

  let inventoryAttempts = 0;
  let valuationAttempts = 0;
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url) => {
    if (String(url).endsWith('/inventory?page=1&limit=12')) {
      if (++inventoryAttempts === 1) return Response.json({ message: 'Could not load inventory.' }, { status: 503 });
      return Response.json({ inventory: [item], total: 1 });
    }
    if (String(url).endsWith('/inventory/valuation')) {
      if (++valuationAttempts === 1) return new Response(null, { status: 503 });
      return Response.json({
        totalValue: 42,
        buyBalances: [{ ...type, remaining_quantity: '1', remaining_purchase_cost: '35.00' }],
        quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
      });
    }
    throw new Error('Unexpected request ' + url);
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    const heading = view.getByRole('heading', { level: 1, name: 'Total stack value' });
    const summary = within(heading.parentElement!.parentElement!);
    expect(await summary.findByText('Your holdings are needed to calculate this estimate.')).toBeDefined();
    expect(summary.getByText('Retry loading your stack below.')).toBeDefined();
    expect(summary.getAllByText('Unavailable')).toHaveLength(2);
    expect(summary.queryByText(/^Spot price snapshot/)).toBeNull();
    expect(summary.queryByRole('button', { name: /^retry$/i })).toBeNull();
    const holdingsError = await view.findByText('Could not load inventory.');
    const retry = within(holdingsError.parentElement!).getByRole('button', { name: /^retry$/i });
    expect(view.getByRole('button', { name: /^retry$/i })).toBe(retry);
    expect(inventoryAttempts).toBe(1);
    expect(valuationAttempts).toBe(1);

    fireEvent.click(retry);
    expect(await view.findByRole('button', { name: 'manage' })).toBeDefined();
    expect(await summary.findByText('$42.00')).toBeDefined();
    expect(summary.getByText('Spot price snapshot · 06 Jan 2026, 20:00 UTC')).toBeDefined();
    expect(view.queryByRole('button', { name: /^retry$/i })).toBeNull();
    expect(inventoryAttempts).toBe(2);
    expect(valuationAttempts).toBe(2);
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});

test('retrying a failed holdings refresh leaves valuation retry with the summary', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  await client.invalidateQueries({ queryKey: ['inventory'] });
  client.setQueryData(['itemTypes'], []);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });
  const browser: { fetch: (input: RequestInfo | URL) => Promise<Response> } = globalThis;
  let inventoryAttempts = 0;
  let valuationAttempts = 0;
  const fetchSpy = spyOn(browser, 'fetch').mockImplementation(async (url) => {
    if (String(url).endsWith('/inventory/valuation')) {
      valuationAttempts++;
      return new Response(null, { status: 503 });
    }
    if (String(url).endsWith('/inventory?page=1&limit=12')) {
      if (++inventoryAttempts === 1) return Response.json({ message: 'Holdings refresh failed.' }, { status: 503 });
      return Response.json({ inventory: [], total: 0 });
    }
    throw new Error('Unexpected request ' + url);
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    await view.findByText("We couldn't load your stack value.");
    const error = await view.findByText('Holdings refresh failed.');
    fireEvent.click(within(error.parentElement!).getByRole('button', { name: /^retry$/i }));
    await waitFor(() => expect(client.getQueryState(['inventory', 1, 12])?.status).toBe('success'));
    expect(view.getByRole('button', { name: 'Retry' })).toBeDefined();
    expect(inventoryAttempts).toBe(2);
    expect(valuationAttempts).toBe(1);
  } finally {
    cleanup();
    client.clear();
    fetchSpy.mockRestore();
  }
});

test('shows the stack value but explains unavailable gain when a held purchase has unknown cost', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  client.setQueryData(['itemTypes'], []);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });
  client.setQueryData(['valuation'], {
    totalValue: 42,
    buyBalances: [
      { metal: 'silver', weight: 1, weight_unit: 'ozt', remaining_quantity: '1', remaining_purchase_cost: null },
    ],
    quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    const heading = view.getByRole('heading', { level: 1, name: 'Total stack value' });
    const summary = within(heading.parentElement!.parentElement!);
    expect(summary.getByText('$42.00')).toBeDefined();
    expect(summary.getByText('USD · Illustrative value')).toBeDefined();
    expect(summary.getByText('Unavailable')).toBeDefined();
    expect(summary.getByText('A held purchase has an unknown cost basis.')).toBeDefined();
    expect(summary.getByText(/Actual resale value may differ/)).toBeDefined();
    expect(summary.queryByText(/^Spot price snapshot/)).toBeNull();
    expect(summary.queryByRole('button', { name: /retry/i })).toBeNull();
  } finally {
    cleanup();
    client.clear();
  }
});

test.each([
  { scenario: 'no purchases', buyBalances: [] },
  {
    scenario: 'a fully sold purchase with unknown cost',
    buyBalances: [
      { metal: 'silver', weight: 1, weight_unit: 'ozt', remaining_quantity: '0', remaining_purchase_cost: null },
    ],
  },
])('shows the empty stack summary for $scenario', ({ buyBalances }) => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  client.setQueryData(['itemTypes'], []);
  client.setQueryData(['history', '30D'], { range: '30D', currency: 'USD', points: [] });
  client.setQueryData(['valuation'], {
    totalValue: 0,
    buyBalances,
    quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
  });
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    const heading = view.getByRole('heading', { level: 1, name: 'Total stack value' });
    const summary = within(heading.parentElement!.parentElement!);
    expect(summary.getByText('Your stack is empty.')).toBeDefined();
    expect(summary.getByText('Add your first purchase to see its estimated value.')).toBeDefined();
    expect(summary.getByText('USD')).toBeDefined();
    expect(summary.getByText('$0.00', { selector: 'p' })).toBeDefined();
    const gainRow = summary.getByText('Unrealized gain/loss').closest('p')!;
    expect(within(gainRow).getByText('$0.00')).toBeDefined();
    expect(summary.queryByText(/^Spot price snapshot/)).toBeNull();
    expect(summary.queryByText(/Actual resale value may differ/)).toBeNull();
    expect(summary.queryByRole('button', { name: /retry/i })).toBeNull();
  } finally {
    cleanup();
    client.clear();
  }
});

test('selecting Jan 6 highlights both points and shows stack value and cost basis in one tooltip', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(['inventory', 1, 12], { inventory: [], total: 0 });
  client.setQueryData(['itemTypes'], []);
  client.setQueryData(['valuation'], {
    totalValue: 42,
    buyBalances: [
      { metal: 'silver', weight: 1, weight_unit: 'ozt', remaining_quantity: '1', remaining_purchase_cost: '35.00' },
    ],
    quote: { timestamp: '2026-01-06T20:00:00Z', currency: 'USD', unit: 'toz', prices: { gold: 4000, silver: 42 } },
  });
  client.setQueryData(['history', '30D'], {
    currency: 'USD',
    range: '30D',
    points: [
      { date: '2026-01-05', totalValue: 40, costBasis: '35.00', quoteTimestamps: { silver: 1767571200 } },
      { date: '2026-01-06', totalValue: 42, costBasis: '35.00', quoteTimestamps: { silver: 1767657600 } },
    ],
  });
  const bounds = mockChartBounds();
  const Home = Route.options.component!;
  try {
    const view = render(
      <QueryClientProvider client={client}>
        <Home />
      </QueryClientProvider>,
    );
    expect(view.getByText('Spot price snapshot · 06 Jan 2026, 20:00 UTC')).toBeDefined();
    const chart = view.getByRole('application');
    await waitFor(() => expect(chart.querySelectorAll('.recharts-line-curve')).toHaveLength(2));
    fireEvent.focus(chart);
    await view.findByText('5 Jan 2026 UTC');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    await waitFor(() => {
      const tooltip = within(view.getByText('6 Jan 2026 UTC').closest<HTMLElement>('[role="status"]')!);
      expect(tooltip.getByText('6 Jan 2026 UTC')).toBeDefined();
      expect(tooltip.getByText('Stack value').textContent).toContain('$42.00');
      expect(tooltip.getByText('Cost basis').textContent).toContain('$35.00');
      expect(tooltip.getByText('Silver quote · 6 Jan')).toBeDefined();
      const markers = chart.querySelectorAll('.recharts-active-dot circle');
      expect(markers).toHaveLength(2);
      expect(markers[0].getAttribute('cx')).toBe(markers[1].getAttribute('cx'));
      expect(markers[0].getAttribute('cy')).not.toBe(markers[1].getAttribute('cy'));
    });
  } finally {
    cleanup();
    client.clear();
    bounds.mockRestore();
  }
});

test('history keeps gaps independent and marks isolated values including zero', async () => {
  const bounds = mockChartBounds();
  try {
    const points = [
      { totalValue: 40, costBasis: null },
      { totalValue: 42, costBasis: '35' },
      { totalValue: null, costBasis: '35' },
      { totalValue: 0, costBasis: null },
      { totalValue: null, costBasis: '20' },
    ].map((point, i) => ({ ...point, date: `2026-01-0${i + 1}`, quoteTimestamps: {} }));
    const view = render(<Chart points={points} />);
    const chart = view.getByRole('application');
    await waitFor(() => {
      const curves = chart.querySelectorAll('.recharts-line-curve');
      expect(curves).toHaveLength(2);
      for (const curve of curves) expect(curve.getAttribute('d')!.match(/M/g)).toHaveLength(2);
      const dots = chart.querySelectorAll('.recharts-line-dot');
      expect(dots).toHaveLength(2);
      expect(dots[0].getAttribute('cy')).toBe(view.getByText('$0').parentElement!.getAttribute('y'));
      expect(Number(dots[1].getAttribute('cx'))).toBeGreaterThan(Number(dots[0].getAttribute('cx')));
    });
  } finally {
    cleanup();
    bounds.mockRestore();
  }
});

test('tooltip shows the stack value when cost basis is unavailable', async () => {
  const bounds = mockChartBounds();
  try {
    const point = { date: '2025-06-01', totalValue: 42, costBasis: null, quoteTimestamps: { silver: 1748736000 } };
    const view = render(<Chart points={[point]} />);
    const chart = view.getByRole('application');
    await waitFor(() => expect(chart.querySelectorAll('.recharts-line-dot')).toHaveLength(1));
    fireEvent.focus(chart);
    const tooltip = within(await view.findByRole('status'));
    expect(tooltip.getByText('Stack value').textContent).toContain('$42.00');
    expect(tooltip.getByText('Cost basis').textContent).toContain('Unavailable');
    expect(tooltip.getByText(/missing its total paid/)).toBeDefined();
  } finally {
    cleanup();
    bounds.mockRestore();
  }
});
