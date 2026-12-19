import { expect } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { FormField } from './form-field';
import { Input } from './input';

const meta = preview.meta({
  component: Input,
  argTypes: {
    placeholder: { control: 'text' },
    type: { control: 'select', options: ['text', 'number'] },
    disabled: { control: 'boolean' },
    'aria-invalid': { name: 'invalid', control: 'boolean' },
    'aria-label': { table: { disable: true } },
    inputMode: { table: { disable: true } },
    step: { table: { disable: true } },
    defaultValue: { table: { disable: true } },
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
  args: {
    'aria-label': 'Item name',
    placeholder: 'Enter an item name',
    type: 'text',
    disabled: false,
    'aria-invalid': false,
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Item name' });
    await expect(input).toHaveStyle({
      height: '46px',
      paddingLeft: '12px',
      borderRadius: '6px',
      fontSize: '14px',
      lineHeight: '20px',
      borderColor: 'rgb(133, 136, 140)',
    });
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.keyboard('Silver Eagle');
    await expect(input).toHaveValue('Silver Eagle');
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(input).toHaveValue('');
    await expect(input).not.toHaveFocus();
  },
});

export const Filled = meta.story({
  args: { 'aria-label': 'Item name', defaultValue: 'Silver Eagle' },
});

export const Hover = Filled.extend({
  args: { className: 'enabled:not-focus-visible:not-aria-invalid:border-field-hover' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toHaveStyle({ borderColor: 'rgb(104, 107, 112)' });
    await expect(input).toHaveValue('Silver Eagle');
  },
});

export const KeyboardFocus = meta.story({
  args: { 'aria-label': 'Quantity', defaultValue: '20', inputMode: 'numeric' },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await expect(input).toHaveStyle({ borderColor: 'rgb(36, 38, 41)' });
  },
});

export const InvalidFocus = KeyboardFocus.extend({
  args: { defaultValue: '1.5', 'aria-invalid': true },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await expect(input).toBeInvalid();
    await expect(input).toHaveStyle({ borderColor: 'rgb(174, 53, 53)' });
  },
});

export const Disabled = meta.story({
  args: { 'aria-label': 'Quantity', type: 'number', defaultValue: 20, disabled: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toBeDisabled();
    await expect(input).toHaveStyle({ borderColor: 'rgb(221, 222, 223)' });
  },
});

export const Quantity = meta.story({
  args: { type: 'number', step: 1, defaultValue: 20 },
  render: (args) => <FormField label="Quantity">{(control) => <Input {...args} {...control} />}</FormField>,
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole<HTMLInputElement>('spinbutton', { name: 'Quantity' });
    await userEvent.tab();
    await expect(input).toHaveFocus();
    input.stepUp();
    await expect(input).toHaveValue(21);
    input.stepDown();
    await expect(input).toHaveValue(20);
  },
});

export const TotalPaid = meta.story({
  args: { type: 'text', inputMode: 'decimal' },
  render: (args) => (
    <FormField label="Total paid (USD, optional)">{(control) => <Input {...args} {...control} />}</FormField>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Total paid (USD, optional)' });
    await expect(input).toHaveValue('');
    await userEvent.type(input, '0');
    await expect(input).toHaveValue('0');
    await userEvent.clear(input);
    await userEvent.type(input, '12.30');
    await expect(input).toHaveValue('12.30');
  },
});

export const WritingErrors = meta.story({
  render: () => (
    <div className="grid gap-3">
      <Input aria-label="Item name" aria-invalid="spelling" defaultValue="Sliver Eagel" />
      <Input aria-label="Notes" aria-invalid="grammar" defaultValue="Two coins was purchased." />
    </div>
  ),
  play: async ({ canvas }) => {
    for (const input of canvas.getAllByRole('textbox')) {
      await expect(input).toHaveStyle({ borderColor: 'rgb(174, 53, 53)' });
    }
  },
});

export const InvalidReceipt = meta.story({
  args: { type: 'text', inputMode: 'decimal', defaultValue: '12.345' },
  render: (args) => (
    <div style={{ maxWidth: 220 }}>
      <FormField
        label="Total paid (USD, optional)"
        error="Enter a nonnegative USD amount with at most two decimal places."
      >
        {(control) => <Input {...args} {...control} />}
      </FormField>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox');
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription('Enter a nonnegative USD amount with at most two decimal places.');
    await expect(input).toHaveValue('12.345');
    await expect(input).toHaveStyle({ borderColor: 'rgb(174, 53, 53)' });
  },
});
