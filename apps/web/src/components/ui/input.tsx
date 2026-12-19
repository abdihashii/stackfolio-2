import type { ComponentProps } from 'react';

type InputProps = Omit<ComponentProps<'input'>, 'children' | 'dangerouslySetInnerHTML'>;

export function Input({ className = '', ...props }: InputProps) {
  const ariaInvalid = props['aria-invalid'];
  const invalid = Boolean(ariaInvalid) && ariaInvalid !== 'false';
  const borderClasses = invalid
    ? 'border-error'
    : 'border-field-border disabled:border-border enabled:hover:not-focus-visible:border-field-hover focus-visible:border-foreground';

  return (
    <input
      {...props}
      className={`h-11.5 w-full min-w-0 rounded-md border bg-surface px-3 text-sm/5 text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-hidden disabled:bg-field-disabled disabled:text-field-disabled-foreground ${borderClasses} ${className}`}
    />
  );
}
