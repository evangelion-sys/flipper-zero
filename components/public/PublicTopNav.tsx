'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ChevronDown, Cpu, Menu, X } from 'lucide-react';
import {
  ABOUT_DROPDOWN_LINKS,
  EXPLORE_DROPDOWN_LINKS,
  SITE_IDENTITY,
} from '@/config/site';
import { PWAInstallButton } from '@/components/shared/PWAInstallControls';
import { Button } from '@/components/ui/button';

type OpenMenu = 'explore' | 'about' | null;

export function PublicTopNav() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const navRef = useRef<HTMLDivElement | null>(null);

  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenMenu(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const isDocsActive = pathname?.startsWith('/docs');
  const isAboutActive = ['/about', '/why', '/creator', '/mission', '/contact'].some((p) =>
    pathname?.startsWith(p),
  );
  const isExploreActive = [
    '/features',
    '/devices',
    '/hardware-studio',
    '/protocol-lab',
    '/electronics-lab',
    '/network-lab',
  ].some((p) => pathname?.startsWith(p));

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm"
    >
      <div className="mx-auto max-w-[1200px] h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-foreground whitespace-nowrap shrink-0"
          >
            <Cpu className="h-4 w-4 text-emerald-400" />
            <span>{SITE_IDENTITY.name}</span>
          </Link>

          <nav
            aria-label="Public navigation"
            className="hidden md:flex items-center gap-5 text-sm text-muted-foreground"
          >
            <Link
              href="/"
              className={`hover:text-foreground transition-colors whitespace-nowrap shrink-0 ${
                pathname === '/' ? 'text-foreground font-medium' : ''
              }`}
            >
              Home
            </Link>

            {/* Explore Dropdown */}
            <div className="relative shrink-0">
              <button
                type="button"
                aria-expanded={openMenu === 'explore'}
                aria-controls="nav-explore-menu"
                onClick={() => setOpenMenu((cur) => (cur === 'explore' ? null : 'explore'))}
                className={`inline-flex items-center gap-1 hover:text-foreground transition-colors whitespace-nowrap ${
                  isExploreActive ? 'text-foreground font-medium' : ''
                }`}
              >
                <span>Explore</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    openMenu === 'explore' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openMenu === 'explore' && (
                <div
                  id="nav-explore-menu"
                  className="absolute left-0 top-full mt-2 w-80 rounded-lg border border-border bg-card p-2 shadow-xl"
                >
                  {EXPLORE_DROPDOWN_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-md px-3 py-2 hover:bg-secondary/60 transition-colors"
                    >
                      <div className="text-xs font-medium text-foreground">{item.label}</div>
                      {item.description && (
                        <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          {item.description}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/academy"
              className={`hover:text-foreground transition-colors whitespace-nowrap shrink-0 ${
                pathname?.startsWith('/academy') ? 'text-foreground font-medium' : ''
              }`}
            >
              Academy
            </Link>

            <Link
              href="/docs"
              className={`hover:text-foreground transition-colors whitespace-nowrap shrink-0 ${
                isDocsActive ? 'text-foreground font-medium' : ''
              }`}
            >
              Documentation
            </Link>

            {/* About Dropdown */}
            <div className="relative shrink-0">
              <button
                type="button"
                aria-expanded={openMenu === 'about'}
                aria-controls="nav-about-menu"
                onClick={() => setOpenMenu((cur) => (cur === 'about' ? null : 'about'))}
                className={`inline-flex items-center gap-1 hover:text-foreground transition-colors whitespace-nowrap ${
                  isAboutActive ? 'text-foreground font-medium' : ''
                }`}
              >
                <span>About</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    openMenu === 'about' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openMenu === 'about' && (
                <div
                  id="nav-about-menu"
                  className="absolute left-0 top-full mt-2 w-72 rounded-lg border border-border bg-card p-2 shadow-xl"
                >
                  {ABOUT_DROPDOWN_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-md px-3 py-2 hover:bg-secondary/60 transition-colors"
                    >
                      <div className="text-xs font-medium text-foreground">{item.label}</div>
                      {item.description && (
                        <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          {item.description}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton compact />
          </div>
          <Button asChild size="sm">
            <Link href="/dashboard">
              <span>Launch Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="public-mobile-drawer"
          className="md:hidden border-t border-border bg-card px-4 py-4 space-y-5"
        >
          <div className="flex flex-wrap gap-4 text-sm">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="text-foreground font-medium"
            >
              Home
            </Link>
            <Link
              href="/academy"
              onClick={() => setMobileOpen(false)}
              className="text-foreground font-medium"
            >
              Academy
            </Link>
            <Link
              href="/docs"
              onClick={() => setMobileOpen(false)}
              className="text-foreground font-medium"
            >
              Documentation
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Explore Laboratories
              </div>
              <ul className="space-y-1.5">
                {EXPLORE_DROPDOWN_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="text-foreground/90 hover:text-emerald-400"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                About &amp; Project
              </div>
              <ul className="space-y-1.5">
                {ABOUT_DROPDOWN_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="text-foreground/90 hover:text-emerald-400"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
