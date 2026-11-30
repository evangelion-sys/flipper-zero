import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Box,
  CircuitBoard,
  Cpu,
  FlaskConical,
  GraduationCap,
  Network,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { DESIGN_TOKENS } from '@/config/design-tokens';
import { listDeviceProfiles } from '@/core/devices/profiles';
import { APP_VERSION } from '@/core/diagnostics/DiagnosticsService';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

const CAPABILITY_OVERVIEW = [
  {
    icon: Radio,
    title: 'Synthetic Protocol Labs',
    description:
      'Analyze Sub-GHz RF modulation, 13.56 MHz NFC, 125 kHz RFID, Infrared frames, 1-Wire iButton keys, and Bluetooth LE advertising safely in memory.',
    href: '/protocol-lab',
  },
  {
    icon: CircuitBoard,
    title: 'Electronics & Logic Analyzer',
    description:
      'Wire circuits, inspect GPIO voltage states, decode UART/SPI/I²C transactions, and observe deterministic timing waveforms.',
    href: '/electronics-lab',
  },
  {
    icon: Network,
    title: 'Virtual OS & Network Studio',
    description:
      'Explore an allowlisted Linux shell, service daemon topology, DNS/DHCP/firewall rules, and synthetic packet traces inside Flipper One OS.',
    href: '/network-lab',
  },
  {
    icon: Box,
    title: '3D Hardware Studio',
    description:
      'Orbit interactive Three.js device models, isolate PCB and RF subassemblies in exploded view, or inspect custom local GLB meshes.',
    href: '/hardware-studio',
  },
  {
    icon: GraduationCap,
    title: 'Academy & 24 Missions',
    description:
      'Follow structured learning paths from embedded foundations through multi-system incident investigation, validated directly against simulator state.',
    href: '/academy',
  },
  {
    icon: FlaskConical,
    title: 'Scenarios & Isolated Sandbox',
    description:
      'Investigate pre-seeded fault scenarios (A–F), capture IndexedDB state snapshots, diff before/after states, and export investigation reports.',
    href: '/sandbox',
  },
];

export default function LandingEntryPage() {
  const profiles = listDeviceProfiles();

  return (
    <PublicSiteShell>
      <div className="space-y-16">
        {/* Hero */}
        <section className="lab-grid-surface rounded-lg border border-border bg-card p-8 sm:p-12">
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono text-emerald-400">{DESIGN_TOKENS.brand.tagline}</span>
              <span aria-hidden="true">·</span>
              <span>Release v{APP_VERSION}</span>
              <span aria-hidden="true">·</span>
              <span>Browser-Isolated Educational Simulator</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
              FLIPPER LAB: Embedded Hardware &amp; Defensive Systems Simulator
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
              {DESIGN_TOKENS.brand.description} Zero real RF transmission, zero external network
              scanning, and zero installation required.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link href="/dashboard">
                  <span>Open Laboratory Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/academy">
                  <GraduationCap className="h-4 w-4" />
                  <span>Start Academy Curriculum</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/devices">
                  <Cpu className="h-4 w-4" />
                  <span>Compare Virtual Devices</span>
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* What You Can Explore */}
        <section aria-label="Integrated engineering laboratories" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-foreground">
                Six Integrated Simulation Environments
              </h2>
              <p className="text-sm text-muted-foreground">
                Deterministic virtual hardware, circuit analysis, networking, and guided coursework in one workspace.
              </p>
            </div>
            <Link
              href="/features"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 shrink-0"
            >
              View full capability overview
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITY_OVERVIEW.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-lg border border-border bg-card p-6 flex flex-col justify-between gap-4 hover:border-slate-700 hover:bg-secondary/30 transition-colors"
                >
                  <div className="space-y-2.5">
                    <Icon className="h-4 w-4 text-primary" />
                    <h3 className="font-display text-base font-semibold text-foreground group-hover:text-emerald-300 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <span>Explore lab</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Device Profiles Showcase */}
        <section aria-label="Target hardware platforms" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-foreground">
                Virtual Hardware Targets
              </h2>
              <p className="text-sm text-muted-foreground">
                Inspect documented Flipper Zero specifications alongside the provisional Flipper One Linux SBC architecture.
              </p>
            </div>
            <Link
              href="/devices"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 shrink-0"
            >
              Side-by-side comparison
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className="rounded-lg border border-border bg-card p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                    <span>{profile.codeName}</span>
                    <span
                      className={
                        profile.hardware.certainty === 'provisional'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }
                    >
                      {profile.hardware.certainty === 'provisional'
                        ? 'Provisional Model'
                        : 'Reference Spec'}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-foreground">
                    {profile.name}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{profile.summary}</p>
                </div>

                <div className="border-t border-border pt-4 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {profile.capabilityIds.length} capabilities · {profile.display.resolution}
                  </span>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/devices/${profile.slug}`}>
                      <span>Launch {profile.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Educational Scope & Local Portability */}
        <section
          aria-label="Safety boundaries and local persistence"
          className="rounded-lg border border-border bg-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6"
        >
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>EDUCATIONAL SCOPE &amp; BROWSER PRIVACY</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              Zero Cloud Tracking. Deterministic &amp; Portable Local State.
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every radio waveform, GPIO signal, packet trace, and POSIX command runs strictly inside
              sandboxed TypeScript simulation models in your browser. Export versioned JSON backups
              of your Academy progress, Virtual Filesystem, and snapshots anytime from Settings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button asChild variant="secondary">
              <Link href="/docs">Read Documentation</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/about">Safety Disclosures</Link>
            </Button>
          </div>
        </section>
      </div>
    </PublicSiteShell>
  );
}

