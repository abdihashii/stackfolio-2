import type { ComponentProps, ReactNode } from 'react';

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
      ? 'bg-[#e2e2e2] text-[#949494]'
      : 'bg-foreground text-surface enabled:cursor-pointer enabled:hover:bg-[#414347] enabled:data-hover:bg-[#414347] enabled:[&:is(:active,[data-pressed])]:bg-[#111214]!';

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-md text-sm leading-5 font-medium focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:outline-hidden ${stateClasses} ${className}`}
    >
      {loading ? (
        <svg
          aria-hidden="true"
          className="size-4 shrink-0 motion-safe:animate-spin"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="8" cy="8" r="5.5" strokeOpacity="0.3" />
          <path d="M8 2.5A5.5 5.5 0 0 1 13.5 8" strokeLinecap="round" />
        </svg>
      ) : (
        icon
      )}
      {loading ? (loadingLabel ?? children) : children}
    </button>
  );
}
