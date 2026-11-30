import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';

export const metadata: Metadata = {
  title: 'Privacy Notice',
  description:
    'Privacy details for FLIPPER LAB: browser-local persistence, zero user tracking, zero server storage, and exportable JSON backups.',
};

export default function PrivacyPage() {
  return (
    <PublicSiteShell>
      <article className="space-y-8 max-w-3xl">
        <header className="space-y-3">
          <div className="font-mono text-xs text-emerald-400">PRIVACY NOTICE</div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Local-First Privacy Architecture
          </h1>
          <p className="text-sm text-muted-foreground">
            Effective for FLIPPER LAB v1.0.0 · Browser-Isolated Release
          </p>
        </header>

        <section className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-display text-lg font-semibold text-foreground">
            1. No Server-Side User Accounts or Tracking
          </h2>
          <p>
            FLIPPER LAB does not require registration, login credentials, cookies for ad tracking,
            or third-party analytics beacons. All simulations, lessons, virtual terminal commands,
            and diagnostics execute directly inside your browser.
          </p>
        </section>

        <section className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-display text-lg font-semibold text-foreground">
            2. Browser-Local Storage (LocalStorage &amp; IndexedDB)
          </h2>
          <p>
            Your Academy progress, protocol challenge history, Virtual Filesystem edits, device
            preferences, saved simulation snapshots, and investigation reports are stored strictly on
            your device via browser <code className="text-foreground">localStorage</code> and{' '}
            <code className="text-foreground">IndexedDB</code>. Diagnostics exports automatically
            redact sensitive-looking keys.
          </p>
        </section>

        <section className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-display text-lg font-semibold text-foreground">
            3. Export, Deletion &amp; External Assets
          </h2>
          <p>
            You can export a portable JSON backup or reset your local workspace anytime in{' '}
            <Link href="/settings" className="text-emerald-400 hover:underline">
              Settings
            </Link>
            . Clearing browser site data deletes all locally stored state. Custom GLB files inspected
            in 3D Hardware Studio remain strictly in browser memory via temporary object URLs.
          </p>
        </section>
      </article>
    </PublicSiteShell>
  );
}
