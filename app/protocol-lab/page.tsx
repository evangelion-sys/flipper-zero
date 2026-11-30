import { AppShell } from '@/components/layout/AppShell';
import { ProtocolLabDirectoryView } from '@/components/protocol-labs/ProtocolLabDirectoryView';

export default function ProtocolLabPage() {
  return (
    <AppShell>
      <ProtocolLabDirectoryView />
    </AppShell>
  );
}
