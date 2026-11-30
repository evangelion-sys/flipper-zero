import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { buildPublicMetadata, SITE_IDENTITY } from '@/config/site';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = buildPublicMetadata({
  title: 'About FLIPPER LAB & Safety Boundaries',
  description:
    'Learn why FLIPPER LAB exists, how its browser-isolated simulation differs from physical hardware, and its strict defensive educational scope.',
  path: '/about',
});

const DIFFERENTIATORS = [
  {
    title: 'Deterministic Multi-Domain Simulation',
    detail:
      'Coordinates 18 simulation modules across virtual microcontrollers, RF modulation, serial buses, Linux Virtual OS, and IPv4 topologies with reproducible seeds.',
  },
  {
    title: 'Live Mission Validation',
    detail:
      'Academy challenges evaluate real simulator telemetry, GPIO pin states, bus captures, and Virtual OS kernel changes rather than relying on static multiple-choice checkboxes.',
  },
  {
    title: 'Explicit Provenance & Safety',
    detail:
      'Published Flipper Zero traits are marked verified-reference while unconfirmed Flipper One SBC and 3D bay layouts are explicitly marked provisional.',
  },
];

export default function AboutPage() {
  return (
    <PublicSiteShell>
      <div className="space-y-12 max-w-4xl">
        {/* Hero */}
        <section className="space-y-4">
          <div className="font-mono text-xs text-emerald-400">ABOUT {SITE_IDENTITY.name}</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Understand the technology behind the device.
          </h1>
          <h2 className="font-display text-lg font-medium text-slate-300">
            Independent Educational Hardware &amp; Systems Simulator
          </h2>
          <p className="text-base text-muted-foreground leading-relaxed">
            {SITE_IDENTITY.name} makes embedded microcontrollers, radio-frequency modulation, wired
            serial timing, Linux userland administration, and defensive network engineering
            approachable inside a deterministic web laboratory—with zero specialized hardware
            required and zero risk to physical networks or devices.
          </p>
        </section>

        {/* What is FLIPPER LAB & Differentiators */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground">
            What Makes FLIPPER LAB Different
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {DIFFERENTIATORS.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border bg-card p-5 space-y-2"
              >
                <h3 className="font-display text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Educational Scope */}
        <section
          id="educational-scope"
          className="scroll-mt-24 rounded-lg border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <GraduationCap className="h-4 w-4" />
            <span>EDUCATIONAL SCOPE</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            What Learners Explore Across Six Paths &amp; Four Laboratories
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5 leading-relaxed">
            <li>
              <strong className="text-foreground">Embedded Devices &amp; 3D Anatomy:</strong>{' '}
              Inspect Flipper Zero (STM32WB55 MCU architecture) alongside Flipper One (provisional
              Linux SBC model), exploded subassemblies, and GPIO pin mappings.
            </li>
            <li>
              <strong className="text-foreground">Protocols &amp; Signal Mechanics:</strong> Study
              ASK/OOK vs. 2-FSK RF modulation, ISO 14443A NFC, 125 kHz RFID, Infrared pulses,
              1-Wire ROMs, and BLE GATT descriptors—including why static IDs are insecure compared to
              cryptographic handshakes.
            </li>
            <li>
              <strong className="text-foreground">Electronics &amp; Bus Timing:</strong> Build
              current-limited circuits and decode UART, SPI, I²C, and USB captures in a 4-channel
              logic analyzer.
            </li>
            <li>
              <strong className="text-foreground">Linux &amp; Defensive Networking:</strong>{' '}
              Diagnose runaway processes, inspect service daemons, fix IPv4 CIDR mismatches, and
              enforce firewall rules in a synthetic multi-node network.
            </li>
          </ul>
        </section>

        {/* Safety Boundaries */}
        <section
          id="safety"
          className="scroll-mt-24 rounded-lg border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>STRICT SYNTHETIC ISOLATION &amp; SAFETY</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            What FLIPPER LAB Does and Does Not Do
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5 leading-relaxed">
            <li>
              <strong className="text-foreground">Zero real radio transmission:</strong> Protocol
              Labs synthesize baseband modulation and structured frames strictly in memory.
            </li>
            <li>
              <strong className="text-foreground">Zero host OS or live network access:</strong>{' '}
              The Virtual OS shell runs an allowlisted educational command registry against an
              isolated browser virtual filesystem and synthetic topology.
            </li>
            <li>
              <strong className="text-foreground">Defensive education only:</strong> Multi-system
              scenarios teach misconfiguration triage, access-control posture, signal verification,
              and circuit debugging rather than offensive exploitation.
            </li>
          </ul>
        </section>

        {/* Provenance & Independence */}
        <section className="rounded-lg border border-border bg-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <Cpu className="h-4 w-4" />
            <span>HARDWARE PROVENANCE &amp; INDEPENDENCE</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Independent Project Disclaimer
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {SITE_IDENTITY.disclaimer} Publicly documented Flipper Zero hardware characteristics are
            labeled as reference specifications, while unfinalized Flipper One Linux SBC attributes
            and internal 3D layouts are explicitly marked provisional educational approximations.
          </p>
        </section>

        {/* Project Links */}
        <section className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {[
            { label: 'Why FLIPPER LAB?', href: '/why', detail: 'Motivation & 7 learning principles' },
            { label: 'Creator', href: '/creator', detail: 'Independent origin & profile' },
            { label: 'Mission & Goals', href: '/mission', detail: 'Vision & long-term direction' },
            { label: 'Contact', href: '/contact', detail: 'Feedback & safety inquiries' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-border bg-card p-4 hover:border-slate-700 hover:bg-secondary/30 transition-colors space-y-1"
            >
              <div className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1">
                <span>{item.label}</span>
                <ArrowRight className="h-3 w-3" />
              </div>
              <p className="text-[11px] text-muted-foreground">{item.detail}</p>
            </Link>
          ))}
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/dashboard">
              <Compass className="h-4 w-4" />
              <span>Launch Workspace</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/docs">
              <BookOpen className="h-4 w-4" />
              <span>Developer Documentation</span>
            </Link>
          </Button>
        </div>
      </div>
    </PublicSiteShell>
  );
}
