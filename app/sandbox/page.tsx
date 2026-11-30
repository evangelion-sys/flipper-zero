import { AppShell } from '@/components/layout/AppShell';
import { DynamicSandboxWorkspace } from '@/components/phase9/DynamicPhase9Loaders';

export default function SandboxPage() {
  return (
    <AppShell>
      <DynamicSandboxWorkspace />
    </AppShell>
  );
}
