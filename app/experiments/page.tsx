import { AppShell } from '@/components/layout/AppShell';
import { DynamicExperimentsHub } from '@/components/phase9/DynamicPhase9Loaders';

export default function ExperimentsPage() {
  return (
    <AppShell>
      <DynamicExperimentsHub />
    </AppShell>
  );
}
