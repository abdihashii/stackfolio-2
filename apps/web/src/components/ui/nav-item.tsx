import { Link } from '@tanstack/react-router';

type NavItemProps = { children: React.ReactNode } & ({ upcoming: true; to?: never } | { upcoming?: false; to: string });

export function NavItem({ to, upcoming, children }: NavItemProps) {
  if (upcoming) {
    return (
      <span
        role="link"
        aria-disabled="true"
        className="flex h-11 items-center gap-2.5 px-4 text-sm font-medium text-disabled-foreground"
      >
        {children}
        <span className="rounded border border-border px-1.5 py-0.5 text-[11px] leading-4 text-badge-foreground">
          Soon
        </span>
      </span>
    );
  }

  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      activeProps={{
        className:
          'after:absolute after:inset-x-4 after:bottom-[3px] after:h-0.5 after:rounded-[1px] after:bg-foreground font-semibold text-foreground',
      }}
      inactiveProps={{ className: 'font-medium text-nav-foreground' }}
      className="relative flex h-11 w-27 items-center justify-center rounded-md text-sm hover:bg-interactive-hover focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-foreground active:bg-interactive-pressed"
    >
      {children}
    </Link>
  );
}
