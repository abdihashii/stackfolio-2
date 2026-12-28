import type { ComponentProps } from 'react';

const headerHeight = 41;
const rowHeight = 100;

type TableProps = ComponentProps<'table'> & {
  /** Reserve space for short pages without stretching rows or adding empty records. */
  minRows?: number;
};

export function Table({ minRows, className = '', ...props }: TableProps) {
  const table = (
    <table
      {...props}
      className={`w-full table-fixed border-collapse text-left text-sm/5 wrap-anywhere text-foreground tabular-nums ${className}`}
    />
  );

  return minRows ? <div style={{ minHeight: headerHeight + minRows * rowHeight }}>{table}</div> : table;
}

export function TableHeader({ className = '', style, ...props }: ComponentProps<'thead'>) {
  return (
    <thead {...props} style={{ height: headerHeight, ...style }} className={`border-b border-border ${className}`} />
  );
}

export function TableBody({ className = '', ...props }: ComponentProps<'tbody'>) {
  return <tbody {...props} className={`divide-y divide-border ${className}`} />;
}

export function TableRow({ className = '', ...props }: ComponentProps<'tr'>) {
  return <tr {...props} className={`align-middle ${className}`} />;
}

export function TableHead({ className = '', ...props }: ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      {...props}
      className={`py-3 pe-4 text-start text-xs/4 font-normal tracking-[0.06em] text-muted-foreground uppercase last:pe-0 ${className}`}
    />
  );
}

export function TableCell({ className = '', style, ...props }: ComponentProps<'td'>) {
  return <td {...props} style={{ height: rowHeight, ...style }} className={`py-3 pe-4 last:pe-0 ${className}`} />;
}
