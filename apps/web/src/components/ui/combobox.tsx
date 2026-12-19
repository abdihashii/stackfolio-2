import { Combobox as Base } from '@base-ui/react/combobox';
import { type ReactNode, type Ref, useRef, useState } from 'react';

import { CheckIcon } from './icons';

type Option = { label: string; menuLabel?: string; value: string };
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

const clearIcon = (
  <svg
    aria-hidden="true"
    className="size-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
  >
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export function Combobox({
  items,
  value,
  onValueChange,
  onBlur,
  disabled,
  placeholder = 'Select an item',
  searchPlaceholder = 'Search items',
  emptyDescription,
  ...trigger
}: ComboboxProps) {
  const { contains } = Base.useFilter();
  const [query, setQuery] = useState('');
  const [keyboardHighlight, setKeyboardHighlight] = useState(false);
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
      filter={(item, query) =>
        contains(item.label, query) || (item.menuLabel != null && contains(item.menuLabel, query))
      }
      disabled={disabled}
      value={selected}
      onValueChange={(item) => onValueChange(item?.value ?? null)}
      inputValue={query}
      onInputValueChange={setQuery}
      onItemHighlighted={(_, { reason }) => setKeyboardHighlight(reason === 'keyboard')}
      onOpenChange={(open, { reason }) => {
        if (open) {
          focused.current = true;
        } else {
          setKeyboardHighlight(false);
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
        className="flex min-h-11.5 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-field-border bg-surface px-3 text-left text-sm/5 text-foreground focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-hidden enabled:hover:not-focus-visible:not-aria-expanded:border-field-hover disabled:border-border disabled:bg-field-disabled disabled:text-field-disabled-foreground aria-expanded:border-foreground aria-invalid:border-error!"
      >
        <span className={selected || disabled ? 'wrap-anywhere' : 'wrap-anywhere text-muted-foreground'}>
          {selected?.label ?? placeholder}
        </span>
        <svg
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground in-aria-expanded:rotate-180"
          viewBox="0 0 24 24"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          stroke="currentColor"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner sideOffset={16} align="start" className="z-50 w-(--anchor-width) max-w-(--available-width)">
          <Base.Popup
            aria-label={placeholder}
            className="flex max-h-(--available-height) flex-col overflow-hidden rounded-lg border border-border bg-surface p-1.5 text-sm/5 text-foreground shadow-popover"
          >
            <div className="flex h-10 shrink-0 items-center gap-2.5 rounded border border-border px-2.5 text-muted-foreground focus-within:border-foreground">
              <svg
                aria-hidden="true"
                className="size-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path d="M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0" strokeLinecap="round" />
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
                  className="-mx-2 grid size-8 place-items-center"
                >
                  {clearIcon}
                </button>
              )}
            </div>
            <Base.Empty className="overflow-auto text-center">
              {query && (
                <div className="grid justify-items-center gap-2.5 px-4 py-7">
                  <span className="font-medium">No matching items</span>
                  {emptyDescription && <span className="text-muted-foreground">{emptyDescription}</span>}
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="flex items-center gap-1.5 pt-1.5 font-medium underline underline-offset-2"
                  >
                    {clearIcon}Clear search
                  </button>
                </div>
              )}
            </Base.Empty>
            <Base.List aria-label={placeholder} className="overflow-y-auto overscroll-contain">
              {(group: Group) => (
                <Base.Group key={group.label} items={group.items} className="border-border not-first:border-t">
                  <Base.GroupLabel className="flex items-center gap-2 px-2.5 pt-3 pb-2 text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                    {group.icon}
                    {group.label}
                  </Base.GroupLabel>
                  <Base.Collection>
                    {(item: Option) => (
                      <Base.Item
                        key={item.value}
                        value={item}
                        onPointerMove={() => setKeyboardHighlight(false)}
                        className={`flex min-h-9 cursor-pointer items-center gap-2 rounded px-2.5 py-2 wrap-anywhere select-none active:bg-interactive-pressed data-selected:not-active:bg-field-disabled ${
                          keyboardHighlight
                            ? 'data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-foreground data-highlighted:not-active:bg-interactive-hover data-selected:data-highlighted:bg-interactive-pressed'
                            : 'hover:not-active:bg-interactive-hover data-selected:hover:bg-interactive-pressed'
                        }`}
                      >
                        <span className="min-w-0 flex-1">{item.menuLabel ?? item.label}</span>
                        <span className="w-3.5 shrink-0 [&_svg]:size-3.5">
                          <Base.ItemIndicator>
                            <CheckIcon />
                          </Base.ItemIndicator>
                        </span>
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
