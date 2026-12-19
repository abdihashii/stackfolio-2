import { type ComponentProps, useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Button } from './button';
import { Combobox } from './combobox';
import { FormField } from './form-field';
import { GoldIcon, SilverIcon } from './icons';
import { Input } from './input';

const eagle = 'f50135ed-602b-42af-96b3-46c656b508d5';
const maple = 'fab67367-f66c-4812-b601-0469cf0055c0';
const searchPlaceholder = 'Search items';
const onSubmit = fn();
const meta = preview.meta({
  component: Combobox,
  parameters: { controls: { include: ['placeholder', 'searchPlaceholder', 'emptyDescription', 'disabled'] } },
  args: {
    items: [
      {
        label: 'Gold',
        icon: <GoldIcon />,
        items: [
          {
            value: 'c202c086-4190-44e7-b963-7da9e5c17651',
            label: 'American Gold Eagle, 1 oz',
            menuLabel: 'American Gold Eagle · 1 oz',
          },
          {
            value: 'bb33a52d-8977-4e38-a237-8713818fcb40',
            label: 'American Gold Buffalo, 1 oz',
            menuLabel: 'American Gold Buffalo · 1 oz',
          },
          {
            value: 'cd58c656-323b-41b5-a5c8-edac87431fa9',
            label: 'Canadian Gold Maple Leaf, 1 oz',
            menuLabel: 'Canadian Gold Maple Leaf · 1 oz',
          },
          {
            value: 'f8972330-ab87-443b-b103-81ca6c3aa23d',
            label: 'Generic gold bar, 1 oz',
            menuLabel: 'Generic gold bar · 1 oz',
          },
        ],
      },
      {
        label: 'Silver',
        icon: <SilverIcon />,
        items: [
          { value: eagle, label: 'American Silver Eagle, 1 oz', menuLabel: 'American Silver Eagle · 1 oz' },
          { value: maple, label: 'Canadian Silver Maple Leaf, 1 oz', menuLabel: 'Canadian Silver Maple Leaf · 1 oz' },
          {
            value: '24a60470-6e0d-444c-ac9b-ddbe43663397',
            label: 'Generic silver round, 1 oz',
            menuLabel: 'Generic silver round · 1 oz',
          },
          {
            value: '6cb404a1-c414-41ee-8bee-74d078ac661a',
            label: 'Generic silver bar, 1 oz',
            menuLabel: 'Generic silver bar · 1 oz',
          },
          {
            value: '535c5b14-dd7b-42d0-b73b-9ecf67133020',
            label: 'Generic silver bar, 10 oz',
            menuLabel: 'Generic silver bar · 10 oz',
          },
        ],
      },
    ],
    value: null,
    onValueChange: fn(),
    onBlur: fn(),
    disabled: false,
    placeholder: 'Select an item type',
    searchPlaceholder,
    emptyDescription: 'Try a coin name, metal, or weight.',
  },
  render: function Example(args: ComponentProps<typeof Combobox>) {
    const [value, setValue] = useState(args.value);
    const [touched, setTouched] = useState(false);
    return (
      <div className="mx-auto w-full max-w-84">
        <FormField label="Item type" error={touched && !value ? 'Select an item type.' : undefined}>
          {(control) => (
            <Combobox
              {...args}
              {...control}
              value={value}
              onValueChange={(next) => {
                setValue(next);
                args.onValueChange(next);
              }}
              onBlur={() => {
                setTouched(true);
                args.onBlur?.();
              }}
            />
          )}
        </FormField>
      </div>
    );
  },
});

async function focusedSearch(placeholder = searchPlaceholder) {
  const search = await screen.findByPlaceholderText(placeholder);
  await waitFor(() => expect(search).toHaveFocus());
  return search;
}

export const Default = meta.story({});

export const Selected = meta.story({ args: { value: eagle } });

export const LongSelection = Selected.extend({
  decorators: [
    (Story) => (
      <div className="w-40">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const label = canvas.getByText('American Silver Eagle, 1 oz');
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    await expect(label.clientHeight).toBeGreaterThan(20);
  },
});

export const Hover = Selected.extend({
  decorators: [
    (Story) =>
      import.meta.env.MODE === 'test' ? (
        <Story />
      ) : (
        <div className="[&_button:enabled:not(:focus-visible)[aria-expanded=false]]:border-field-hover">
          <Story />
        </div>
      ),
  ],
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox');
    if (import.meta.env.MODE === 'test') {
      const { userEvent } = await import('vitest/browser');
      await userEvent.hover(trigger);
      await expect(trigger.matches(':hover')).toBe(true);
    }
    await expect(trigger).toHaveStyle({ borderColor: 'rgb(104, 107, 112)' });
  },
});

export const KeyboardFocus = Selected.extend({
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const trigger = canvas.getByRole('combobox');
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveStyle({ borderColor: 'rgb(36, 38, 41)' });
  },
});

export const Open = meta.story({
  args: { value: eagle },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Item type'));
    await focusedSearch(args.searchPlaceholder);
    const selected = screen.getByRole('option', { selected: true });
    await expect(selected).toHaveTextContent('American Silver Eagle');
    await expect(selected).toHaveStyle({ backgroundColor: 'rgb(240, 240, 240)' });
    await expect(args.onBlur).not.toHaveBeenCalled();
  },
});

export const Filtered = meta.story({
  args: { value: eagle },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('combobox'));
    const search = await focusedSearch(args.searchPlaceholder);
    for (const query of ['American Gold Eagle · 1 oz', 'American Gold Eagle, 1 oz']) {
      await userEvent.type(search, query);
      await expect(screen.getAllByRole('option')).toHaveLength(1);
      await expect(screen.getByRole('option')).toHaveTextContent('American Gold Eagle');
      await userEvent.clear(search);
    }
    await userEvent.type(search, 'maple');
    await expect(screen.getAllByRole('option')).toHaveLength(2);
    await expect(screen.getByRole('option', { name: /Gold Maple Leaf/ })).toBeVisible();
    await expect(screen.getByRole('option', { name: /Silver Maple Leaf/ })).toBeVisible();
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
});

export const NoMatches = meta.story({
  args: { value: eagle },
  play: async ({ canvas, userEvent, args }) => {
    const trigger = canvas.getByRole('combobox');
    await userEvent.click(trigger);
    const search = await focusedSearch(args.searchPlaceholder);
    await userEvent.type(search, 'platinum');
    await expect(screen.getByText('No matching items')).toBeVisible();
    await userEvent.click(screen.getByText('Clear search'));
    await expect(search).toHaveFocus();
    await expect(screen.getAllByRole('option')).toHaveLength(9);
    await userEvent.keyboard('gold');
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await expect(search).toHaveFocus();
    await expect(search).toHaveValue('');
    await expect(trigger).toHaveTextContent('American Silver Eagle');
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('platinum');
  },
});

export const Invalid = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const trigger = canvas.getByRole('combobox');
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.tab();
    await expect(args.onBlur).toHaveBeenCalledOnce();
    await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    await expect(trigger).toHaveAccessibleDescription('Select an item type.');
  },
});

export const InvalidFocus = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    const trigger = canvas.getByRole('combobox');
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveStyle({ borderColor: 'rgb(174, 53, 53)' });
    await expect(trigger).toHaveAccessibleDescription('Select an item type.');
  },
});

export const Disabled = meta.story({
  args: { disabled: true, value: eagle },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox');
    await expect(trigger).toBeDisabled();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
});

export const FormIntegration = meta.story({
  decorators: [
    (Story) => (
      <form
        className="mx-auto grid max-w-84 gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <h2 className="font-semibold">Add to your stack</h2>
        <Story />
        <FormField label="Quantity">{(control) => <Input {...control} defaultValue="1" />}</FormField>
        <Button type="submit">Add item</Button>
      </form>
    ),
  ],
  play: async ({ canvas, userEvent, args, step }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Item type' });
    await step('Tab out to validate the empty field', async () => {
      await userEvent.tab();
      await userEvent.keyboard('{ArrowDown}');
      await focusedSearch(args.searchPlaceholder);
      await expect(args.onBlur).not.toHaveBeenCalled();
      await userEvent.tab();
      await waitFor(() => expect(canvas.getByLabelText('Quantity')).toHaveFocus());
      await expect(args.onBlur).toHaveBeenCalledOnce();

      await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    await step('Select across groups and clear the error', async () => {
      await userEvent.tab({ shift: true });
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      await focusedSearch(args.searchPlaceholder);
      await userEvent.keyboard('MAPLE');
      await expect(screen.getAllByRole('option')).toHaveLength(2);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      const highlighted = screen.getByRole('option', { name: /Silver Maple Leaf/ });
      await expect(highlighted).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' });
      await userEvent.hover(highlighted);
      await expect(highlighted).toHaveStyle({ outlineStyle: 'none' });
      await userEvent.keyboard('{Enter}');
      await expect(args.onValueChange).toHaveBeenCalledWith(maple);
      await waitFor(() => expect(trigger).toHaveFocus());
      await expect(trigger).toHaveTextContent('Canadian Silver Maple Leaf');
      await expect(trigger).toHaveAttribute('aria-invalid', 'false');
    });

    await step('Escape preserves the selection and focus', async () => {
      await userEvent.keyboard(' ');
      await focusedSearch(args.searchPlaceholder);
      await userEvent.keyboard('gold');
      await expect(screen.getAllByRole('group')).toHaveLength(1);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(trigger).toHaveFocus());
      await expect(trigger).toHaveTextContent('Canadian Silver Maple Leaf');

      await expect(args.onBlur).toHaveBeenCalledOnce();
      await expect(args.onValueChange).toHaveBeenCalledOnce();
    });

    await step('Dismiss outside and select with the pointer', async () => {
      await userEvent.click(trigger);
      await focusedSearch(args.searchPlaceholder);
      await userEvent.click(canvas.getByRole('heading'));
      await expect(args.onBlur).toHaveBeenCalledTimes(2);
      await waitFor(() =>
        expect(screen.queryByPlaceholderText(args.searchPlaceholder ?? searchPlaceholder)).not.toBeInTheDocument(),
      );
      await userEvent.click(trigger);
      await focusedSearch(args.searchPlaceholder);
      await userEvent.click(screen.getByRole('option', { name: 'American Silver Eagle · 1 oz' }));
      await expect(args.onValueChange).toHaveBeenLastCalledWith(eagle);
    });
    await step('With no matches, Tab reaches Clear search before Quantity', async () => {
      await waitFor(() => expect(trigger).toHaveFocus());
      await userEvent.keyboard('{Enter}');
      await focusedSearch(args.searchPlaceholder);
      await userEvent.keyboard('platinum');
      await userEvent.tab();
      await expect(screen.getByText('Clear search')).toHaveFocus();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await userEvent.tab();
      await waitFor(() => expect(canvas.getByLabelText('Quantity')).toHaveFocus());
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(trigger).toHaveTextContent('American Silver Eagle');
    });
    await expect(onSubmit).not.toHaveBeenCalled();
  },
});
