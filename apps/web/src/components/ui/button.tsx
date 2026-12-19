import type { ComponentProps, ReactNode } from 'react';

import { SpinnerIcon } from './icons';

const variants = {
  primary: 'bg-foreground text-surface enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed',
  secondary:
    'border border-secondary-border bg-surface text-foreground enabled:hover:bg-secondary-hover enabled:active:bg-secondary-pressed',
  destructive: 'bg-destructive text-surface enabled:hover:bg-destructive-hover enabled:active:bg-destructive-pressed',
};

type ButtonProps = Omit<ComponentProps<'button'>, 'dangerouslySetInnerHTML' | 'children'> & {
  children: ReactNode;
  dangerouslySetInnerHTML?: never;
  variant?: keyof typeof variants;
  icon?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
};

export function Button({
  children,
  variant = 'primary',
  icon,
  loading = false,
  loadingLabel,
  disabled,
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  const stateClasses =
    disabled && !loading ? 'bg-primary-disabled text-primary-disabled-foreground' : variants[variant];

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      className={`inline-flex h-12 w-full items-center justify-center rounded-md text-sm/5 font-medium focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-hidden enabled:cursor-pointer ${variant === 'destructive' ? 'gap-1.5' : 'gap-2'} ${stateClasses} ${className}`}
    >
      {loading ? <SpinnerIcon /> : icon}
      {loading ? (loadingLabel ?? children) : children}
    </button>
  );
}
