import type { Metadata } from 'next';
import { buildPublicMetadata } from '@/config/site';
import { DocsIndexView } from '@/components/docs/DocsIndexView';
import { DocsShell } from '@/components/docs/DocsShell';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Developer Documentation & Quick Start',
  description:
    'Technical documentation for FLIPPER LAB architecture, deterministic simulation engine, device profiles, protocol/electronics labs, Virtual OS, Academy, and module API.',
  path: '/docs',
});

export default function DocsPage() {
  return (
    <DocsShell currentTitle="Documentation">
      <DocsIndexView />
    </DocsShell>
  );
}
