import { expect, fn, screen, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Button } from './button';
import { InfoIcon } from './icons';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

const meta = preview.meta({
  component: Popover,
  parameters: { layout: 'centered' },
});

const triggerClasses =
  'h-12 max-w-[90vw] rounded-md border border-field-hover bg-surface px-6 text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-offset-2';

export const TextOnly = meta.story({
  render: () => (
    <Popover>
      <PopoverTrigger className={`${triggerClasses} w-[178px]`}>Currency</PopoverTrigger>
      <PopoverContent aria-label="Currency">Prices are shown in USD.</PopoverContent>
    </Popover>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Currency' });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(await screen.findByRole('dialog', { name: 'Currency' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.keyboard(' ');
    await expect(await screen.findByText('Prices are shown in USD.')).toBeVisible();
  },
});

const onViewHistory = fn();
export const WithAction = meta.story({
  render: () => (
    <Popover>
      <PopoverTrigger className={`${triggerClasses} w-[274px]`}>Price details</PopoverTrigger>
      <PopoverContent aria-label="Price details" className="grid w-68 gap-3">
        <p>Stack value uses the latest available spot prices. Actual resale value may differ.</p>
        <Button onClick={onViewHistory}>View price history</Button>
      </PopoverContent>
    </Popover>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Price details' }));
    const action = await screen.findByRole('button', { name: 'View price history' });
    await waitFor(() => expect(action).toHaveFocus());
    await userEvent.click(action);
    await expect(onViewHistory).toHaveBeenCalledOnce();
  },
});

export const FieldHelp = meta.story({
  render: () => (
    <form className="grid w-84 max-w-[90vw] gap-2">
      <div className="flex items-center gap-1.5">
        <label htmlFor="total-paid" className="text-[13px] leading-4 font-medium">
          Total paid (USD, optional)
        </label>
        <Popover>
          <PopoverTrigger
            openOnHover
            delay={0}
            aria-label="About total paid"
            className="-m-1 rounded-full p-1 focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <InfoIcon />
          </PopoverTrigger>
          <PopoverContent side="top" aria-label="About total paid" className="w-74">
            Enter the whole purchase total, including premiums, tax, and shipping.
          </PopoverContent>
        </Popover>
      </div>
      <Input id="total-paid" inputMode="decimal" />
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'About total paid' });
    await expect(trigger).toHaveAttribute('type', 'button');
    await userEvent.hover(trigger);
    const help = await screen.findByRole('dialog', { name: 'About total paid' });
    await expect(help).toBeVisible();
    await userEvent.unhover(trigger);
    await waitFor(() => expect(help).not.toBeInTheDocument());
    await userEvent.click(trigger);
    const pinned = await screen.findByRole('dialog', { name: 'About total paid' });
    await userEvent.click(canvas.getByRole('textbox'));
    await waitFor(() => expect(pinned).not.toBeInTheDocument());
  },
});
