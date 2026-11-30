import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Code2, Cpu, Globe, ShieldCheck } from 'lucide-react';
import {
  CREATOR_PROFILE,
  type CreatorProfileConfig,
  SITE_IDENTITY,
} from '@/config/site';
import { Button } from '@/components/ui/button';

function hasText(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

const CREATION_MOTIVATION = [
  {
    title: 'Visualizing Invisible Signals & Bus Timing',
    detail:
      'Microcontrollers, radio frequency modulation, and serial protocols rarely give learners immediate visual feedback. FLIPPER LAB bridges theory with deterministic waveforms, state logs, and interactive modules.',
  },
  {
    title: 'Safe Experimentation Without Specialized Hardware',
    detail:
      'Dedicated RF tools, logic analyzers, and lab benches can be expensive or risky to miswire. A browser-isolated workspace allows anyone to inspect electronics and protocols safely before touching real silicon.',
  },
  {
    title: 'Defensive Engineering Discipline',
    detail:
      'Every scenario and protocol lab reinforces how real hardware fails—floating pins, baud mismatches, CIDR misconfigurations, and static non-cryptographic IDs—and how engineers defend against those weaknesses.',
  },
];

export function CreatorProfileView({
  profile = CREATOR_PROFILE,
}: {
  profile?: CreatorProfileConfig;
}) {
  const hasName = hasText(profile.displayName);
  const hasRole = hasText(profile.roleTitle);
  const hasImage = hasText(profile.profileImage);
  const hasShortBio = hasText(profile.shortBio);
  const hasExtendedBio = hasText(profile.extendedBio);

  const profileLinks = [
    hasText(profile.websiteUrl)
      ? { id: 'website', label: 'Website', url: profile.websiteUrl, icon: Globe }
      : null,
    hasText(profile.githubUrl)
      ? { id: 'github', label: 'GitHub', url: profile.githubUrl, icon: Code2 }
      : null,
    hasText(profile.linkedinUrl)
      ? { id: 'linkedin', label: 'LinkedIn', url: profile.linkedinUrl, icon: ArrowUpRight }
      : null,
    ...(profile.otherLinks ?? [])
      .filter((item) => hasText(item.label) && hasText(item.url))
      .map((item, idx) => ({
        id: `other-${idx}`,
        label: item.label,
        url: item.url,
        icon: ArrowUpRight,
      })),
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="space-y-10 max-w-4xl">
      <section className="space-y-4">
        <div className="font-mono text-xs text-emerald-400">BEHIND {SITE_IDENTITY.name}</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
          Independent Creation &amp; Stewardship
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          {SITE_IDENTITY.name} is an independent educational project created to make embedded
          hardware, electronic components, communication protocols, Linux systems, and defensive
          networking visual, structured, and accessible directly inside the browser.
        </p>
      </section>

      {/* Editable Maintainer Profile Card — hides empty fields automatically */}
      <section className="rounded-lg border border-border bg-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {hasImage ? (
            <div className="relative h-16 w-16 rounded-lg overflow-hidden border border-border shrink-0">
              <Image
                src={profile.profileImage as string}
                alt={hasName ? (profile.displayName as string) : 'Project creator portrait'}
                fill
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="h-14 w-14 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center shrink-0">
              <Cpu className="h-6 w-6 text-emerald-400" />
            </div>
          )}

          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {hasName ? profile.displayName : 'Independent Project Maintainer'}
            </h2>
            {hasRole && (
              <div className="font-mono text-xs text-emerald-400">{profile.roleTitle}</div>
            )}
            {!hasName && !hasRole && (
              <div className="font-mono text-xs text-muted-foreground">
                Independent Educational Software Effort
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <p>
            {hasShortBio
              ? profile.shortBio
              : 'FLIPPER LAB is maintained as an independent educational initiative focused on transparent, deterministic simulation engineering rather than commercial marketing or promotional branding.'}
          </p>
          {hasExtendedBio && <p>{profile.extendedBio}</p>}
        </div>

        {profileLinks.length > 0 && (
          <div className="pt-2 flex flex-wrap gap-2.5">
            {profileLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"
                >
                  <Icon className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        )}
      </section>

      {/* Philosophy Behind Creation */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-foreground">
          Engineering Principles Behind the Build
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {CREATION_MOTIVATION.map((item) => (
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

      {/* Independence Statement */}
      <section className="rounded-lg border border-border bg-card p-6 space-y-3">
        <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          <span>INDEPENDENCE &amp; ATTRIBUTION</span>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {SITE_IDENTITY.disclaimer} Hardware specifications referencing Flipper Zero are drawn
          strictly from publicly documented technical parameters for educational modeling, and
          provisional models are explicitly marked where official details remain unconfirmed.
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          <Button asChild size="sm" variant="secondary">
            <Link href="/mission">Read Vision, Mission &amp; Goals</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/contact">Contact &amp; Feedback</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
