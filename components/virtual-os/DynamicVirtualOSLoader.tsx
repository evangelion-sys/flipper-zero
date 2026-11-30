'use client';

import React from 'react';
import dynamic from 'next/dynamic';

function VirtualOSLoadingFallback() {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0D1218] p-8 text-center text-sm text-slate-400 font-mono">
      Booting Flipper One Virtual OS & Network Laboratory...
    </div>
  );
}

const VirtualOSWorkspaceLazy = dynamic(
  () =>
    import('@/components/virtual-os/VirtualOSWorkspace').then(
      (m) => m.VirtualOSWorkspace,
    ),
  { ssr: false, loading: () => <VirtualOSLoadingFallback /> },
);

export function DynamicVirtualOSLoader() {
  return <VirtualOSWorkspaceLazy />;
}
