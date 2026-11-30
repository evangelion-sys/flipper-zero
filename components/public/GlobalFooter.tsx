import Link from 'next/link';
import { ArrowUpRight, Cpu, ShieldCheck } from 'lucide-react';
import { APP_VERSION } from '@/core/diagnostics/DiagnosticsService';
import {
  FOOTER_COLUMNS,
  SITE_IDENTITY,
  SOCIAL_AND_REPO_LINKS,
} from '@/config/site';

export function GlobalFooter() {
  const currentYear = new Date().getFullYear();
  const configuredSocialLinks = SOCIAL_AND_REPO_LINKS.filter(
    (item): item is { id: string; label: string; href: string } =>
      typeof item.href === 'string' && item.href.trim().length > 0,
  );

  return (
    <footer className="border-t border-border bg-card/60">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 space-y-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1 — Brand */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                <Cpu className="h-4 w-4" />
              </span>
              <div>
                <div className="font-display text-sm font-semibold tracking-wider text-foreground">
                  {SITE_IDENTITY.name}
                </div>
                <div className="font-mono text-[11px] text-emerald-400">
                  {SITE_IDENTITY.tagline}
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
              {SITE_IDENTITY.shortDescription}
            </p>

            <div className="pt-1 flex items-center gap-4 text-xs">
              <Link
                href="/about"
                className="font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                About {SITE_IDENTITY.name}
              </Link>
              <span className="text-border" aria-hidden="true">
                |
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">v{APP_VERSION}</span>
            </div>
          </div>

          {/* Columns 2, 3, 4 — Explore, Resources, Project */}
          {FOOTER_COLUMNS.map((col) => (
            <nav
              key={col.id}
              aria-label={`Footer ${col.title}`}
              className={
                col.id === 'explore'
                  ? 'lg:col-span-3 space-y-3 text-xs'
                  : col.id === 'resources'
                    ? 'lg:col-span-3 space-y-3 text-xs'
                    : 'lg:col-span-2 space-y-3 text-xs'
              }
            >
              <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-foreground">
                {col.title}
              </div>
              <ul className="space-y-2 text-muted-foreground">
                {col.links.map((link) => (
                  <li key={`${col.id}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="hover:text-foreground transition-colors inline-block"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-t border-border pt-6 space-y-3 text-xs text-muted-foreground">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>{SITE_IDENTITY.disclaimer}</span>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                Terms of Use
              </Link>
              {configuredSocialLinks.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                >
                  <span>{social.label}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] font-mono text-slate-500">
            <div>
              © {currentYear} {SITE_IDENTITY.name}. Browser-Isolated Educational Platform.
            </div>
            <div>Zero Real RF · Local Persistence</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
