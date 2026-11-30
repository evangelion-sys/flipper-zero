import { AppShell } from '@/components/layout/AppShell';
import { DynamicDiagnosticsCenter } from '@/components/phase9/DynamicPhase9Loaders';

export default function DiagnosticsPage() {
  return (
    <AppShell>
      <DynamicDiagnosticsCenter />
    </AppShell>
  );
}
