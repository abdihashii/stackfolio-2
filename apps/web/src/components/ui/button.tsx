import type { ComponentProps, ReactNode } from 'react';

import { SpinnerIcon } from './icons';

type ButtonProps = Omit<ComponentProps<'button'>, 'dangerouslySetInnerHTML' | 'children'> & {
  children: ReactNode;
  dangerouslySetInnerHTML?: never;
  icon?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
};

export function Button({
  children,
  icon,
  loading = false,
  loadingLabel,
  disabled,
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  const stateClasses =
    disabled && !loading
      ? 'bg-primary-disabled text-primary-disabled-foreground'
      : 'bg-foreground text-surface enabled:cursor-pointer enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed';

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-md text-sm leading-5 font-medium focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:outline-hidden ${stateClasses} ${className}`}
    >
      {loading ? <SpinnerIcon /> : icon}
      {loading ? (loadingLabel ?? children) : children}
    </button>
  );
}
