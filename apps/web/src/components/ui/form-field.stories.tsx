import { useState } from 'react';
import { expect } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { FormField } from './form-field';

const meta = preview.meta({
  component: FormField,
  args: {
    label: 'Quantity',
    children: (control) => <input {...control} className="min-w-0 border" />,
  },
  argTypes: { children: { control: false } },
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
        />
        <p id="guidance">Use whole numbers.</p>
        <button type="button" onClick={() => setInvalid(!invalid)}>
          Toggle error
        </button>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Quantity' });
    const toggle = canvas.getByRole('button', { name: 'Toggle error' });
    const top = toggle.getBoundingClientRect().top;
    await expect(input).toHaveAttribute('id', 'quantity');
    await expect(input).toHaveAccessibleDescription('Use whole numbers.');
    await userEvent.click(toggle);
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription('Use whole numbers. Enter a quantity.');
    await expect(canvas.getByText('Enter a quantity.')).toHaveAttribute('aria-live', 'polite');
    await expect(toggle.getBoundingClientRect().top).toBe(top);
    await userEvent.click(toggle);
    await expect(input).toHaveAccessibleDescription('Use whole numbers.');
  },
});

export const WrappedError = meta.story({
  args: {
    label: 'Total paid (USD, optional)',
    error: 'Enter a nonnegative USD amount with at most two decimal places.',
  },
  render: (args) => (
    <div style={{ maxWidth: 220 }}>
      <FormField {...args} />
    </div>
  ),
});
