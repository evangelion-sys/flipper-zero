import { AppShell } from '@/components/layout/AppShell';
import { FlipperZeroDevice } from '@/components/devices/zero/FlipperZeroDevice';

export default function FlipperZeroPage() {
  return (
    <AppShell>
      <FlipperZeroDevice />
    </AppShell>
  );
}
