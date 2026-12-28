import { RetryIcon, SpinnerIcon } from './icons';

type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  label: 'items' | 'transactions';
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  onPageChange: (page: number) => void;
  onRetry: () => void;
};

// Move focus back to the pager only if Retry disappears while it still has focus.
function retryRef(button: HTMLButtonElement | null) {
  if (!button) return;
  return () => {
    if (document.activeElement === button) button.closest('nav')?.focus({ preventScroll: true });
  };
}

function PaginationButton({
  direction,
  disabled,
  onClick,
}: {
  direction: 'Previous' | 'Next';
  disabled: boolean;
  onClick: () => void;
}) {
  const next = direction === 'Next';
  return (
    <button
      type="button"
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onClick={disabled ? undefined : onClick}
      className="flex h-10 w-28 items-center justify-center gap-2 rounded-md border border-border bg-surface font-medium not-aria-disabled:cursor-pointer not-aria-disabled:hover:border-[#aeb0b3] not-aria-disabled:hover:bg-[#f0f0ef] focus-visible:outline-2 focus-visible:outline-offset-3 not-aria-disabled:active:border-[#92969a] not-aria-disabled:active:bg-[#e5e5e3] aria-disabled:border-[#e3e3e3] aria-disabled:bg-transparent aria-disabled:text-primary-disabled-foreground"
    >
      <svg
        aria-hidden="true"
        className={next ? 'order-last size-4' : 'size-4'}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={next ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6'} />
      </svg>
      {direction}
    </button>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  label,
  disabled = false,
  loading = false,
  error,
  onPageChange,
  onRetry,
}: PaginationProps) {
  if (total === 0) return null;

  const pages = Math.ceil(total / pageSize);
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const noun = total === 1 ? label.slice(0, -1) : label;
  const busy = disabled || loading;

  return (
    <nav
      aria-label={`${label} pagination`}
      tabIndex={-1}
      className="border-t border-border pt-5 text-sm/5 text-foreground tabular-nums [font-kerning:none]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Reserve the widest labels so digit changes never move or wrap the controls. */}
        <div className="grid text-muted-foreground">
          <span
            aria-hidden="true"
            data-size={`Showing ${total}–${total} of ${total} ${noun}`}
            className="invisible col-start-1 row-start-1 pr-px before:content-[attr(data-size)]"
          />
          <span aria-live="polite" aria-atomic="true" className="col-start-1 row-start-1 contain-[inline-size]">
            Showing {first}–{last} of {total} {noun}
          </span>
        </div>
        <div className="flex max-w-full items-center gap-1 sm:gap-4">
          <PaginationButton direction="Previous" disabled={busy || page <= 1} onClick={() => onPageChange(page - 1)} />
          <div className="grid min-w-20 text-center">
            <span
              aria-hidden="true"
              data-size={`Page ${pages} of ${pages}`}
              className="invisible col-start-1 row-start-1 pr-px before:content-[attr(data-size)]"
            />
            <span className="col-start-1 row-start-1 contain-[inline-size]">
              Page {page} of {pages}
            </span>
          </div>
          <PaginationButton direction="Next" disabled={busy || page >= pages} onClick={() => onPageChange(page + 1)} />
        </div>
      </div>
      <div className="flex h-11 items-center gap-4 text-badge-foreground">
        <span role="status" className="max-h-full w-80 min-w-0 overflow-auto wrap-anywhere">
          {loading ? (
            <span className="flex items-center gap-2">
              <SpinnerIcon />
              Loading page
            </span>
          ) : (
            error
          )}
        </span>
        {error && (
          <button
            type="button"
            ref={retryRef}
            aria-disabled={busy}
            tabIndex={busy ? -1 : 0}
            onClick={busy ? undefined : onRetry}
            className="flex h-11 shrink-0 items-center gap-1.5 px-2 text-foreground underline not-aria-disabled:cursor-pointer focus-visible:outline-2 aria-disabled:text-primary-disabled-foreground"
          >
            <RetryIcon />
            Retry
          </button>
        )}
      </div>
    </nav>
  );
}
