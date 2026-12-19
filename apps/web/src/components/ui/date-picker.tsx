import { type ComponentProps, useRef, useState } from 'react';

import { acquisitionDateTextSchema } from '@/types/form.schema';

import { Calendar } from './calendar';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

type DatePickerProps = Pick<
  ComponentProps<typeof Input>,
  'id' | 'ref' | 'disabled' | 'aria-describedby' | 'aria-invalid'
> & {
  value: string;
  onValueChange: (value: string) => void;
  onBlur?: () => void;
};

export function DatePicker({ value, onValueChange, onBlur, disabled, ...input }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const blurFrame = useRef<number | null>(null);
  const selected = acquisitionDateTextSchema.safeParse(value).data ?? null;

  if (disabled && open) setOpen(false);

  return (
    <div
      ref={field}
      className="relative"
      onBlur={({ relatedTarget }) => {
        if (blurFrame.current !== null) cancelAnimationFrame(blurFrame.current);
        if (relatedTarget) {
          blurFrame.current = null;
          if (!field.current?.contains(relatedTarget) && !popup.current?.contains(relatedTarget)) onBlur?.();
          return;
        }
        // The portal can briefly lose focus while switching calendar views.
        blurFrame.current = requestAnimationFrame(() => {
          blurFrame.current = null;
          const active = document.activeElement;
          if (field.current && !field.current.contains(active) && !popup.current?.contains(active)) onBlur?.();
        });
      }}
    >
      <Input
        {...input}
        disabled={disabled}
        className="pr-11!"
        placeholder="MM/DD/YYYY"
        value={value}
        onChange={({ currentTarget, nativeEvent }) => {
          let text = currentTarget.value;
          const pasted = nativeEvent instanceof InputEvent && nativeEvent.inputType === 'insertFromPaste';
          if ((pasted || text.length > value.length) && currentTarget.selectionStart === text.length) {
            text = text.replace(/^(\d{2})(\d{1,6})$/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d{1,4})$/, '$1/$2');
          }
          onValueChange(text);
        }}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          disabled={disabled}
          aria-label={selected ? `Change date, ${value}` : 'Choose date'}
          className="absolute inset-y-1 right-1 grid w-9 cursor-pointer place-items-center rounded focus-visible:outline-2 disabled:cursor-default disabled:text-field-disabled-foreground"
        >
          <svg
            aria-hidden="true"
            className="size-4"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 2v6m10-6v6M3 10h18" />
          </svg>
        </PopoverTrigger>
        <PopoverContent
          ref={popup}
          anchor={field}
          aria-label="Choose acquisition date"
          className="p-0! [&>div]:border-0 [&>div]:shadow-none"
          initialFocus={() =>
            popup.current?.querySelector<HTMLButtonElement>('[role="grid"] button[tabindex="0"]') ?? true
          }
        >
          <Calendar
            value={selected}
            onValueChange={(date) => {
              onValueChange(date ? date.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$2/$3/$1') : '');
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
