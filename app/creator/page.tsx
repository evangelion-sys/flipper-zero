import type { Metadata } from 'next';
import { buildPublicMetadata } from '@/config/site';
import { CreatorProfileView } from '@/components/public/CreatorProfileView';
import { PublicSiteShell } from '@/components/public/PublicSiteShell';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Behind FLIPPER LAB — Creator & Origin',
  description:
    'Learn about the independent origin, engineering motivation, and non-affiliation posture behind FLIPPER LAB.',
  path: '/creator',
});

export default function CreatorPage() {
  return (
    <PublicSiteShell>
      <CreatorProfileView />
    </PublicSiteShell>
  );
}
