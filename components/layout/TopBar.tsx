'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ChevronRight, Search, Settings, Cpu } from 'lucide-react';
import { getBreadcrumbsForPath } from '@/config/navigation';
import { getDeviceProfile } from '@/core/devices/profiles';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useNavigationStore } from '@/stores/useNavigationStore';
import { PWAInstallButton } from '@/components/shared/PWAInstallControls';
import { cn } from '@/lib/utils';

export function TopBar({ contextualActions }: { contextualActions?: React.ReactNode }) {
  const pathname = usePathname();
  const breadcrumbs = getBreadcrumbsForPath(pathname);

  const selectedDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const setMobileNavOpen = useNavigationStore((state) => state.setMobileNavOpen);
  const setSearchOpen = useNavigationStore((state) => state.setSearchOpen);

  const activeProfile = getDeviceProfile(selectedDeviceId);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-secondary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0 cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.label}-${index}`}>
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 hidden sm:inline" />
                )}
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 hidden sm:inline"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    className={cn(
                      'truncate',
                      isLast ? 'font-medium text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {contextualActions}

        <PWAInstallButton compact />

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search workspace"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">Search</span>
          <kbd className="hidden lg:inline font-mono text-[10px] text-muted-foreground">
            Ctrl K
          </kbd>
        </button>

        <div
          aria-label="Device status area"
          className="hidden xl:flex items-center gap-2 rounded-md border border-border bg-card px-3 h-9 text-xs text-muted-foreground whitespace-nowrap shrink-0"
        >
          <Cpu className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="text-foreground font-medium">{activeProfile.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{activeProfile.codeName}</span>
        </div>

        <div
          role="group"
          aria-label="Selected virtual device"
          className="inline-flex h-9 items-center rounded-md border border-border bg-card p-0.5"
        >
          {(['flipper-zero', 'flipper-one'] as const).map((id) => {
            const active = selectedDeviceId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedDeviceId(id)}
                aria-pressed={active}
                className={cn(
                  'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                  active
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {id === 'flipper-zero' ? 'Zero' : 'One'}
              </button>
            );
          })}
        </div>

        <Link
          href="/settings"
          aria-label="User preferences and settings"
          title="Settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
