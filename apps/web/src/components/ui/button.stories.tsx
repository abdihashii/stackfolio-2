import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Button } from './button';
import { AddIcon } from './icons';

const meta = preview.meta({
  component: Button,
  args: {
    variant: 'primary',
    children: 'Add item',
    icon: <AddIcon />,
    disabled: false,
    loading: false,
    loadingLabel: 'Adding…',
    onClick: fn(),
  },
  argTypes: {
    children: { name: 'label', control: 'text' },
    icon: { table: { disable: true } },
    onClick: { table: { disable: true } },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 264, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: String(args.children) });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(1);

    await userEvent.keyboard(' ');
    await expect(args.onClick).toHaveBeenCalledTimes(2);

    await userEvent.hover(button);
    await userEvent.pointer({ target: button, keys: '[MouseLeft>]' });
    await expect(args.onClick).toHaveBeenCalledTimes(2);
    await userEvent.pointer({ target: button, keys: '[/MouseLeft]' });
    await expect(args.onClick).toHaveBeenCalledTimes(3);
  },
});

export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('button', { name: String(args.children) })).toBeDisabled();
  },
});

export const Loading = meta.story({
  args: { loading: true },
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole('button', { name: args.loadingLabel });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
  },
});

const secondary = {
  variant: 'secondary',
  children: 'Cancel',
  icon: null,
  loadingLabel: 'Canceling…',
} as const;

const destructive = {
  variant: 'destructive',
  children: 'Delete sale',
  icon: (
    <svg
      aria-hidden="true"
      className="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
    </svg>
  ),
  loadingLabel: 'Deleting…',
} as const;

export const Secondary = Default.extend({ args: secondary });
export const SecondaryDisabled = Disabled.extend({ args: secondary });
export const SecondaryLoading = Loading.extend({ args: secondary });

export const Destructive = Default.extend({ args: destructive });
export const DestructiveDisabled = Disabled.extend({ args: destructive });
export const DestructiveLoading = Loading.extend({ args: destructive });
