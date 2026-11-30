'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type { ProtocolLabId } from '@/core/protocol-labs/types';

function LabLoadingSkeleton({ label }: { label: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-8 space-y-3">
      <div className="text-xs font-mono text-emerald-400">Initializing Simulation Module...</div>
      <div className="font-display text-lg font-semibold text-foreground">Loading {label}</div>
      <p className="text-xs text-muted-foreground">
        Preparing deterministic synthetic fixtures and binding SimulationEngine session.
      </p>
    </div>
  );
}

const LazySubGhzLabView = dynamic(
  () => import('@/components/protocol-labs/labs/SubGhzLabView').then((m) => m.SubGhzLabView),
  { loading: () => <LabLoadingSkeleton label="Sub-GHz Signal Laboratory" /> },
);

const LazyNfcLabView = dynamic(
  () => import('@/components/protocol-labs/labs/NfcLabView').then((m) => m.NfcLabView),
  { loading: () => <LabLoadingSkeleton label="NFC Laboratory" /> },
);

const LazyRfidLabView = dynamic(
  () => import('@/components/protocol-labs/labs/RfidLabView').then((m) => m.RfidLabView),
  { loading: () => <LabLoadingSkeleton label="125 kHz RFID Laboratory" /> },
);

const LazyInfraredLabView = dynamic(
  () =>
    import('@/components/protocol-labs/labs/InfraredLabView').then((m) => m.InfraredLabView),
  { loading: () => <LabLoadingSkeleton label="Infrared Laboratory" /> },
);

const LazyIButtonLabView = dynamic(
  () => import('@/components/protocol-labs/labs/IButtonLabView').then((m) => m.IButtonLabView),
  { loading: () => <LabLoadingSkeleton label="iButton / 1-Wire Laboratory" /> },
);

const LazyBleLabView = dynamic(
  () => import('@/components/protocol-labs/labs/BleLabView').then((m) => m.BleLabView),
  { loading: () => <LabLoadingSkeleton label="Bluetooth Low Energy Laboratory" /> },
);

export function DynamicLabLoader({ labId }: { labId: ProtocolLabId }) {
  switch (labId) {
    case 'subghz':
      return <LazySubGhzLabView />;
    case 'nfc':
      return <LazyNfcLabView />;
    case 'rfid':
      return <LazyRfidLabView />;
    case 'infrared':
      return <LazyInfraredLabView />;
    case 'ibutton':
      return <LazyIButtonLabView />;
    case 'ble':
      return <LazyBleLabView />;
  }
}
