import { type ComponentProps, useState } from 'react';
import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Pagination } from './pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

const meta = preview.meta({
  component: Table,
  parameters: { controls: { include: ['minRows'] } },
});

const holdings = [
  ['American Silver Eagle, 1 oz', 'Silver · .999 purity', '20', '20 ozt', '$600.00'],
  ['Canadian Silver Maple Leaf, 1 oz', 'Silver · .9999 purity', '10', '10 ozt', '$300.00'],
  ['American Gold Buffalo, 1 oz', 'Gold · .9999 purity', '2', '2 ozt', '$6,000.00'],
  ['Generic silver bar, 10 oz, .999', 'Silver · .999 purity', '5', '50 ozt', '$1,500.00'],
  ['Generic silver round, 1 oz, .999', 'Silver · .999 purity', '3', '3 ozt', 'Unavailable'],
];

function HoldingsTable({ page = 1, ...args }: ComponentProps<typeof Table> & { page?: number }) {
  const start = (page - 1) * 4;
  return (
    <Table {...args} aria-label="Your stack">
      <TableHeader>
        <TableRow>
          <TableHead>Item / Specification</TableHead>
          <TableHead className="w-24">Qty</TableHead>
          <TableHead className="w-30">Weight</TableHead>
          <TableHead className="w-39">Value</TableHead>
          <TableHead className="w-25">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {holdings.slice(start, start + 4).map(([name, detail, quantity, weight, value]) => (
          <TableRow key={name}>
            <TableCell>
              <div className="text-base/5 font-medium">{name}</div>
              <div className="mt-2 text-xs text-muted-foreground uppercase">{detail}</div>
            </TableCell>
            <TableCell>{quantity}</TableCell>
            <TableCell>{weight}</TableCell>
            <TableCell className="font-medium">{value}</TableCell>
            <TableCell className="text-right">Manage</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export const Holdings = meta.story({
  args: { minRows: 4 },
  render: (args) => (
    <div className="mx-auto max-w-226">
      <HoldingsTable {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation')).not.toBeInTheDocument();
    const rows = canvas.getAllByRole('row');
    await expect(rows).toHaveLength(5);
    const columns = canvas.getAllByRole('columnheader');
    for (const [index, cell] of canvas.getAllByRole('cell').slice(0, columns.length).entries()) {
      await expect(cell.getBoundingClientRect().left).toBe(columns[index].getBoundingClientRect().left);
    }
  },
});

export const Transactions = meta.story({
  args: { minRows: 2 },
  render: (args) => (
    <div className="mx-auto max-w-328">
      <Table {...args} aria-label="Transaction history">
        <TableHeader>
          <TableRow>
            <TableHead className="w-30">Type</TableHead>
            <TableHead className="w-25">Quantity</TableHead>
            <TableHead className="w-38">Total paid</TableHead>
            <TableHead className="w-75/328">Effective date</TableHead>
            <TableHead>From this purchase</TableHead>
            <TableHead className="w-74/328">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Sale</TableCell>
            <TableCell>−2</TableCell>
            <TableCell />
            <TableCell>01 Jun 2026</TableCell>
            <TableCell />
            <TableCell>Edit · Delete</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Purchase</TableCell>
            <TableCell>+2</TableCell>
            <TableCell>$100.00</TableCell>
            <TableCell>12 Mar 2026</TableCell>
            <TableCell>2 of 2 remaining</TableCell>
            <TableCell>Sell · Edit · Delete</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
  play: async ({ canvas }) => {
    const columns = canvas.getAllByRole('columnheader');
    const cells = canvas.getAllByRole('cell');
    await expect(columns).toHaveLength(6);
    await expect(cells).toHaveLength(12);
    await expect(cells[2]).toBeEmptyDOMElement();
    await expect(cells[4]).toBeEmptyDOMElement();
    await expect(cells[5].offsetLeft).toBe(cells[11].offsetLeft);
  },
});

export const LongName = meta.story({
  render: (args) => (
    <div className="mx-auto max-w-226">
      <Table {...args} aria-label="Holdings by name">
        <TableHeader>
          <TableRow>
            <TableHead className="w-80">Item</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>
              Canadian Silver Maple Leaf collectors edition with individual numbered certificates and original
              presentation packaging from the Royal Canadian Mint, 1 oz
            </TableCell>
            <TableCell>2</TableCell>
            <TableCell>$60.00</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
  play: async ({ canvas }) => {
    const cell = canvas.getAllByRole('cell')[0];
    await expect(cell.offsetHeight).toBeGreaterThan(100);
    await expect(cell.scrollWidth).toBeLessThanOrEqual(cell.clientWidth);
  },
});

export const WithPagination = meta.story({
  args: { minRows: 4 },
  render: function PaginatedHoldings(args) {
    const [page, setPage] = useState(1);
    return (
      <div className="mx-auto max-w-226">
        <HoldingsTable {...args} page={page} />
        <Pagination
          page={page}
          pageSize={4}
          total={holdings.length}
          label="items"
          onPageChange={setPage}
          onRetry={fn()}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const footer = canvas.getByRole('navigation');
    const top = footer.getBoundingClientRect().top;
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(canvas.getByText('Unavailable')).toBeVisible();
    await expect(canvas.getAllByRole('row')).toHaveLength(2);
    await expect(canvas.getAllByRole('row')[1].offsetHeight).toBe(100);
    await expect(footer.getBoundingClientRect().top).toBe(top);
    await userEvent.click(canvas.getByRole('button', { name: 'Previous' }));
  },
});
