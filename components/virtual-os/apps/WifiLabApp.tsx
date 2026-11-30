'use client';

import React from 'react';
import { WifiLabPanel } from '@/components/virtual-os/wireless/WifiLabPanel';

export function WifiLabApp() {
  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4">
      <WifiLabPanel />
    </div>
  );
}
