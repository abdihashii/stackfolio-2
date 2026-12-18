import { Combobox as Base } from '@base-ui/react/combobox';
import { type ReactNode, type Ref, useRef, useState } from 'react';

import { CheckIcon } from './icons';

type Option = { label: string; value: string };
type Group = { label: string; icon?: ReactNode; items: Option[] };

type ComboboxProps = {
  items: Group[];
  value: string | null;
  onValueChange: (value: string | null) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLButtonElement>;
  disabled?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyDescription?: string;
  id?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
};

export function Combobox({
  items,
  value,
  onValueChange,
  onBlur,
  disabled,
  placeholder = 'Select an item',
  searchPlaceholder = 'Search items...',
  emptyDescription,
  ...trigger
}: ComboboxProps) {
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const focused = useRef(false);
  const selected = items.flatMap((group) => group.items).find((item) => item.value === value) ?? null;

  function clearSearch() {
    setQuery('');
    search.current?.focus();
  }

  function leaveField() {
    if (!focused.current) return;
    focused.current = false;
    onBlur?.();
  }

  return (
    <Base.Root<Option>
      items={items}
      disabled={disabled}
      value={selected}
      onValueChange={(item) => onValueChange(item?.value ?? null)}
      inputValue={query}
      onInputValueChange={setQuery}
      onOpenChange={(open, { reason }) => {
        if (open) {
          focused.current = true;
        } else {
          setQuery('');
          if (reason === 'focus-out' || reason === 'outside-press') leaveField();
        }
      }}
    >
      <Base.Trigger
        {...trigger}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={(event) => {
          if (
            (!search.current || event.relatedTarget !== search.current) &&
            event.currentTarget.getAttribute('aria-expanded') !== 'true'
          )
            leaveField();
        }}
        className="flex h-11.5 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-left text-[13px] text-foreground focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:outline-hidden enabled:hover:border-field-hover disabled:bg-field-disabled disabled:text-field-disabled-foreground aria-expanded:border-foreground aria-invalid:border-error!"
      >
        <span className="truncate">
          {selected?.label ?? <span className="text-muted-foreground">{placeholder}</span>}
        </span>
        <svg
          aria-hidden="true"
          className="size-4 shrink-0 in-aria-expanded:rotate-180"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner sideOffset={6} align="start" className="z-50 w-(--anchor-width) max-w-(--available-width)">
          <Base.Popup
            aria-label={placeholder}
            className="flex max-h-(--available-height) flex-col overflow-hidden rounded-lg border border-border bg-surface p-1.5 text-[13px] text-foreground shadow-popover"
          >
            <div className="flex h-10 shrink-0 items-center gap-2 rounded border border-border px-2.5 text-muted-foreground focus-within:border-foreground">
              <svg
                aria-hidden="true"
                className="size-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
              <Base.Input
                ref={search}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="h-full min-w-0 flex-1 text-foreground outline-hidden placeholder:text-muted-foreground"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  tabIndex={-1}
                  onClick={clearSearch}
                  className="-mr-2 size-8 text-lg"
                >
                  ×
                </button>
              )}
            </div>
            <Base.Empty className="overflow-auto text-center">
              {query && (
                <div className="grid justify-items-center gap-2 py-6">
                  <span className="font-medium">No matching items</span>
                  {emptyDescription && <span className="text-muted-foreground">{emptyDescription}</span>}
                  <button type="button" onClick={clearSearch} className="min-h-6 underline underline-offset-2">
                    <span aria-hidden="true">× </span>Clear search
                  </button>
                </div>
              )}
            </Base.Empty>
            <Base.List aria-label={placeholder} className="overflow-y-auto overscroll-contain">
              {(group: Group) => (
                <Base.Group key={group.label} items={group.items} className="border-border not-first:border-t">
                  <Base.GroupLabel className="flex h-9.5 items-center gap-2 px-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {group.icon}
                    {group.label}
                  </Base.GroupLabel>
                  <Base.Collection>
                    {(item: Option) => (
                      <Base.Item
                        key={item.value}
                        value={item}
                        className="flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 wrap-anywhere select-none active:bg-interactive-pressed data-highlighted:bg-interactive-hover data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-foreground data-selected:bg-field-disabled data-selected:data-highlighted:bg-interactive-pressed"
                      >
                        {item.label}
                        <Base.ItemIndicator>
                          <CheckIcon />
                        </Base.ItemIndicator>
                      </Base.Item>
                    )}
                  </Base.Collection>
                </Base.Group>
              )}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
