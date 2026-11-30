'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  HardDrive,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DOC_ARTICLES,
  DOC_CATEGORIES,
  searchDocArticles,
} from '@/core/docs/catalog';
import { Button } from '@/components/ui/button';

const QUICK_START_STEPS = [
  {
    step: '01',
    title: 'Choose a Virtual Device Target',
    detail:
      'Switch between Flipper Zero (STM32WB55 reference model) and Flipper One (provisional Linux SBC model) in Virtual Devices.',
    href: '/devices',
  },
  {
    step: '02',
    title: 'Explore Synthetic Labs',
    detail:
      'Inspect RF modulation in Protocol Lab, wire circuits and decode UART/SPI/I²C buses in Electronics Lab, or run Virtual OS commands in Network Lab.',
    href: '/dashboard',
  },
  {
    step: '03',
    title: 'Complete Academy Paths & Missions',
    detail:
      'Follow Learning Paths A–F, validate 24 live missions against SimulationEngine state, and resolve fault Scenarios A–F.',
    href: '/academy',
  },
  {
    step: '04',
    title: 'Capture Snapshots & Portable Backups',
    detail:
      'Store IndexedDB checkpoints inside Sandbox or Scenarios and export schemaVersion: 1 JSON backups in Settings.',
    href: '/settings',
  },
];

export function DocsIndexView() {
  const [query, setQuery] = useState('');

  const filteredArticles = useMemo(() => searchDocArticles(query), [query]);
  const isFiltering = query.trim().length > 0;

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
          <BookOpen className="h-4 w-4" />
          <span>DEVELOPER &amp; USER DOCUMENTATION</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
          FLIPPER LAB Developer Documentation
        </h1>
        <h2 className="font-display text-lg font-medium text-slate-300">
          FLIPPER LAB Guide &amp; Architecture Reference
        </h2>
        <p className="text-base text-muted-foreground leading-relaxed max-w-3xl">
          Technical documentation covering the deterministic simulation engine, schema-validated
          device profiles, synthetic protocol and electronics laboratories, Virtual OS kernel,
          Academy verification, and module extensibility.
        </p>

        {/* Client-side documentation search */}
        <div className="pt-2 max-w-xl">
          <label htmlFor="docs-search-input" className="sr-only">
            Search documentation topics
          </label>
          <div className="relative flex items-center">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <input
              id="docs-search-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search documentation (e.g., SimulationEngine, UART, VirtualOS, Flipper One)..."
              className="w-full rounded-md border border-border bg-card pl-9 pr-9 py-2.5 text-sm text-foreground placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
            />
            {isFiltering && (
              <button
                type="button"
                aria-label="Clear documentation search"
                onClick={() => setQuery('')}
                className="absolute right-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {isFiltering && (
            <div className="mt-2 font-mono text-xs text-muted-foreground">
              Showing {filteredArticles.length} of {DOC_ARTICLES.length} documentation guides for
              &ldquo;{query.trim()}&rdquo;
            </div>
          )}
        </div>
      </section>

      {/* Search Results or Category Directory */}
      {isFiltering ? (
        <section aria-label="Documentation search results" className="space-y-4">
          {filteredArticles.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-6 space-y-3">
              <div className="font-medium text-foreground text-sm">
                No documentation guides match &ldquo;{query.trim()}&rdquo;.
              </div>
              <p className="text-xs text-muted-foreground">
                Try searching for a core module, protocol, or subsystem such as{' '}
                <button
                  type="button"
                  onClick={() => setQuery('SimulationEngine')}
                  className="text-emerald-400 hover:underline font-mono"
                >
                  SimulationEngine
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={() => setQuery('UART')}
                  className="text-emerald-400 hover:underline font-mono"
                >
                  UART
                </button>
                , or{' '}
                <button
                  type="button"
                  onClick={() => setQuery('VirtualOS')}
                  className="text-emerald-400 hover:underline font-mono"
                >
                  VirtualOS
                </button>
                .
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredArticles.map((doc) => (
                <Link
                  key={doc.slug}
                  href={doc.href}
                  className="group rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-slate-700 hover:bg-secondary/30 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="font-mono text-[11px] text-emerald-400">{doc.category}</div>
                    <h3 className="font-display text-base font-semibold text-foreground group-hover:text-emerald-300 transition-colors">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {doc.description}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <span>Read guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Category Directory */}
          <section aria-label="Documentation topics" className="space-y-8">
            {DOC_CATEGORIES.map((category) => {
              const items = DOC_ARTICLES.filter((doc) => doc.category === category);
              if (items.length === 0) return null;
              return (
                <div key={category} className="space-y-3">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    {category}
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {items.map((doc) => (
                      <Link
                        key={doc.slug}
                        href={doc.href}
                        className="group rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-slate-700 hover:bg-secondary/30 transition-colors"
                      >
                        <div className="space-y-2">
                          <div className="font-display text-base font-semibold text-foreground group-hover:text-emerald-300 transition-colors">
                            {doc.title}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {doc.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-[11px] text-slate-500">
                            {doc.sections.length} sections
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                            <span>Open</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Quick-Start Steps */}
          <section aria-label="Quick start steps" className="space-y-4">
            <h3 className="font-display text-xl font-semibold text-foreground">
              Quick-Start Workflow
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {QUICK_START_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="font-mono text-xs text-emerald-400">STEP {item.step}</div>
                    <h4 className="font-display text-base font-semibold text-foreground">
                      {item.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                  </div>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    <span>Open route</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Storage & Diagnostics Footer Card */}
      <section className="rounded-lg border border-border bg-card p-6 space-y-4 text-sm">
        <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
          <HardDrive className="h-4 w-4" />
          <span>BROWSER STORAGE &amp; KEYBOARD SHORTCUTS</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 text-muted-foreground">
          <div className="space-y-1.5">
            <div className="font-medium text-foreground">Workspace Shortcuts</div>
            <p className="text-xs leading-relaxed">
              Press <kbd className="font-mono text-foreground">Ctrl+K</kbd> (or{' '}
              <kbd className="font-mono text-foreground">Cmd+K</kbd>) inside the workspace for
              Global Route &amp; Capability Search. Inside 3D Hardware Studio, press{' '}
              <kbd className="font-mono text-foreground">R</kbd> to reset the camera and{' '}
              <kbd className="font-mono text-foreground">E</kbd> for exploded assembly view.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-medium text-foreground">Local Data Portability</div>
            <p className="text-xs leading-relaxed">
              Progress and snapshots are stored locally in{' '}
              <code className="text-foreground">localStorage</code> and{' '}
              <code className="text-foreground">IndexedDB</code>. Export a{' '}
              <code className="text-foreground">schemaVersion: 1</code> backup JSON under{' '}
              <Link href="/settings" className="text-emerald-400 hover:underline">
                Settings → Backup &amp; Portability
              </Link>{' '}
              before clearing browser data.
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
        <span>
          Inspect runtime module state or capture sanitized bug logs in the{' '}
          <Link href="/diagnostics" className="text-emerald-400 hover:underline">
            Diagnostics Center
          </Link>
          .
        </span>
        <Button asChild size="sm" variant="secondary" className="ml-auto">
          <Link href="/dashboard">Launch Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
