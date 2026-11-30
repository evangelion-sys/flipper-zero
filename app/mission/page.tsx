import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Compass, Target } from 'lucide-react';
import { buildPublicMetadata, SITE_IDENTITY } from '@/config/site';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Vision, Mission & Goals',
  description:
    'Educational vision, seven core engineering goals, and clearly labeled future directions for FLIPPER LAB.',
  path: '/mission',
});

const SEVEN_GOALS = [
  {
    code: 'G1',
    title: 'Accessible Embedded Literacy',
    detail:
      'Lower the barrier to studying microcontrollers, memory models, GPIO signaling, and serial buses in any modern browser.',
  },
  {
    code: 'G2',
    title: 'Protocol Transparency',
    detail:
      'Demystify Sub-GHz modulation, NFC, RFID, IR, 1-Wire, and BLE framing so learners understand security limits structurally.',
  },
  {
    code: 'G3',
    title: 'Safe Systems Troubleshooting',
    detail:
      'Provide pre-seeded fault scenarios and an isolated sandbox where breaking and recovering configurations carries zero real risk.',
  },
  {
    code: 'G4',
    title: 'Integrated Cross-Layer Thinking',
    detail:
      'Connect hardware pins, bus logic traces, Linux processes, and IPv4 network routes inside unified multi-system missions.',
  },
  {
    code: 'G5',
    title: 'Deterministic Assessment Integrity',
    detail:
      'Evaluate learner progress against verifiable simulation state rather than passive self-reported checklists.',
  },
  {
    code: 'G6',
    title: 'Local-First Data Ownership',
    detail:
      'Keep user progress, virtual files, and snapshots locally in browser storage with human-readable schemaVersion: 1 JSON backups.',
  },
  {
    code: 'G7',
    title: 'Open Module Extensibility',
    detail:
      'Maintain clean TypeScript module contracts (BaseSimulationModule) and developer docs so educators can build new labs.',
  },
];

const FUTURE_DIRECTIONS = [
  'Community-authored laboratory packs validated through BaseSimulationModule schemas (planned).',
  'Expanded localization beyond English/RTL Academy structural support (planned).',
  'Additional reference microcontroller board profiles and I²C/SPI virtual sensor peripherals (planned).',
  'Read-only classroom assignment pack import/export bundles with zero server lock-in (planned).',
];

export default function MissionPage() {
  return (
    <PublicSiteShell>
      <div className="space-y-12 max-w-4xl">
        <section className="space-y-4">
          <div className="font-mono text-xs text-emerald-400">VISION, MISSION &amp; GOALS</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Open, Safe, Visual Hardware &amp; Systems Education
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            {SITE_IDENTITY.name} is built around clear educational goals: helping learners reason
            from first principles across embedded hardware, electronic signals, and defensive
            computing systems.
          </p>
        </section>

        {/* Vision & Mission */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-6 space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
              <Compass className="h-4 w-4" />
              <span>VISION</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Hardware &amp; Protocol Understanding for Every Learner
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A learning environment where anyone curious about embedded systems, wireless physics,
              and network engineering can observe how technology operates underneath the casing—safely
              and independently.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
              <Target className="h-4 w-4" />
              <span>MISSION</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Combine Interactive Simulation With Guided Discovery
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Deliver deterministic, browser-isolated laboratories, verifiable missions, and honest
              engineering documentation that bridge theoretical reading with hands-on troubleshooting.
            </p>
          </div>
        </section>

        {/* 7 Core Goals */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-foreground">Seven Core Goals</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {SEVEN_GOALS.map((goal) => (
              <div key={goal.code} className="rounded-lg border border-border bg-card p-5 space-y-2">
                <div className="font-mono text-xs text-emerald-400">{goal.code}</div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  {goal.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{goal.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Future Direction — explicitly labeled planned */}
        <section className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-6 space-y-3">
          <div className="font-mono text-xs text-amber-300">
            PLANNED FUTURE DIRECTION (NOT YET IMPLEMENTED)
          </div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Long-Term Roadmap Ideas
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The items below represent potential future directions rather than shipped v1.0.0
            capabilities:
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5 leading-relaxed">
            {FUTURE_DIRECTIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/dashboard">
              <span>Launch Laboratory Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/docs/module-development">Read Module Reference</Link>
          </Button>
        </div>
      </div>
    </PublicSiteShell>
  );
}
