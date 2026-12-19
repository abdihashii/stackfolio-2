import { useState } from 'react';
import { expect, screen, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { FormField } from './form-field';
import { Input } from './input';

const meta = preview.meta({
  component: FormField,
  args: {
    label: 'Quantity',
    children: (control) => <Input {...control} />,
  },
  argTypes: {
    label: { control: 'text', table: { type: { summary: 'ReactNode' } } },
    help: { control: 'text', type: 'string', description: 'Help shown beside the label in an info popover.' },
    reserveErrorSpace: { control: 'boolean' },
    error: { control: 'text', type: 'string', description: 'Inline validation message below the control.' },
    id: { table: { disable: true } },
    'aria-describedby': { table: { disable: true } },
    children: { table: { disable: true } },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 336, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    await userEvent.click(canvas.getByText('Quantity'));
    await expect(input).toHaveFocus();
    await expect(input).not.toHaveAttribute('aria-describedby');
    await expect(input).toBeValid();
    await userEvent.tab();
  },
});

export const Filled = meta.story({
  args: {
    label: 'Item name',
    children: (control) => <Input {...control} defaultValue="Silver Eagle" />,
  },
});

export const Required = meta.story({
  args: { error: 'Enter a quantity.' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription('Enter a quantity.');
  },
});

const receiptHelp = 'Enter the whole purchase total, including premiums, tax, and shipping.';

export const WithHelp = meta.story({
  args: {
    label: 'Total paid (USD, optional)',
    help: receiptHelp,
    children: (control) => <Input {...control} inputMode="decimal" />,
  },
  parameters: { layout: 'centered' },
  render: (args) => (
    <div className="w-84 max-w-[90vw]">
      <FormField {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Total paid (USD, optional)' });
    const trigger = canvas.getByRole('button', { name: 'About Total paid (USD, optional)' });
    await expect(input).toHaveAccessibleDescription(receiptHelp);
    await userEvent.click(canvas.getByText('Total paid (USD, optional)'));
    await expect(input).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: 'About Total paid (USD, optional)' });
    await expect(dialog).toHaveTextContent(receiptHelp);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.tab();
    await expect(input).toHaveFocus();
  },
});

export const HelpWithError = meta.story({
  args: {
    label: <span>Total paid</span>,
    help: receiptHelp,
    error: 'Enter at most two decimal places.',
    children: (control) => <Input {...control} defaultValue="12.345" />,
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Total paid' });
    await expect(input).toBeInvalid();
    await userEvent.hover(canvas.getByRole('button', { name: 'About Total paid' }));
    const dialog = await screen.findByRole('dialog', { name: 'About Total paid' });
    await expect(dialog).toBeVisible();
    await expect(input).toHaveAccessibleDescription(`${receiptHelp} Enter at most two decimal places.`);
    const error = canvas.getByText('Enter at most two decimal places.');
    await expect(error).toBeVisible();
    await waitFor(() => {
      const popup = dialog.getBoundingClientRect();
      for (const element of [input, error]) {
        const bounds = element.getBoundingClientRect();
        expect(popup.bottom <= bounds.top || popup.top >= bounds.bottom).toBe(true);
      }
    });
  },
});

export const MultipleFields = meta.story({
  render: (args) => (
    <>
      <FormField {...args} />
      <FormField label="Item type">
        {(control) => (
          <select {...control} disabled>
            <option>American Silver Eagle</option>
          </select>
        )}
      </FormField>
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    const select = canvas.getByRole('combobox', { name: 'Item type' });
    await expect(input.id).not.toBe(select.id);
    await expect(select).toBeDisabled();
    await userEvent.tab();
    await expect(input).toHaveFocus();
  },
});

export const CustomIds = meta.story({
  render: (args) => (
    <>
      <FormField {...args} id="quantity" error="Enter a quantity." />
      <FormField {...args} id="quantity-error" label="Quantity error message" />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('textbox', { name: 'Quantity' })).toHaveAccessibleDescription('Enter a quantity.');
    await userEvent.click(canvas.getByText('Quantity error message'));
    await expect(canvas.getByRole('textbox', { name: 'Quantity error message' })).toHaveFocus();
  },
});

export const Validation = meta.story({
  render: function ValidationExample(args) {
    const [invalid, setInvalid] = useState(false);
    return (
      <>
        <FormField
          {...args}
          id="quantity"
          aria-describedby="guidance"
          error={invalid ? 'Enter a quantity.' : undefined}
        >
          {(control) => (
            <Input
              {...control}
              onBlur={(event) => setInvalid(!event.currentTarget.value.trim())}
              onChange={() => setInvalid(false)}
            />
          )}
        </FormField>
        <span id="guidance" hidden>
          Use whole numbers.
        </span>
      </>
    );
  },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    const height = canvasElement.getBoundingClientRect().height;
    await expect(input).toHaveAttribute('id', 'quantity');
    await expect(input).toHaveAccessibleDescription('Use whole numbers.');
    await userEvent.click(input);
    await userEvent.tab();
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription('Use whole numbers. Enter a quantity.');
    await expect(canvas.getByText('Enter a quantity.')).toHaveAttribute('aria-live', 'polite');
    await expect(canvasElement.getBoundingClientRect().height).toBe(
      height + (args.reserveErrorSpace === false ? 9 + 20 : 0),
    );
    await userEvent.type(input, '1');
    await expect(input).toBeValid();
    await expect(canvasElement.getBoundingClientRect().height).toBe(height);
    await expect(input).toHaveAccessibleDescription('Use whole numbers.');
  },
});

export const WithoutReservedSpace = Validation.extend({
  args: { reserveErrorSpace: false },
});

const receiptError = 'Enter a nonnegative USD amount with at most two decimal places.';

export const WrappedError = meta.story({
  args: {
    label: 'Total paid (USD, optional)',
    error: receiptError,
    children: (control) => <Input {...control} inputMode="decimal" defaultValue="24.999" />,
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Total paid (USD, optional)' });
    await expect(input).toHaveAccessibleDescription(receiptError);
    await expect(canvas.getByText(receiptError).getBoundingClientRect().height).toBeGreaterThan(20);
  },
});
