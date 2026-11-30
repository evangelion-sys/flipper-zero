import type { Metadata } from 'next';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';

export const metadata: Metadata = {
  title: 'Terms of Use & Educational Scope',
  description:
    'Terms of use, educational boundaries, and independent hardware simulation disclaimers for FLIPPER LAB.',
};

export default function TermsPage() {
  return (
    <PublicSiteShell>
      <article className="space-y-8 max-w-3xl">
        <header className="space-y-3">
          <div className="font-mono text-xs text-emerald-400">TERMS OF USE</div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Educational Use &amp; Simulation Boundaries
          </h1>
          <p className="text-sm text-muted-foreground">
            FLIPPER LAB v1.0.0 · Independent Educational Hardware Simulator
          </p>
        </header>

        <section className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-display text-lg font-semibold text-foreground">
            1. Educational &amp; Defensive Purpose
          </h2>
          <p>
            FLIPPER LAB is provided solely for interactive education in embedded systems, digital
            electronics, communication protocol decoding, Linux networking diagnostics, and defensive
            cybersecurity analysis. All simulated radio signals, credentials, packets, and devices
            are synthetic and isolated to your browser.
          </p>
        </section>

        <section className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-display text-lg font-semibold text-foreground">
            2. Independence &amp; Trademarks
          </h2>
          <p>
            FLIPPER LAB is an independent software simulator and is not affiliated with, endorsed
            by, or sponsored by Flipper Devices Inc. Hardware profiles marked as provisional
            represent educational approximations rather than finalized vendor specifications.
          </p>
        </section>

        <section className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-display text-lg font-semibold text-foreground">
            3. Local Data Responsibility &amp; Warranty Disclaimer
          </h2>
          <p>
            The software is provided &ldquo;as is&rdquo; without warranty of any kind. Because all
            user data is persisted locally in your browser without cloud accounts, you are
            encouraged to export regular JSON backups from Settings before clearing browser storage.
          </p>
        </section>
      </article>
    </PublicSiteShell>
  );
}
