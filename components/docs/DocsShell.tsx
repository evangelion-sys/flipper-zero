import React from 'react';
import Link from 'next/link';
import { BookOpen, ChevronRight } from 'lucide-react';
import { DOC_ARTICLES, DOC_CATEGORIES } from '@/core/docs/catalog';
import type { DocSection } from '@/core/docs/types';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';

interface DocsShellProps {
  currentSlug?: string;
  currentTitle: string;
  sections?: DocSection[];
  children: React.ReactNode;
}

export function DocsShell({
  currentSlug,
  currentTitle,
  sections = [],
  children,
}: DocsShellProps) {
  return (
    <PublicSiteShell>
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <nav aria-label="Documentation breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
          <Link href="/docs" className="hover:text-foreground transition-colors">
            Documentation
          </Link>
          {currentSlug && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
              <span className="text-foreground font-medium">{currentTitle}</span>
            </>
          )}
        </nav>

        {/* Mobile / Tablet Topic Strip */}
        <div className="lg:hidden rounded-lg border border-border bg-card p-3">
          <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
            Documentation Topics
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/docs"
              className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                !currentSlug
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              Overview
            </Link>
            {DOC_ARTICLES.map((doc) => {
              const active = doc.slug === currentSlug;
              return (
                <Link
                  key={doc.slug}
                  href={doc.href}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {doc.shortTitle}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Main 3-column / 2-column Docs Grid */}
        <div
          className={`grid gap-8 items-start ${
            sections.length > 0
              ? 'lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_190px]'
              : 'lg:grid-cols-[230px_minmax(0,1fr)]'
          }`}
        >
          {/* Left Docs Sidebar */}
          <aside
            aria-label="Documentation sidebar"
            className="hidden lg:block sticky top-24 space-y-5 rounded-lg border border-border bg-card/70 p-4"
          >
            <Link
              href="/docs"
              className={`flex items-center gap-2 text-xs font-medium rounded-md px-2.5 py-1.5 transition-colors ${
                !currentSlug
                  ? 'bg-emerald-500/10 text-emerald-300'
                  : 'text-foreground hover:bg-secondary/50'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              <span>Documentation Center</span>
            </Link>

            {DOC_CATEGORIES.map((category) => {
              const items = DOC_ARTICLES.filter((doc) => doc.category === category);
              if (items.length === 0) return null;
              return (
                <div key={category} className="space-y-1.5">
                  <div className="px-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {category}
                  </div>
                  <ul className="space-y-0.5 text-xs">
                    {items.map((doc) => {
                      const active = doc.slug === currentSlug;
                      return (
                        <li key={doc.slug}>
                          <Link
                            href={doc.href}
                            className={`block rounded-md px-2.5 py-1.5 transition-colors ${
                              active
                                ? 'bg-emerald-500/10 text-emerald-300 font-medium'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
                            }`}
                          >
                            {doc.shortTitle}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </aside>

          {/* Center Article / Index Content */}
          <div className="min-w-0">{children}</div>

          {/* Right Table of Contents */}
          {sections.length > 0 && (
            <aside
              aria-label="Table of contents"
              className="hidden xl:block sticky top-24 space-y-2.5 border-l border-border pl-4 text-xs"
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                On This Page
              </div>
              <ul className="space-y-1.5 text-muted-foreground">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block leading-snug hover:text-emerald-300 transition-colors"
                    >
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </div>
    </PublicSiteShell>
  );
}
