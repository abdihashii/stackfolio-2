import type { ComponentProps } from 'react';

import { Popover as BasePopover } from '@base-ui/react/popover';

export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;

type PopoverContentProps = ComponentProps<typeof BasePopover.Popup> &
  Pick<ComponentProps<typeof BasePopover.Positioner>, 'anchor' | 'side' | 'align' | 'sideOffset'>;

const contentClasses =
  'max-h-(--available-height) max-w-(--available-width) overflow-auto rounded-lg border border-border bg-surface p-3 text-[13px] leading-5 text-foreground shadow-popover';

export function PopoverContent({ anchor, side, align, sideOffset = 8, className, ...props }: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner anchor={anchor} side={side} align={align} sideOffset={sideOffset}>
        <BasePopover.Popup
          {...props}
          className={(state) =>
            [contentClasses, typeof className === 'function' ? className(state) : className].join(' ')
          }
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
