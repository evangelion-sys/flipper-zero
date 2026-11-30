'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Cpu,
  Smartphone,
  TerminalSquare,
  Radio,
  CircuitBoard,
  Network,
  Box,
  GraduationCap,
  FolderArchive,
  AppWindow,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Activity,
  FlaskConical,
  GitBranch,
} from 'lucide-react';
import { APP_ROUTES, SIDEBAR_GROUPS } from '@/config/navigation';
import { useNavigationStore } from '@/stores/useNavigationStore';
import { cn } from '@/lib/utils';

const ROUTE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  devices: Cpu,
  'devices-zero': Smartphone,
  'devices-one': TerminalSquare,
  'protocol-lab': Radio,
  'electronics-lab': CircuitBoard,
  'network-lab': Network,
  'hardware-studio': Box,
  academy: GraduationCap,
  experiments: FolderArchive,
  applications: AppWindow,
  settings: Settings,
};

export function SidebarNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const toggleSidebar = useNavigationStore((state) => state.toggleSidebar);
  const setMobileNavOpen = useNavigationStore((state) => state.setMobileNavOpen);

  return (
    <div className="flex h-full flex-col bg-card border-r border-border">
      <div
        className={cn(
          'flex h-14 items-center border-b border-border px-4',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed && (
          <Link
            href="/"
            onClick={onNavigate}
            className="font-display text-sm font-semibold tracking-wider text-foreground whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            FLIPPER LAB
          </Link>
        )}

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Primary sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SIDEBAR_GROUPS.map((group) => {
          const items = APP_ROUTES.filter((route) => route.group === group.id);
          return (
            <div key={group.id} className="space-y-1">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground">
                  {group.label}
                </div>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = ROUTE_ICONS[item.id] ?? Cpu;
                  const isActive =
                    item.href === '/devices'
                      ? pathname === '/devices'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        title={collapsed ? item.label : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'group flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring whitespace-nowrap',
                          collapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-secondary text-foreground border border-border'
                            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent',
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-colors',
                            isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                          )}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground">
              INVESTIGATION LABS
            </div>
          )}
          <ul className="space-y-0.5">
            {[
              { href: '/scenarios', label: 'Scenarios (A–F)', Icon: GitBranch },
              { href: '/sandbox', label: 'Sandbox', Icon: FlaskConical },
              { href: '/diagnostics', label: 'Diagnostics', Icon: Activity },
            ].map(({ href, label, Icon }) => {
              const isActive = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    title={collapsed ? label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring whitespace-nowrap',
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-secondary text-foreground border border-border'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                      )}
                    />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {!collapsed && (
        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground space-y-1.5">
          <div className="font-mono text-[11px] text-emerald-400">HARDWARE. DECODED.</div>
          <div>v1.0.0 · Browser-Isolated</div>
          <div className="flex items-center gap-3 text-[11px] pt-0.5">
            <Link href="/docs" onClick={onNavigate} className="hover:text-foreground transition-colors">
              Docs
            </Link>
            <Link href="/about" onClick={onNavigate} className="hover:text-foreground transition-colors">
              About
            </Link>
            <Link href="/privacy" onClick={onNavigate} className="hover:text-foreground transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
