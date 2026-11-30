import { AppShell } from '@/components/layout/AppShell';
import { DynamicVirtualOSLoader } from '@/components/virtual-os/DynamicVirtualOSLoader';

export default function NetworkLabPage() {
  return (
    <AppShell>
      <DynamicVirtualOSLoader />
    </AppShell>
  );
}
