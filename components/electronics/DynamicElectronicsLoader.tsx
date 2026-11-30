'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type { ElectronicsLabId } from '@/core/electronics/types';

function LabLoadingFallback() {
  return (
    <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground font-mono">
      Initializing Electronics Studio Simulation Module...
    </div>
  );
}

const WorkbenchLabView = dynamic(
  () => import('@/components/electronics/labs/WorkbenchLabView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);
const GpioStudioView = dynamic(
  () => import('@/components/electronics/labs/GpioStudioView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);
const UartLabView = dynamic(
  () => import('@/components/electronics/labs/UartLabView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);
const SpiLabView = dynamic(
  () => import('@/components/electronics/labs/SpiLabView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);
const I2cLabView = dynamic(
  () => import('@/components/electronics/labs/I2cLabView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);
const UsbLabView = dynamic(
  () => import('@/components/electronics/labs/UsbLabView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);
const LogicAnalyzerLabView = dynamic(
  () => import('@/components/electronics/labs/LogicAnalyzerLabView'),
  { ssr: false, loading: () => <LabLoadingFallback /> },
);

export function DynamicElectronicsLoader({ labId }: { labId: ElectronicsLabId }) {
  switch (labId) {
    case 'workbench':
      return <WorkbenchLabView />;
    case 'gpio':
      return <GpioStudioView />;
    case 'uart':
      return <UartLabView />;
    case 'spi':
      return <SpiLabView />;
    case 'i2c':
      return <I2cLabView />;
    case 'usb':
      return <UsbLabView />;
    case 'logic-analyzer':
      return <LogicAnalyzerLabView />;
    default:
      return <WorkbenchLabView />;
  }
}
