import type { Metadata } from 'next';
import { buildPublicMetadata, CONTACT_CONFIG, SITE_IDENTITY } from '@/config/site';
import { ContactFormView } from '@/components/public/ContactFormView';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Contact & Inquiries',
  description:
    'Send feedback, report simulator bugs, flag documentation issues, or ask educational questions about FLIPPER LAB.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <PublicSiteShell>
      <div className="space-y-10 max-w-4xl">
        <section className="space-y-4">
          <div className="font-mono text-xs text-emerald-400">CONTACT {SITE_IDENTITY.name}</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Feedback, Bug Reports &amp; Educational Inquiries
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Use the inquiry builder below to format feedback, bug reports, accessibility concerns,
            documentation corrections, or educational adoption questions. Everything validates
            locally in your browser before handing off to your email client or clipboard.
          </p>
        </section>

        <ContactFormView publicEmail={CONTACT_CONFIG.publicEmail} />
      </div>
    </PublicSiteShell>
  );
}
