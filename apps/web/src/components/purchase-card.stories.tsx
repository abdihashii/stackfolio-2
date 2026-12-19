import { type ComponentProps, useEffect } from 'react';
import { expect, fn } from 'storybook/test';

import { useBuyForm } from '@/hooks/use-purchase-item';

import preview from '../../.storybook/preview';
import { PurchaseCard } from './purchase-card';

const eagle = {
  id: 'f50135ed-602b-42af-96b3-46c656b508d5',
  name: 'American Silver Eagle, 1 oz',
  metal: 'silver',
  weight: 1,
  weight_unit: 'ozt',
  purity: 0.999,
} as const;
function Preview({ invalid, ...args }: Omit<ComponentProps<typeof PurchaseCard>, 'form'> & { invalid?: boolean }) {
  const form = useBuyForm();
  const { reset, trigger } = form;
  useEffect(() => {
    if (!args.itemTypes?.length || args.confirmation) return;
    reset({
      item_type_id: eagle.id,
      quantity: 1,
      acquisition_date: '10/12/2020',
      total_paid: invalid ? '12.345' : args.saving || args.failure ? '100.00' : '',
    });
    if (invalid) void trigger('total_paid');
  }, [args.itemTypes, args.confirmation, args.saving, args.failure, invalid, reset, trigger]);
  return <PurchaseCard {...args} form={form} />;
}

const meta = preview.meta({
  component: Preview,
  parameters: { controls: { disable: true } },
  args: {
    itemTypes: [eagle],
    retryCatalog: fn(async () => ({ isSuccess: false })),
    clearConfirmation: fn(),
    onSubmit: fn(),
  },
});

export const Ready = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add item' }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      item_type_id: eagle.id,
      quantity: 1,
      acquisition_date: '2020-10-12',
      total_paid: undefined,
    });
  },
});
export const Saving = meta.story({ args: { saving: true } });
export const Success = meta.story({
  args: { confirmation: '1 × American Silver Eagle, 1 oz added to your stack.' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('Quantity'), '2');
    await expect(args.clearConfirmation).toHaveBeenCalled();
  },
});
export const Rejected = meta.story({ args: { failure: 'rejected' } });
export const Unknown = meta.story({
  args: { failure: 'unknown' },
  play: async ({ canvas, userEvent, args }) => {
    const quantity = canvas.getByLabelText('Quantity');
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '2{Enter}');
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'I’ve checked, retry purchase' }));
    await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    await expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ quantity: 2 }));
  },
});
export const InventoryRefreshRequired = meta.story({
  args: { failure: 'unknown', needsRefresh: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'I’ve checked, retry purchase' })).toBeDisabled();
  },
});
export const CatalogLoading = meta.story({ args: { itemTypes: undefined } });
export const CatalogEmpty = meta.story({ args: { itemTypes: [] } });
export const CatalogFailure = meta.story({ args: { itemTypes: undefined, catalogFailed: true } });
export const InvalidReceipt = meta.story({
  args: { invalid: true },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText('Enter a nonnegative USD amount with at most two decimal places.'),
    ).toBeVisible();
  },
});
