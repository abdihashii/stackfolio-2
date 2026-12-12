import { useId } from 'react';

import type { HistoryRange } from '@/types/inventory.types';

import { H2 } from './ui/h2';
import { ValueHistoryIcon } from './ui/icons';

type HistoryHeaderProps = {
  range: HistoryRange;
  onRangeChange: (range: HistoryRange) => void;
};

export function HistoryHeader({ range, onRangeChange }: HistoryHeaderProps) {
  const groupName = useId();

  return (
    <div className="space-y-3 text-foreground">
      <div className="flex items-center gap-1.5">
        <ValueHistoryIcon />
        <H2>Historical stack value</H2>
      </div>
      <fieldset className="flex gap-1.5">
        <legend className="sr-only">Chart range</legend>
        {(['30D', '1Y', 'ALL'] as const).map((value) => (
          <label
            key={value}
            className="flex h-11 min-w-12 cursor-pointer items-center justify-center rounded-md border border-border bg-surface text-sm font-medium has-checked:border-foreground has-checked:bg-foreground has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
          >
            <input
              type="radio"
              name={groupName}
              className="sr-only"
              checked={range === value}
              onChange={() => onRangeChange(value)}
            />
            {value === 'ALL' ? 'All' : value}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
