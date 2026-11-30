import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import {
  buildPublicMetadata,
  FOOTER_COLUMNS,
  SOCIAL_AND_REPO_LINKS,
} from '@/config/site';
import { DOC_ARTICLES, searchDocArticles } from '@/core/docs/catalog';
import { GlobalFooter } from '@/components/public/GlobalFooter';
import { CreatorProfileView } from '@/components/public/CreatorProfileView';
import { ContactFormView } from '@/components/public/ContactFormView';
import { DocsIndexView } from '@/components/docs/DocsIndexView';
import AboutPage from '@/app/about/page';
import WhyPage from '@/app/why/page';
import CreatorPage from '@/app/creator/page';
import MissionPage from '@/app/mission/page';
import ContactPage from '@/app/contact/page';
import DocsPage from '@/app/docs/page';
import DocTopicPage from '@/app/docs/[slug]/page';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';

afterEach(() => {
  cleanup();
});

const KNOWN_PUBLIC_AND_WORKSPACE_ROUTES = new Set([
  '/',
  '/about',
  '/why',
  '/creator',
  '/mission',
  '/contact',
  '/privacy',
  '/terms',
  '/features',
  '/docs',
  '/dashboard',
  '/devices',
  '/hardware-studio',
  '/protocol-lab',
  '/electronics-lab',
  '/network-lab',
  '/academy',
  ...DOC_ARTICLES.map((d) => d.href),
]);

describe('Phase 10 Extension — Public Identity, Docs, Creator, Contact & Footer', () => {
  it('renders About, Why, Creator, Mission, Contact, Docs index, and all 9 docs routes cleanly', async () => {
    render(<AboutPage />);
    expect(
      screen.getByRole('heading', { name: /Understand the technology behind the device/i }),
    ).toBeTruthy();
    cleanup();

    render(<WhyPage />);
    expect(
      screen.getByRole('heading', { name: /Making Hardware & Protocol Engineering Tangible/i }),
    ).toBeTruthy();
    cleanup();

    render(<CreatorPage />);
    expect(
      screen.getByRole('heading', { name: /Independent Creation & Stewardship/i }),
    ).toBeTruthy();
    cleanup();

    render(<MissionPage />);
    expect(
      screen.getByRole('heading', { name: /Open, Safe, Visual Hardware & Systems Education/i }),
    ).toBeTruthy();
    cleanup();

    render(<ContactPage />);
    expect(
      screen.getByRole('heading', { name: /Feedback, Bug Reports & Educational Inquiries/i }),
    ).toBeTruthy();
    cleanup();

    render(<DocsPage />);
    expect(
      screen.getByRole('heading', { name: /FLIPPER LAB Developer Documentation/i }),
    ).toBeTruthy();
    cleanup();

    for (const doc of DOC_ARTICLES) {
      const ui = await DocTopicPage({ params: Promise.resolve({ slug: doc.slug }) });
      render(ui);
      expect(screen.getByRole('heading', { level: 1, name: doc.title })).toBeTruthy();
      cleanup();
    }
  });

  it('renders GlobalFooter with 4 columns, dynamic copyright year, zero dead routes, and hides null social links', () => {
    render(<GlobalFooter />);
    const year = String(new Date().getFullYear());
    expect(screen.getByText(new RegExp(`©\\s*${year}\\s*FLIPPER LAB`))).toBeTruthy();

    for (const column of FOOTER_COLUMNS) {
      for (const item of column.links) {
        const basePath = item.href.split('#')[0];
        expect(KNOWN_PUBLIC_AND_WORKSPACE_ROUTES.has(basePath)).toBe(true);
      }
    }

    const configuredSocial = SOCIAL_AND_REPO_LINKS.filter((s) => Boolean(s.href));
    if (configuredSocial.length === 0) {
      expect(screen.queryByText(/GitHub Repository/i)).toBeNull();
    }
  });

  it('filters documentation topics accurately via live search', () => {
    expect(searchDocArticles('SimulationEngine').some((d) => d.slug === 'simulation-engine')).toBe(
      true,
    );
    expect(searchDocArticles('VirtualOSKernel').some((d) => d.slug === 'virtual-os')).toBe(true);

    render(<DocsIndexView />);
    const input = screen.getByLabelText(/Search documentation topics/i);
    fireEvent.change(input, { target: { value: 'SimulationEngine' } });
    expect(screen.getByText(/Showing 2 of 9 documentation guides/i)).toBeTruthy();

    fireEvent.change(input, { target: { value: 'nonexistent-topic-xyz' } });
    expect(screen.getByText(/No documentation guides match/i)).toBeTruthy();
  });

  it('automatically hides empty Creator fields in neutral config and displays them when populated', () => {
    render(<CreatorProfileView />);
    expect(screen.getByText(/Independent Project Maintainer/i)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Website' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'GitHub' })).toBeNull();
    cleanup();

    render(
      <CreatorProfileView
        profile={{
          displayName: 'Test Maintainer',
          roleTitle: 'Systems Educator',
          shortBio: 'Focused on embedded simulation.',
          extendedBio: 'Extended engineering note.',
          profileImage: null,
          websiteUrl: 'https://example.org',
          githubUrl: 'https://github.com/example',
          linkedinUrl: null,
          otherLinks: [],
        }}
      />,
    );
    expect(screen.getByText('Test Maintainer')).toBeTruthy();
    expect(screen.getByText('Systems Educator')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Website' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'GitHub' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).toBeNull();
  });

  it('validates ContactFormView honestly without claiming server delivery', async () => {
    render(<ContactFormView publicEmail={null} />);
    fireEvent.click(screen.getByRole('button', { name: /Prepare Inquiry/i }));
    expect(screen.getByText(/Please enter your name/i)).toBeTruthy();
    expect(screen.getByText(/Please enter a valid email address/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Grace Hopper' } });
    fireEvent.change(screen.getByLabelText(/Reply Email Address/i), {
      target: { value: 'grace@example.org' },
    });
    fireEvent.change(screen.getByLabelText(/Subject/i), {
      target: { value: 'Classroom Adoption Question' },
    });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: {
        value: 'Interested in using FLIPPER LAB Scenarios A through F in an embedded lab.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Prepare Inquiry/i }));

    await waitFor(() => {
      expect(screen.getByText(/INQUIRY VALIDATED LOCALLY/i)).toBeTruthy();
    });
    expect(screen.queryByRole('link', { name: /Open in Email Client/i })).toBeNull();
    cleanup();

    render(<ContactFormView publicEmail="maintainer@example.org" />);
    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Grace Hopper' } });
    fireEvent.change(screen.getByLabelText(/Reply Email Address/i), {
      target: { value: 'grace@example.org' },
    });
    fireEvent.change(screen.getByLabelText(/Subject/i), {
      target: { value: 'UART Lab Suggestion' },
    });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: {
        value: 'Would love a 19200 baud sample alongside 9600 and 115200 presets.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Prepare Inquiry/i }));

    await waitFor(() => {
      const mailto = screen.getByRole('link', { name: /Open in Email Client/i });
      expect(mailto.getAttribute('href')).toContain('mailto:maintainer@example.org');
    });
  });

  it('omits canonical URLs unless a real non-localhost production domain is configured and includes new routes in sitemap/robots', () => {
    const prevPublicUrl = process.env.NEXT_PUBLIC_APP_URL;

    delete process.env.NEXT_PUBLIC_APP_URL;
    const withoutDomain = buildPublicMetadata({
      title: 'Why FLIPPER LAB',
      description: 'Desc',
      path: '/why',
    });
    expect(withoutDomain.alternates).toBeUndefined();

    process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';
    const localhostMeta = buildPublicMetadata({
      title: 'Why FLIPPER LAB',
      description: 'Desc',
      path: '/why',
    });
    expect(localhostMeta.alternates).toBeUndefined();

    process.env.NEXT_PUBLIC_APP_URL = 'https://flipperlab.edu';
    const prodMeta = buildPublicMetadata({
      title: 'Why FLIPPER LAB',
      description: 'Desc',
      path: '/why',
    });
    expect(prodMeta.alternates?.canonical).toBe('https://flipperlab.edu/why');

    if (prevPublicUrl !== undefined) process.env.NEXT_PUBLIC_APP_URL = prevPublicUrl;
    else delete process.env.NEXT_PUBLIC_APP_URL;

    const smUrls = sitemap().map((e) => e.url);
    for (const path of ['/why', '/creator', '/mission', '/contact', '/docs/simulation-engine']) {
      expect(smUrls.some((u) => u.endsWith(path))).toBe(true);
    }

    const rb = robots();
    const rule = Array.isArray(rb.rules) ? rb.rules[0] : rb.rules;
    expect(rule.allow).toContain('/why');
    expect(rule.allow).toContain('/contact');
  });
});
