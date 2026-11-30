import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { DynamicLabLoader } from '@/components/protocol-labs/DynamicLabLoader';
import { PROTOCOL_LABS_METADATA } from '@/core/protocol-labs/metadata';
import { ProtocolLabIdSchema } from '@/core/protocol-labs/types';

export function generateStaticParams() {
  return PROTOCOL_LABS_METADATA.map((lab) => ({ lab: lab.slug }));
}

export default async function ProtocolLabDetailPage({
  params,
}: {
  params: Promise<{ lab: string }>;
}) {
  const { lab } = await params;
  const parsed = ProtocolLabIdSchema.safeParse(lab);
  if (!parsed.success) {
    notFound();
  }

  return (
    <AppShell>
      <DynamicLabLoader labId={parsed.data} />
    </AppShell>
  );
}
