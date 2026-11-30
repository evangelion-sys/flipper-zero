import { AppShell } from '@/components/layout/AppShell';
import { DynamicScenarioPlatform } from '@/components/phase9/DynamicPhase9Loaders';

export default function ScenariosPage() {
  return (
    <AppShell>
      <DynamicScenarioPlatform />
    </AppShell>
  );
}
