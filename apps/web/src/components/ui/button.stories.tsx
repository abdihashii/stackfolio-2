import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { Button } from './button';
import { AddIcon } from './icons';

const meta = preview.meta({
  component: Button,
  args: {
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
      <div style={{ maxWidth: 336, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Add item' });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(1);

    await userEvent.hover(button);
    await userEvent.pointer({ target: button, keys: '[MouseLeft>]' });
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await userEvent.pointer({ target: button, keys: '[/MouseLeft]' });
    await expect(args.onClick).toHaveBeenCalledTimes(2);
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
