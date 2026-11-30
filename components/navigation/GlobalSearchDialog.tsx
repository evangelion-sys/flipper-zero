'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight, Cpu, Compass, Layers } from 'lucide-react';
import { APP_ROUTES } from '@/config/navigation';
import { capabilityRegistry } from '@/core/devices/capabilities/registry';
import { listDeviceProfiles } from '@/core/devices/profiles';
import { useNavigationStore } from '@/stores/useNavigationStore';
import { useDeviceStore } from '@/stores/useDeviceStore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  kind: 'Route' | 'Device' | 'Capability';
  href: string;
  deviceId?: 'flipper-zero' | 'flipper-one';
  searchText: string;
}

export function GlobalSearchDialog() {
  const router = useRouter();
  const searchOpen = useNavigationStore((state) => state.searchOpen);
  const setSearchOpen = useNavigationStore((state) => state.setSearchOpen);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(!searchOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, setSearchOpen]);

  const entries = useMemo<SearchEntry[]>(() => {
    const routeEntries: SearchEntry[] = APP_ROUTES.map((route) => ({
      id: `route-${route.id}`,
      title: route.label,
      subtitle: route.description,
      kind: 'Route',
      href: route.href,
      searchText: `${route.label} ${route.description} ${route.keywords.join(' ')}`.toLowerCase(),
    }));

    const deviceEntries: SearchEntry[] = listDeviceProfiles().map((profile) => ({
      id: `device-${profile.id}`,
      title: profile.name,
      subtitle: profile.tagline,
      kind: 'Device',
      href: `/devices/${profile.slug}`,
      deviceId: profile.id,
      searchText: `${profile.name} ${profile.codeName} ${profile.tagline} ${profile.summary}`.toLowerCase(),
    }));

    const capabilityEntries: SearchEntry[] = capabilityRegistry.listAll().map((cap) => ({
      id: `cap-${cap.id}`,
      title: cap.name,
      subtitle: cap.summary,
      kind: 'Capability',
      href: cap.targetRoute,
      searchText: `${cap.name} ${cap.category} ${cap.summary}`.toLowerCase(),
    }));

    const extraRoutes: SearchEntry[] = [
      {
        id: 'route-scenarios',
        title: 'Advanced Scenarios (A–F)',
        subtitle: 'Multi-system diagnostic scenarios with state machine, fault injection, and reports.',
        kind: 'Route',
        href: '/scenarios',
        searchText: 'advanced scenarios missions triage investigation fault injection report',
      },
      {
        id: 'route-sandbox',
        title: 'Isolated Simulation Sandbox',
        subtitle: 'Launch isolated hardware, protocol, and Virtual OS experiments with snapshots.',
        kind: 'Route',
        href: '/sandbox',
        searchText: 'sandbox isolated experiment snapshot diff replay reset',
      },
      {
        id: 'route-diagnostics',
        title: 'Platform Diagnostics Center',
        subtitle: 'Engine health telemetry, active sessions, persistence status, and sanitized logs.',
        kind: 'Route',
        href: '/diagnostics',
        searchText: 'diagnostics health logs timeline errors persistence',
      },
      {
        id: 'route-simulation',
        title: 'Simulation Control Center',
        subtitle: 'Central SimulationEngine session launcher and event bus console.',
        kind: 'Route',
        href: '/simulation',
        searchText: 'simulation engine sessions events speed',
      },
    ];

    return [...deviceEntries, ...routeEntries, ...extraRoutes, ...capabilityEntries];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 10);
    return entries.filter((entry) => entry.searchText.includes(q)).slice(0, 12);
  }, [entries, query]);

  const handleSelect = (entry: SearchEntry) => {
    if (entry.deviceId) {
      setSelectedDeviceId(entry.deviceId);
    }
    setSearchOpen(false);
    setQuery('');
    router.push(entry.href);
  };

  return (
    <Dialog
      open={searchOpen}
      onOpenChange={(open) => {
        setSearchOpen(open);
        if (!open) setQuery('');
      }}
    >
      <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Search FLIPPER LAB</DialogTitle>
          <DialogDescription>
            Search routes, virtual device profiles, and hardware capabilities.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 border-b border-border px-4 py-3 pr-12">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search environments, devices, or capabilities..."
            aria-label="Search environments, devices, or capabilities"
            autoFocus
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {filtered.length > 0 ? (
            filtered.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleSelect(entry)}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-4 hover:bg-secondary/60 transition-colors focus-visible:outline-none focus-visible:bg-secondary cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {entry.kind === 'Device' ? (
                    <Cpu className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  ) : entry.kind === 'Capability' ? (
                    <Layers className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Compass className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground truncate">
                        {entry.title}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {entry.kind}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{entry.subtitle}</p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </button>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No matching routes, devices, or capability descriptors for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
