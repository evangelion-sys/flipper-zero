import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Cpu, FlaskConical, ShieldCheck } from 'lucide-react';
import { buildPublicMetadata, SITE_IDENTITY } from '@/config/site';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Why FLIPPER LAB Exists',
  description:
    'The problem, idea, seven educational principles, and honest simulation boundaries behind FLIPPER LAB.',
  path: '/why',
});

const SEVEN_PRINCIPLES = [
  {
    number: '01',
    title: 'Visualizing Invisible Signals',
    text: 'Abstract bus waveforms, modulation envelopes, and packet headers become concrete when inspected interactively side-by-side.',
  },
  {
    number: '02',
    title: 'Understanding Over Black-Box Automation',
    text: 'Learners inspect framing bits, pull-up resistors, CIDR masks, and cryptographic verification steps instead of clicking opaque presets.',
  },
  {
    number: '03',
    title: 'Hardware Safety Before Physical Wiring',
    text: 'Over-current circuits, floating GPIO inputs, and serial baud mismatches fail visibly and safely in memory before anyone risks real silicon.',
  },
  {
    number: '04',
    title: 'Deterministic & Reproducible Labs',
    text: 'Seeded simulation sessions, IndexedDB snapshots, and state diffs let learners repeat investigations and compare exact state transitions.',
  },
  {
    number: '05',
    title: 'Strict Browser Isolation',
    text: 'Zero external telemetry servers, zero live RF transmissions, and zero host OS execution—suitable for classrooms, self-study, and workshops.',
  },
  {
    number: '06',
    title: 'Provisional Honesty',
    text: 'Published device traits are distinguished clearly from provisional specifications and mathematical simplifications so learners know where models end.',
  },
  {
    number: '07',
    title: 'Defensive Systems Mindset',
    text: 'Every protocol and network laboratory highlights mitigation strategies—rolling codes, mutual authentication, firewall least privilege, and hygiene.',
  },
];

export default function WhyPage() {
  return (
    <PublicSiteShell>
      <div className="space-y-12 max-w-4xl">
        <section className="space-y-4">
          <div className="font-mono text-xs text-emerald-400">WHY {SITE_IDENTITY.name} EXISTS</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Making Hardware &amp; Protocol Engineering Tangible
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Learning how microcontrollers, wireless protocols, electronics, and Linux networking
            interact usually requires expensive lab gear and fragmented tools. FLIPPER LAB brings
            those mental models together into a single browser-based environment.
          </p>
        </section>

        {/* Problem & Idea */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-6 space-y-3">
            <div className="font-mono text-xs text-amber-400">THE PROBLEM</div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Steep Barriers to Hands-On Systems Study
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Students curious about RF hardware, logic analyzers, and embedded buses often hit two
              walls at once: physical instruments cost hundreds of dollars, and static tutorials
              seldom show how firmware, pins, modulation, and OS services depend on each other.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 space-y-3">
            <div className="font-mono text-xs text-emerald-400">THE IDEA</div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              One Deterministic Multi-System Workbench
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Combine virtual microcontroller and Linux device profiles, interactive 3D anatomy,
              mathematical signal/protocol labs, a virtual POSIX OS, and live-validated missions
              into one zero-install workspace with complete snapshot recovery.
            </p>
          </div>
        </section>

        {/* Philosophy — 7 Core Principles */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              Seven Core Engineering &amp; Learning Principles
            </h2>
            <p className="text-sm text-muted-foreground">
              Design constraints that guide every simulation module, curriculum path, and safety guard.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {SEVEN_PRINCIPLES.map((item) => (
              <div
                key={item.number}
                className="rounded-lg border border-border bg-card p-5 space-y-2"
              >
                <div className="font-mono text-xs text-emerald-400">PRINCIPLE {item.number}</div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Why Simulation (and its honest boundaries) */}
        <section className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
            <FlaskConical className="h-4 w-4" />
            <span>WHY SIMULATION — AND ITS HONEST LIMITS</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Educational Approximation vs. Physical Silicon
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Interactive simulation excels at teaching architecture, protocol structure, timing
            relationships, and diagnostic methodology quickly and safely. However, FLIPPER LAB does
            not replace physical RF spectrum analyzers, oscilloscope analog front-ends, real silicon
            errata, or thermal/EMI verification. Every model clearly states its educational boundary
            so learners build transferable intuition before moving to hardware labs.
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Zero real RF emission · Zero host kernel hooks · Deterministic local replay</span>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/academy">
              <span>Explore Academy Paths</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/mission">
              <Cpu className="h-4 w-4" />
              <span>Vision, Mission &amp; Goals</span>
            </Link>
          </Button>
        </div>
      </div>
    </PublicSiteShell>
  );
}
