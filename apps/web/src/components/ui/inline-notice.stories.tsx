import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { RetryIcon } from './icons';
import { InlineNotice } from './inline-notice';

const meta = preview.meta({
  component: InlineNotice,
  argTypes: {
    variant: { control: 'select', options: ['success', 'error', 'warning', 'neutral'] },
    action: { table: { disable: true } },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 310, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
});

export const PurchaseAdded = meta.story({
  args: {
    variant: 'success',
    title: 'Purchase added',
    description: '1 American Silver Eagle added to your stack.',
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(args.description);
  },
});

export const PurchaseNotSaved = meta.story({
  args: {
    variant: 'error',
    title: 'Purchase not saved',
    description: 'Your entries are kept. Try again.',
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(args.title);
  },
});

export const CheckBeforeRetrying = meta.story({
  args: {
    variant: 'warning',
    title: 'Check before retrying',
    description: 'We couldn’t confirm whether this purchase saved. Check your stack before adding it again.',
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(args.description);
  },
});

export const EmptyCatalog = meta.story({
  args: {
    variant: 'neutral',
    title: 'No item types available',
    description: 'There’s nothing to select yet. Check again later.',
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(args.title);
  },
});

const retry = fn();

export const CatalogFailure = meta.story({
  args: {
    variant: 'error',
    title: 'Couldn’t load item types',
    description: 'Your entries are kept. Reload the catalog to continue.',
    action: (
      <button
        type="button"
        onClick={retry}
        className="flex h-11 w-fit cursor-pointer items-center gap-1.5 px-2 text-sm text-foreground underline focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:outline-hidden"
      >
        <RetryIcon />
        Retry catalog
      </button>
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Retry catalog' });
    await expect(canvas.getByRole('alert')).not.toContainElement(button);
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(retry).toHaveBeenCalledTimes(1);
  },
});
