import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Box,
  CircuitBoard,
  Cpu,
  FlaskConical,
  GraduationCap,
  Network,
  Radio,
} from 'lucide-react';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Features & Laboratory Capabilities',
  description:
    'Explore FLIPPER LAB virtual hardware devices, 3D Hardware Studio, Protocol Labs, Electronics Workbench, Virtual OS Networking, Academy, and Sandbox.',
};

const FEATURE_MODULES = [
  {
    icon: Cpu,
    title: 'Virtual Flipper Zero & Flipper One',
    href: '/devices',
    summary:
      'Dual interactive hardware interfaces with power states, monochrome/graphite display themes, virtual filesystem management, and explicit certainty labels for provisional Flipper One specifications.',
  },
  {
    icon: Box,
    title: '3D Hardware Studio',
    href: '/hardware-studio',
    summary:
      'Dynamically loaded Three.js & React Three Fiber inspection studio with exploded PCB/subassembly views, layer toggles, camera presets, and size-guarded local GLB mesh inspection.',
  },
  {
    icon: Radio,
    title: 'Protocol Laboratories',
    href: '/protocol-lab',
    summary:
      'Synthetic Sub-GHz RF (FSK/OOK/ASK), 13.56 MHz NFC, 125 kHz RFID, Infrared frames, 1-Wire iButton, and Bluetooth LE advertising analyzers with safety boundaries.',
  },
  {
    icon: CircuitBoard,
    title: 'Electronics Workbench & Logic Analyzer',
    href: '/electronics-lab',
    summary:
      'GPIO pinout control, UART/SPI/I²C serial framing, USB descriptors, interactive DC circuit simulation, and multi-channel deterministic waveform decoding.',
  },
  {
    icon: Network,
    title: 'Flipper One Virtual OS & Network Studio',
    href: '/network-lab',
    summary:
      'Simulated desktop environment, allowlisted POSIX shell, systemd-style service diagnostics, interactive IPv4/DHCP/DNS/firewall topologies, and educational Wi-Fi handshake traces.',
  },
  {
    icon: GraduationCap,
    title: 'Academy & 24 Practical Missions',
    href: '/academy',
    summary:
      'Learning paths A–F, hands-on missions validated against live simulator state, assessments, knowledge library articles, and progress tracking.',
  },
  {
    icon: FlaskConical,
    title: 'Multi-System Scenarios & Isolated Sandbox',
    href: '/sandbox',
    summary:
      'Six fault-injection investigation scenarios (A–F), disposable sandbox workspaces, IndexedDB state snapshots, deterministic action replay, and Markdown/JSON report exports.',
  },
  {
    icon: Activity,
    title: 'Diagnostics Center & Versioned Backup',
    href: '/diagnostics',
    summary:
      'Real-time engine lifecycle telemetry, redacted error timeline, IndexedDB/LocalStorage health checks, and schema-validated workspace backup export/import.',
  },
];

export default function FeaturesPage() {
  return (
    <PublicSiteShell>
      <div className="space-y-10">
        <section className="space-y-4 max-w-3xl">
          <div className="font-mono text-xs text-emerald-400">PLATFORM ARCHITECTURE</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Capabilities &amp; Integrated Laboratories
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Every workspace in FLIPPER LAB runs against deterministic browser-local TypeScript
            simulation models designed for safe embedded hardware, electronics, and defensive
            systems education.
          </p>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          {FEATURE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.href}
                className="rounded-lg border border-border bg-card p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <Icon className="h-4 w-4 text-primary" />
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    {mod.title}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{mod.summary}</p>
                </div>
                <div className="border-t border-border pt-4">
                  <Button asChild size="sm" variant="outline">
                    <Link href={mod.href}>
                      <span>Open Module</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </PublicSiteShell>
  );
}
