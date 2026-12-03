import { Link } from '@tanstack/react-router';

import { NavItem } from './ui/nav-item';

export function AppHeader() {
  return (
    <header className="mx-4 flex flex-col gap-2 border-b border-border py-3 sm:h-22 sm:flex-row sm:items-center sm:gap-10 sm:py-0 lg:mx-16">
      <Link
        to="/"
        className="flex min-h-11 w-fit shrink-0 items-center gap-2.5 rounded-md text-[12px] leading-4 wrap-anywhere antialiased [font-synthesis:none] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-foreground"
      >
        <img src="/stackfolio.svg" width={32} height={32} alt="" />
        <div className="font-['Inter',system-ui,sans-serif] text-[28px] leading-9 font-semibold tracking-[-0.04em] text-foreground">
          StackFolio
        </div>
      </Link>
      <nav aria-label="Main" className="flex flex-wrap items-center gap-2 sm:flex-1">
        <NavItem upcoming>Overview</NavItem>
        <NavItem to="/">Stack</NavItem>
        <div className="ml-auto">
          <NavItem upcoming>Settings</NavItem>
        </div>
      </nav>
    </header>
  );
}
