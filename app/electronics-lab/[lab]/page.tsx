import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { DynamicElectronicsLoader } from '@/components/electronics/DynamicElectronicsLoader';
import { ELECTRONICS_LABS_METADATA } from '@/core/electronics/metadata';
import { ElectronicsLabIdSchema } from '@/core/protocol-labs/types';

export function generateStaticParams() {
  return ELECTRONICS_LABS_METADATA.map((lab) => ({ lab: lab.slug }));
}

export default async function ElectronicsLabDetailPage({
  params,
}: {
  params: Promise<{ lab: string }>;
}) {
  const { lab } = await params;
  const parsed = ElectronicsLabIdSchema.safeParse(lab);
  if (!parsed.success) {
    notFound();
  }

  return (
    <AppShell>
      <DynamicElectronicsLoader labId={parsed.data} />
    </AppShell>
  );
}
