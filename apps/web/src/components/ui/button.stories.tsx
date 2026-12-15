import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Button } from './button';

const meta = preview.meta({
  component: Button,
  args: {
    children: 'Add item',
    icon: (
      <svg
        aria-hidden="true"
        className="size-4"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      >
        <path d="M5 12h14M12 5v14" />
      </svg>
    ),
    disabled: false,
    loading: false,
    loadingLabel: 'Adding…',
    onClick: fn(),
  },
  argTypes: { icon: { control: false } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 336, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add item' }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
});

export const Hover = meta.story({
  render: (args) => <Button {...args} data-hover />,
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button');
    await expect(button).toHaveStyle({ backgroundColor: '#414347' });
  },
});

export const Pressed = meta.story({
  render: (args) => <Button {...args} data-hover data-pressed />,
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button');
    await expect(button).toHaveStyle({ backgroundColor: '#111214' });
  },
});

export const KeyboardFocus = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('button')).toHaveFocus();
  },
});

export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toBeDisabled();
  },
});

export const Loading = meta.story({
  args: { loading: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Adding…' });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
  },
});
