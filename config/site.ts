import type { Metadata } from 'next';
import { DESIGN_TOKENS } from '@/config/design-tokens';

export interface PublicLinkItem {
  label: string;
  href: string;
  description?: string;
}

export interface FooterColumn {
  id: 'explore' | 'resources' | 'project';
  title: string;
  links: PublicLinkItem[];
}

export interface CreatorOtherLink {
  label: string;
  url: string;
}

export interface CreatorProfileConfig {
  displayName: string | null;
  roleTitle: string | null;
  shortBio: string | null;
  extendedBio: string | null;
  profileImage: string | null;
  websiteUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  otherLinks: CreatorOtherLink[];
}

export type ContactCategoryId =
  | 'general-feedback'
  | 'bug-report'
  | 'educational-inquiry'
  | 'documentation-issue'
  | 'accessibility-issue'
  | 'security-safety-concern'
  | 'collaboration';

export interface ContactCategoryOption {
  id: ContactCategoryId;
  label: string;
  description: string;
}

export interface ContactSubmissionPayload {
  name: string;
  email: string;
  category: ContactCategoryId;
  subject: string;
  message: string;
  submittedAtIso: string;
}

export type ContactSubmissionResult =
  | { accepted: true; deliveryMode: 'mailto' | 'clipboard-only'; referenceText: string }
  | { accepted: false; reason: string };

export type ContactSubmissionHandler = (
  payload: ContactSubmissionPayload,
) => Promise<ContactSubmissionResult>;

function getVercelSystemOrigin(): string | null {
  if (process.env.VERCEL !== '1') return null;
  const host = (
    (process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_URL) ||
    process.env.VERCEL_URL ||
    ''
  )
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
  return host ? `https://${host}` : null;
}

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_APP_URL ?? '').trim().replace(/\/+$/, '');
  if (raw) {
    if (process.env.NODE_ENV === 'production' && raw.startsWith('http://localhost')) {
      throw new Error(
        'NEXT_PUBLIC_APP_URL must be set to a non-localhost origin when NODE_ENV === "production".',
      );
    }
    return raw;
  }

  const vercelOrigin = getVercelSystemOrigin();
  if (vercelOrigin) {
    return vercelOrigin;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'NEXT_PUBLIC_APP_URL must be set to a non-localhost origin when NODE_ENV === "production".',
    );
  }
  return 'http://localhost:3000';
}

export function getConfiguredProductionOrigin(): string | null {
  const raw = (process.env.NEXT_PUBLIC_APP_URL ?? '').trim().replace(/\/+$/, '');
  const candidate = raw || getVercelSystemOrigin() || '';
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local')
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function buildCanonicalUrl(path: string): string | undefined {
  const origin = getConfiguredProductionOrigin();
  if (!origin) return undefined;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${origin}${normalizedPath}`;
}

export function buildPublicMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const canonical = buildCanonicalUrl(input.path);
  return {
    title: input.title,
    description: input.description,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      title: `${input.title} | ${DESIGN_TOKENS.brand.name}`,
      description: input.description,
      type: 'website',
      siteName: DESIGN_TOKENS.brand.name,
      ...(canonical ? { url: canonical } : {}),
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `${input.title} — ${DESIGN_TOKENS.brand.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${input.title} | ${DESIGN_TOKENS.brand.name}`,
      description: input.description,
      images: ['/og-image.png'],
    },
  };
}

export const SITE_IDENTITY = {
  name: DESIGN_TOKENS.brand.name,
  tagline: DESIGN_TOKENS.brand.tagline,
  shortDescription:
    'An independent educational laboratory exploring virtual hardware, embedded systems, electronics, communication protocols, Linux, and networking through interactive simulation.',
  disclaimer:
    'Independent educational hardware simulator. Not affiliated with, endorsed by, or an official product of Flipper Devices Inc.',
} as const;

export const EXPLORE_DROPDOWN_LINKS: PublicLinkItem[] = [
  {
    label: 'Virtual Devices',
    href: '/devices',
    description: 'Flipper Zero reference model and Flipper One provisional SBC profile',
  },
  {
    label: 'Hardware Studio',
    href: '/hardware-studio',
    description: 'Interactive 3D CAD assembly viewer and GLB inspection',
  },
  {
    label: 'Protocol Labs',
    href: '/protocol-lab',
    description: 'Sub-GHz, NFC, 125 kHz RFID, Infrared, 1-Wire, and BLE simulation',
  },
  {
    label: 'Electronics Studio',
    href: '/electronics-lab',
    description: 'Circuit workbench, GPIO, UART, SPI, I²C, USB, and Logic Analyzer',
  },
  {
    label: 'Linux Environment & Network Lab',
    href: '/network-lab',
    description: 'Flipper One Virtual OS shell, topology editor, and packet traces',
  },
  {
    label: 'Capabilities Overview',
    href: '/features',
    description: 'Full catalog of integrated laboratories and browser safeguards',
  },
];

export const ABOUT_DROPDOWN_LINKS: PublicLinkItem[] = [
  {
    label: 'About FLIPPER LAB',
    href: '/about',
    description: 'Platform scope, safety guarantees, and provenance model',
  },
  {
    label: 'Why FLIPPER LAB?',
    href: '/why',
    description: 'Design rationale, learning philosophy, and simulation boundaries',
  },
  {
    label: 'Creator',
    href: '/creator',
    description: 'Independent project origin and stewardship notes',
  },
  {
    label: 'Mission & Goals',
    href: '/mission',
    description: 'Educational vision, seven core goals, and long-term roadmap',
  },
  {
    label: 'Contact',
    href: '/contact',
    description: 'Feedback, bug reports, educational inquiries, and safety notes',
  },
];

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    id: 'explore',
    title: 'Explore',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Virtual Devices', href: '/devices' },
      { label: 'Hardware Studio', href: '/hardware-studio' },
      { label: 'Protocol Labs', href: '/protocol-lab' },
      { label: 'Electronics Studio', href: '/electronics-lab' },
      { label: 'Linux Environment', href: '/network-lab' },
      { label: 'Network Lab', href: '/network-lab' },
      { label: 'Academy', href: '/academy' },
      { label: 'Missions', href: '/academy' },
    ],
  },
  {
    id: 'resources',
    title: 'Resources',
    links: [
      { label: 'Developer Documentation', href: '/docs' },
      { label: 'Getting Started', href: '/docs/getting-started' },
      { label: 'Architecture', href: '/docs/architecture' },
      { label: 'Simulation Engine', href: '/docs/simulation-engine' },
      { label: 'API & Module Reference', href: '/docs/module-development' },
      { label: 'Educational Scope', href: '/about#educational-scope' },
      { label: 'Safety', href: '/about#safety' },
      { label: 'About the Project', href: '/about' },
    ],
  },
  {
    id: 'project',
    title: 'Project',
    links: [
      { label: 'Why FLIPPER LAB?', href: '/why' },
      { label: 'Creator', href: '/creator' },
      { label: 'Mission & Goals', href: '/mission' },
      { label: 'Contact', href: '/contact' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Use', href: '/terms' },
    ],
  },
];

/**
 * Populate real public links here when available; null/empty entries are omitted from the footer.
 */
export const SOCIAL_AND_REPO_LINKS: Array<{ id: string; label: string; href: string | null }> = [
  { id: 'github', label: 'GitHub Repository', href: null },
  { id: 'docs-feed', label: 'Project Changelog', href: null },
];

/**
 * Editable central creator profile. Leave fields null until real maintainer details are provided;
 * empty fields and missing links are hidden automatically in CreatorProfileView.
 */
export const CREATOR_PROFILE: CreatorProfileConfig = {
  displayName: null,
  roleTitle: null,
  shortBio: null,
  extendedBio: null,
  profileImage: null,
  websiteUrl: null,
  githubUrl: null,
  linkedinUrl: null,
  otherLinks: [],
};

/**
 * Central public contact configuration. Set NEXT_PUBLIC_CONTACT_EMAIL or edit publicEmail
 * when an inbox is ready. Never invent placeholder addresses in production UI.
 */
export const CONTACT_CONFIG = {
  publicEmail:
    typeof process !== 'undefined' && process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()
      ? process.env.NEXT_PUBLIC_CONTACT_EMAIL.trim()
      : null,
  maxNameLength: 100,
  maxSubjectLength: 140,
  minMessageLength: 20,
  maxMessageLength: 2500,
  categories: [
    {
      id: 'general-feedback',
      label: 'General Feedback',
      description: 'Product impressions, usability ideas, or workflow suggestions.',
    },
    {
      id: 'bug-report',
      label: 'Bug Report',
      description: 'Unexpected simulator behavior, UI layout defects, or snapshot errors.',
    },
    {
      id: 'educational-inquiry',
      label: 'Educational Inquiry',
      description: 'Classroom adoption, syllabus alignment, or workshop questions.',
    },
    {
      id: 'documentation-issue',
      label: 'Documentation Issue',
      description: 'Inaccuracies, unclear API examples, or missing technical notes.',
    },
    {
      id: 'accessibility-issue',
      label: 'Accessibility Issue',
      description: 'Keyboard navigation, screen-reader labels, contrast, or motion behavior.',
    },
    {
      id: 'security-safety-concern',
      label: 'Security / Safety Concern',
      description: 'Browser isolation, XSS/import hardening, or educational boundary concerns.',
    },
    {
      id: 'collaboration',
      label: 'Collaboration',
      description: 'Open educational engineering modules, 3D reference models, or curriculum.',
    },
  ] satisfies ContactCategoryOption[],
} as const;
