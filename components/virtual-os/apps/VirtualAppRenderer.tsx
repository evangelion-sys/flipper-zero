'use client';

import React from 'react';
import type { VirtualOSAppId } from '@/core/virtual-os/core/types';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';
import { TerminalApp } from '@/components/virtual-os/apps/TerminalApp';
import { FileManagerApp } from '@/components/virtual-os/apps/FileManagerApp';
import { SystemMonitorApp } from '@/components/virtual-os/apps/SystemMonitorApp';
import { NetworkManagerApp } from '@/components/virtual-os/apps/NetworkManagerApp';
import { SettingsApp } from '@/components/virtual-os/apps/SettingsApp';
import { AppCenterApp } from '@/components/virtual-os/apps/AppCenterApp';
import { DocumentationApp } from '@/components/virtual-os/apps/DocumentationApp';
import { HardwareOverviewApp } from '@/components/virtual-os/apps/HardwareOverviewApp';
import { BluetoothManagerApp } from '@/components/virtual-os/apps/BluetoothManagerApp';
import { WifiLabApp } from '@/components/virtual-os/apps/WifiLabApp';
import { ProcessManagerApp } from '@/components/virtual-os/apps/ProcessManagerApp';
import { SystemInfoApp } from '@/components/virtual-os/apps/SystemInfoApp';

export function VirtualAppRenderer({
  appId,
  bleState,
  onTriggerBle,
  onOpenNetworkStudio,
}: {
  appId: VirtualOSAppId;
  bleState: BleLabState | null;
  onTriggerBle: (
    action: string,
    payload?: Record<string, unknown>,
    historySummary?: string,
  ) => Promise<void>;
  onOpenNetworkStudio?: () => void;
}) {
  switch (appId) {
    case 'terminal':
      return <TerminalApp />;
    case 'file-manager':
      return <FileManagerApp />;
    case 'system-monitor':
      return <SystemMonitorApp />;
    case 'network-manager':
      return <NetworkManagerApp onOpenNetworkStudio={onOpenNetworkStudio} />;
    case 'settings':
      return <SettingsApp />;
    case 'app-center':
      return <AppCenterApp />;
    case 'documentation':
      return <DocumentationApp />;
    case 'hardware-overview':
      return <HardwareOverviewApp />;
    case 'bluetooth-manager':
      return <BluetoothManagerApp bleState={bleState} onTriggerBle={onTriggerBle} />;
    case 'wifi-lab':
      return <WifiLabApp />;
    case 'process-manager':
      return <ProcessManagerApp />;
    case 'system-info':
      return <SystemInfoApp />;
    default:
      return <TerminalApp />;
  }
}
