import { AppShell } from '@/components/layout/AppShell';
import { DynamicElectronicsLoader } from '@/components/electronics/DynamicElectronicsLoader';

export default function ElectronicsLabPage() {
  return (
    <AppShell>
      <DynamicElectronicsLoader labId="workbench" />
    </AppShell>
  );
}
