import { useState } from 'react';
import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Pagination } from './pagination';

const meta = preview.meta({
  component: Pagination,
  args: {
    page: 1,
    pageSize: 4,
    total: 10,
    label: 'items',
    onPageChange: fn(),
    onRetry: fn(),
  },
  argTypes: {
    label: { control: 'select', options: ['items', 'transactions'] },
    onPageChange: { table: { disable: true } },
    onRetry: { table: { disable: true } },
  },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-226">
        <Story />
      </div>
    ),
  ],
});

export const First = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Showing 1–4 of 10 items')).toBeVisible();
    const previous = canvas.getByRole('button', { name: 'Previous' });
    const next = canvas.getByRole('button', { name: 'Next' });
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    if (canvas.getByRole('navigation').clientWidth >= 640) {
      await expect(previous.offsetWidth).toBe(112);
      await expect(next.offsetWidth).toBe(112);
      const page = canvas.getByText('Page 1 of 3').getBoundingClientRect();
      await expect(page.left - previous.getBoundingClientRect().right).toBe(16);
      await expect(next.getBoundingClientRect().left - page.right).toBe(16);
    }
    await userEvent.tab();
    await expect(next).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onPageChange).toHaveBeenCalledWith(2);
  },
});

export const Middle = meta.story({
  args: { page: 2 },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Page 2 of 3')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Previous' }));
    await expect(args.onPageChange).toHaveBeenCalledWith(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(args.onPageChange).toHaveBeenLastCalledWith(3);
  },
});

export const Last = meta.story({
  args: { page: 2, pageSize: 2, total: 3, label: 'transactions' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Showing 3–3 of 3 transactions')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
  },
});

export const Single = meta.story({
  args: { total: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Showing 1–1 of 1 item')).toBeVisible();
    await expect(canvas.getByText('Page 1 of 1')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
  },
});

export const Disabled = meta.story({
  args: { page: 2, disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
  },
});

export const Loading = meta.story({
  args: { page: 2, loading: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Showing 5–8 of 10 items')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading page');
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await userEvent.keyboard('{Enter}');
    await expect(args.onPageChange).not.toHaveBeenCalled();
    await expect(canvas.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
  },
});

export const LoadFailure = meta.story({
  args: { page: 2, error: 'Couldn’t load page 3. Still showing page 2.' },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Couldn’t load page 3. Still showing page 2.');
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
    await expect(args.onPageChange).not.toHaveBeenCalled();
  },
});

export const Empty = meta.story({
  args: { total: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation')).not.toBeInTheDocument();
  },
});

export const PageTransition = meta.story({
  args: { page: 9, pageSize: 2, total: 100, label: 'transactions' },
  render: function Interactive(args) {
    const [page, setPage] = useState(args.page);
    const [failed, setFailed] = useState(false);
    return (
      <Pagination
        {...args}
        page={page}
        onPageChange={(value) => {
          setFailed(value === 10);
          if (value !== 10) setPage(value);
          args.onPageChange(value);
        }}
        error={failed ? `Couldn’t load page 10. Still showing page ${page}.` : undefined}
        onRetry={() => {
          setFailed(false);
          setPage(10);
          args.onRetry();
        }}
      />
    );
  },
  play: async ({ canvas, userEvent, args }) => {
    const previous = canvas.getByRole('button', { name: 'Previous' });
    const next = canvas.getByRole('button', { name: 'Next' });
    const nav = canvas.getByRole('navigation');
    const layout = () => [previous.offsetLeft, next.offsetLeft, previous.offsetTop, nav.offsetHeight];
    const before = layout();
    await userEvent.click(next);
    await expect(args.onPageChange).toHaveBeenCalledWith(10);
    await expect(next).toHaveFocus();
    await expect(layout()).toEqual(before);
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Retry' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(nav).toHaveFocus();
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
    await expect(canvas.getByText('Page 10 of 50')).toBeVisible();
    await expect(layout()).toEqual(before);
    await userEvent.click(previous);
    await expect(layout()).toEqual(before);
  },
});
