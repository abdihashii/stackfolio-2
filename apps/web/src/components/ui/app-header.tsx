import { Link } from '@tanstack/react-router';

export function AppHeader() {
  return (
    <header className="mx-4 flex flex-col gap-2 border-b border-border py-3 sm:h-22 sm:flex-row sm:items-center sm:gap-10 sm:py-0 lg:mx-16">
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2.5 text-[12px] leading-4 wrap-anywhere antialiased [font-synthesis:none]"
      >
        <img src="/stackfolio.svg" width={32} height={32} alt="" />
        <div className="font-['Inter',system-ui,sans-serif] text-[28px] leading-9 font-semibold tracking-[-0.04em] text-foreground">
          StackFolio
        </div>
      </Link>
      <nav aria-label="Main" className="flex flex-wrap items-center gap-2 sm:flex-1">
        <span className="flex h-11 items-center gap-2.5 px-4 text-sm font-medium text-disabled-foreground">
          Overview
          <span className="rounded border border-border px-1.5 py-0.5 text-[11px] leading-4 text-badge-foreground">
            Soon
          </span>
        </span>
        <Link
          to="/"
          activeOptions={{ exact: true }}
          activeProps={{
            className:
              'after:absolute after:inset-x-4 after:bottom-[3px] after:h-0.5 after:rounded-[1px] after:bg-foreground',
          }}
          className="relative flex h-11 w-27 items-center justify-center text-sm font-semibold text-foreground"
        >
          Stack
        </Link>
        <span className="ml-auto flex h-11 items-center gap-2.5 px-4 text-sm font-medium text-disabled-foreground">
          Settings
          <span className="rounded border border-border px-1.5 py-0.5 text-[11px] leading-4 text-badge-foreground">
            Soon
          </span>
        </span>
      </nav>
    </header>
  );
}
