import { AppShell } from '@/components/layout/AppShell';
import { DeviceSelectionView } from '@/components/devices/DeviceSelectionView';

export default function DevicesPage() {
  return (
    <AppShell>
      <DeviceSelectionView />
    </AppShell>
  );
}
